import Array "mo:core/Array";
import Int "mo:core/Int";
import Time "mo:core/Time";

import Types "../types/chess-game";
import ChessGame "chess-game";

// The eight Hex wind spells. They change the board once, when they are cast,
// and keep no state afterwards.
//   Zotu / Zoto (Basic), Zomantu (Skilled), Conbaotu (Advanced): sideways
//     winds. "Benfy" blows from the caster's right to the caster's left,
//     "Benchai" from the left to the right. Pieces slide as far as they can,
//     up to the row's maximum, and never onto or through another piece.
//   Luc Swhy (Mastery): every piece, centre first, moves one square up, down,
//     left or right.
//   Vet Dolin Sao Moc (OP): every piece, centre first, jumps up to 8 squares
//     in any of 8 directions onto a free square.
// A move is skipped when it would put a king in check that was not already in
// check, and a pawn is never pushed onto the first or last rank.
module {
  type Piece = Types.Piece;
  type Team = Types.Team;
  type Board = [?Piece];

  // The new board and the squares pieces landed on (empty when nothing moved).
  public type WindResult = { board : Board; moved : [Nat]; moves : [(Nat, Nat)] };

  public func isWindSpell(name : Text) : Bool {
    name == "Zotu Benfy" or name == "Zoto Benchai" or name == "Zomantu Benfy" or name == "Zomantu Benchai" or name == "Conbaotu Benfy" or name == "Conbaotu Benchai" or name == "Luc Swhy" or name == "Vet Dolin Sao Moc";
  };

  // (rank 1..8 counted from White, furthest squares blown) for a sideways wind.
  func rowsFor(name : Text) : [(Nat, Nat)] {
    if (name == "Zotu Benfy" or name == "Zoto Benchai") {
      [(4, 1), (5, 1)];
    } else if (name == "Zomantu Benfy" or name == "Zomantu Benchai") {
      [(3, 1), (4, 2), (5, 2), (6, 1)];
    } else if (name == "Conbaotu Benfy" or name == "Conbaotu Benchai") {
      [(2, 1), (3, 2), (4, 3), (5, 3), (6, 2), (7, 1)];
    } else { [] };
  };

  // -1 blows towards the a-file, +1 towards the h-file. White sees the h-file
  // on the right; Black sits opposite, so Black's left and right are swapped.
  func windDir(name : Text, caster : Team) : Int {
    let fromRight = name == "Zotu Benfy" or name == "Zomantu Benfy" or name == "Conbaotu Benfy";
    let whiteDir : Int = if (fromRight) { -1 } else { 1 };
    switch (caster) {
      case (#White) { whiteDir };
      case (#Black) { -whiteDir };
    };
  };

  // True when the position is worse for either king than it was before the spell.
  func makeBad(board : Board) : (Board) -> Bool {
    let w0 = ChessGame.isInCheck(board, #White);
    let b0 = ChessGame.isInCheck(board, #Black);
    func(x : Board) : Bool {
      (not w0 and ChessGame.isInCheck(x, #White)) or (not b0 and ChessGame.isInCheck(x, #Black));
    };
  };

  func withMove(b : Board, src : Nat, dst : Nat) : Board {
    let p = b[src];
    Array.tabulate<?Piece>(
      64,
      func(i : Nat) : ?Piece {
        if (i == dst) { p } else if (i == src) { null } else { b[i] };
      },
    );
  };

  func blow(board : Board, name : Text, caster : Team) : WindResult {
    let bad = makeBad(board);
    var b = board;
    var moved : [Nat] = [];
    var moves : [(Nat, Nat)] = [];
    let dir : Int = windDir(name, caster);
    for ((rank, maxSteps) in rowsFor(name).values()) {
      let base : Nat = (rank - 1) * 8;
      var i : Nat = 0;
      while (i < 8) {
        // Start from the edge the wind blows towards, so pieces shift in turn.
        let f : Nat = if (dir < 0) { i } else { 7 - i };
        i += 1;
        switch (b[base + f]) {
          case null {};
          case (?_) {
            var far : Nat = 0;
            var k : Nat = 1;
            var open = true;
            while (open and k <= maxSteps) {
              let nf : Int = f + dir * k;
              if (nf < 0 or nf > 7) {
                open := false;
              } else if (b[base + Int.abs(nf)] != null) {
                open := false;
              } else {
                far := k;
                k += 1;
              };
            };
            var j : Nat = far;
            label place while (j >= 1) {
              let dst : Nat = Int.abs(base + f + dir * j);
              let trial = withMove(b, base + f, dst);
              if (not bad(trial)) {
                b := trial;
                moved := moved.concat([dst]);
                moves := moves.concat([(base + f, dst)]);
                break place;
              };
              j -= 1;
            };
          };
        };
      };
    };
    { board = b; moved; moves };
  };

  // Squares in order of distance from the centre of the board.
  func centreOrder() : [Nat] {
    var out : [Nat] = [];
    var d : Nat = 0;
    while (d <= 98) {
      var sq : Nat = 0;
      while (sq < 64) {
        let fi : Int = sq % 8;
        let ri : Int = sq / 8;
        let a : Int = 2 * fi - 7;
        let c : Int = 2 * ri - 7;
        if (Int.abs(a * a + c * c) == d) { out := out.concat([sq]) };
        sq += 1;
      };
      d += 1;
    };
    out;
  };

  // Luc Swhy (hop = false) and Vet Dolin Sao Moc (hop = true).
  func shuffle(board : Board, hop : Bool) : WindResult {
    let bad = makeBad(board);
    var b = board;
    var moved : [Nat] = [];
    var moves : [(Nat, Nat)] = [];
    var seed : Nat = Int.abs(Time.now()) % 2147483647 + 1;
    func next(n : Nat) : Nat {
      seed := (seed * 1103515245 + 12345) % 2147483648;
      (seed / 65536) % n;
    };
    let dfs : [Int] = [1, -1, 0, 0, 1, 1, -1, -1];
    let drs : [Int] = [0, 0, 1, -1, 1, -1, 1, -1];
    for (sq in centreOrder().values()) {
      switch (board[sq]) {
        case null {};
        case (?p) {
          let fi : Int = sq % 8;
          let ri : Int = sq / 8;
          let tries : Nat = if (hop) { 60 } else { 4 };
          let start : Nat = next(4);
          var t : Nat = 0;
          label find while (t < tries) {
            let d : Nat = if (hop) { next(8) } else { (start + t) % 4 };
            let n : Nat = if (hop) { 1 + next(8) } else { 1 };
            t += 1;
            let nf : Int = fi + dfs[d] * n;
            let nr : Int = ri + drs[d] * n;
            if (nf >= 0 and nf <= 7 and nr >= 0 and nr <= 7) {
              let dst : Nat = Int.abs(nr) * 8 + Int.abs(nf);
              let pawnOnBackRank = p.pieceType == #Pawn and (nr == 0 or nr == 7);
              if (b[dst] == null and not pawnOnBackRank) {
                let trial = withMove(b, sq, dst);
                if (not bad(trial)) {
                  b := trial;
                  moved := moved.concat([dst]);
                  moves := moves.concat([(sq, dst)]);
                  break find;
                };
              };
            };
          };
        };
      };
    };
    { board = b; moved; moves };
  };

  // Cast a wind spell for `caster`. A name that is not a wind spell changes nothing.
  public func cast(board : Board, name : Text, caster : Team) : WindResult {
    if (not isWindSpell(name)) { return { board; moved = []; moves = [] } };
    let result =
      if (name == "Luc Swhy") { shuffle(board, false) }
      else if (name == "Vet Dolin Sao Moc") { shuffle(board, true) }
      else { blow(board, name, caster) };
    result;
  };
};
