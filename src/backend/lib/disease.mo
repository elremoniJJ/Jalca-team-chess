import Array "mo:core/Array";
import Int "mo:core/Int";
import Time "mo:core/Time";

import Types "../types/chess-game";
import DiseaseTypes "../types/disease";
import ChessGame "../lib/chess-game";

// The five Hex disease spells. A disease is a mark on one piece: after its
// owner has made 3 moves the piece dies. Be Hoaitoo's carrier also infects
// the pieces around it when it dies. Kings are never infected.
module {
  public type DiseasedPiece = DiseaseTypes.DiseasedPiece;
  public type DiseaseStore = DiseaseTypes.DiseaseStore;
  type Team = Types.Team;
  type Piece = Types.Piece;

  let startTurns : Nat = 3;

  public func newStore() : DiseaseStore { { var items = [] } };

  // Pieces blown or thrown to new squares by a wind spell take their disease
  // with them. `moves` are (source, destination) squares in the order they happened.
  public func remap(items : [DiseasedPiece], moves : [(Nat, Nat)]) : [DiseasedPiece] {
    var cur = items;
    for ((src, dst) in moves.values()) {
      cur := cur.map(
        func(d : DiseasedPiece) : DiseasedPiece {
          if (d.square == src) { { d with square = dst } } else { d };
        }
      );
    };
    cur;
  };

  public func isDiseaseSpell(name : Text) : Bool {
    name == "Be Ben" or name == "Rat Ben" or name == "Be Neyum Ben" or name == "Rat Neyum Ben" or name == "Be Hoaitoo";
  };

  // Which enemy pieces a disease spell may pick.
  func canTarget(name : Text, p : Piece) : Bool {
    switch (p.pieceType) {
      case (#King) { false };
      case (#Pawn) { name == "Be Ben" or name == "Be Hoaitoo" };
      case (#Knight or #Bishop or #Paladin) { name == "Rat Ben" or name == "Be Hoaitoo" };
      case (#Rook) { name == "Be Neyum Ben" or name == "Be Hoaitoo" };
      case (#Queen) { name == "Rat Neyum Ben" or name == "Be Hoaitoo" };
    };
  };

  func isDiseased(items : [DiseasedPiece], sq : Nat) : Bool {
    items.any(func(d : DiseasedPiece) : Bool { d.square == sq });
  };

  // Squares of the enemy pieces this spell could infect right now.
  func targets(board : [?Piece], items : [DiseasedPiece], caster : Team, name : Text) : [Nat] {
    let enemy = ChessGame.opponent(caster);
    var out : [Nat] = [];
    var i = 0;
    while (i < 64) {
      switch (board[i]) {
        case (?p) {
          if (p.color == enemy and canTarget(name, p) and not isDiseased(items, i)) {
            out := out.concat([i]);
          };
        };
        case null {};
      };
      i += 1;
    };
    out;
  };

  // Can the spell be cast at all? (There must be a piece to infect.)
  public func hasTarget(board : [?Piece], items : [DiseasedPiece], caster : Team, name : Text) : Bool {
    targets(board, items, caster, name).size() > 0;
  };

  // Infect one random eligible enemy piece. Returns the new list and the
  // infected square (null when there was no target).
  public func infect(
    board : [?Piece],
    items : [DiseasedPiece],
    caster : Team,
    name : Text,
  ) : { items : [DiseasedPiece]; square : ?Nat } {
    let list = targets(board, items, caster, name);
    if (list.size() == 0) { return { items; square = null } };
    let pick = Int.abs(Time.now()) / 1000 % list.size();
    let sq = list[pick];
    {
      items = items.concat([{ square = sq; turnsLeft = startTurns; spreads = (name == "Be Hoaitoo") }]);
      square = ?sq;
    };
  };

  // What happens after a move.
  public type MoveOutcome = {
    board : [?Piece];
    items : [DiseasedPiece];
    died : [Nat];
    // Set when a death left the mover's own king in check: the opponent wins.
    moverKingExposed : Bool;
  };

  // Follow the moved piece (and a castled rook), drop the diseases of captured
  // pieces, count one move for every diseased piece of the mover, and let the
  // ones that reach zero die (carriers infect their neighbours first).
  public func afterMove(
    boardIn : [?Piece],
    itemsIn : [DiseasedPiece],
    mover : Team,
    fromSq : Nat,
    toSq : Nat,
    capturedEnPassantSquare : ?Nat,
    castledRook : ?(Nat, Nat),
  ) : MoveOutcome {
    if (itemsIn.size() == 0) {
      return { board = boardIn; items = []; died = []; moverKingExposed = false };
    };
    // 1. Follow the pieces.
    var items : [DiseasedPiece] = [];
    for (d in itemsIn.values()) {
      var sq = d.square;
      var gone = false;
      if (sq == toSq) { gone := true }; // captured on the target square
      switch (capturedEnPassantSquare) {
        case (?c) { if (sq == c) { gone := true } };
        case null {};
      };
      if (sq == fromSq) { sq := toSq; gone := false };
      switch (castledRook) {
        case (?(rf, rt)) { if (d.square == rf) { sq := rt; gone := false } };
        case null {};
      };
      if (not gone) { items := items.concat([{ square = sq; turnsLeft = d.turnsLeft; spreads = d.spreads }]) };
    };
    // Keep only diseases that still sit on a piece.
    items := items.filter(func(d : DiseasedPiece) : Bool { boardIn[d.square] != null });
    // 2. Count one move for each diseased piece of the mover.
    items := items.map(func(d : DiseasedPiece) : DiseasedPiece {
      switch (boardIn[d.square]) {
        case (?p) {
          if (p.color == mover and d.turnsLeft > 0) {
            { square = d.square; turnsLeft = d.turnsLeft - 1; spreads = d.spreads };
          } else { d };
        };
        case null { d };
      };
    });
    // 3. Deaths.
    let dying = items.filter(func(d : DiseasedPiece) : Bool { d.turnsLeft == 0 });
    if (dying.size() == 0) {
      return { board = boardIn; items; died = []; moverKingExposed = false };
    };
    let dyingSquares = dying.map(func(d : DiseasedPiece) : Nat { d.square });
    var alive = items.filter(func(d : DiseasedPiece) : Bool { d.turnsLeft > 0 });
    // Carriers infect the pieces around them (computed on the board before
    // anything is removed, so neighbours that die this turn are skipped).
    for (d in dying.values()) {
      if (d.spreads) {
        let f = d.square % 8;
        let r = d.square / 8;
        var dr : Int = -1;
        while (dr <= 1) {
          var df : Int = -1;
          while (df <= 1) {
            if (not (dr == 0 and df == 0)) {
              let nf : Int = f + df;
              let nr : Int = r + dr;
              if (nf >= 0 and nf < 8 and nr >= 0 and nr < 8) {
                let sq = Int.abs(nr * 8 + nf);
                switch (boardIn[sq]) {
                  case (?p) {
                    let isKing = switch (p.pieceType) { case (#King) true; case _ false };
                    let dies = dyingSquares.any(func(x : Nat) : Bool { x == sq });
                    if (not isKing and not dies and not isDiseased(alive, sq)) {
                      alive := alive.concat([{ square = sq; turnsLeft = startTurns; spreads = false }]);
                    };
                  };
                  case null {};
                };
              };
            };
            df += 1;
          };
          dr += 1;
        };
      };
    };
    let board = Array.tabulate<?Piece>(64, func(i : Nat) : ?Piece {
      if (dyingSquares.any(func(x : Nat) : Bool { x == i })) { null } else { boardIn[i] };
    });
    {
      board;
      items = alive;
      died = dyingSquares;
      moverKingExposed = ChessGame.isInCheck(board, mover);
    };
  };
};
