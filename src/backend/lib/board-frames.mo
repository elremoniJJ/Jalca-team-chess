import List "mo:core/List";

import Types "../types/chess-game";
import FrameTypes "../types/board-frames";

// Saved board positions for the replay buttons. Runtime-only (not stable): a
// canister upgrade in the middle of a game simply starts the history again.
module {
  // A game never gets near this many frames; the cap only protects memory.
  let maxFrames : Nat = 1000;

  public func newStore() : FrameTypes.FrameStore {
    { var items = []; var generation = 0 };
  };

  // Start a fresh history (called once at the start of every game).
  public func reset(store : FrameTypes.FrameStore) {
    store.items := [];
    store.generation += 1;
  };

  public func teamName(team : Types.Team) : Text {
    switch (team) {
      case (#White) "White";
      case (#Black) "Black";
    };
  };

  func squareName(sq : Nat) : Text {
    let files = ["a", "b", "c", "d", "e", "f", "g", "h"];
    let ranks = ["1", "2", "3", "4", "5", "6", "7", "8"];
    files[sq % 8] # ranks[sq / 8];
  };

  func pieceText(p : Types.Piece) : Text {
    let (w, b) = switch (p.pieceType) {
      case (#Pawn) ("P", "p");
      case (#Knight) ("N", "n");
      case (#Bishop) ("B", "b");
      case (#Rook) ("R", "r");
      case (#Queen) ("Q", "q");
      case (#King) ("K", "k");
      case (#Paladin) ("A", "a");
    };
    switch (p.color) {
      case (#White) w;
      case (#Black) b;
    };
  };

  func make(kind : Text, caption : Text, from : Int, to : Int, board : [?Types.Piece]) : FrameTypes.BoardFrame {
    var text = "";
    let summoned = List.empty<Nat>();
    var i = 0;
    for (slot in board.values()) {
      switch (slot) {
        case (?p) {
          text #= pieceText(p);
          if (p.summoned) { summoned.add(i) };
        };
        case null { text #= "." };
      };
      i += 1;
    };
    { kind; caption; fromSquare = from; toSquare = to; board = text; summoned = summoned.toArray() };
  };

  func add(store : FrameTypes.FrameStore, frame : FrameTypes.BoardFrame) {
    if (store.items.size() >= maxFrames) { return };
    store.items := store.items.concat([frame]);
  };

  public func addStart(store : FrameTypes.FrameStore, board : [?Types.Piece], openingName : ?Text) {
    let caption = switch (openingName) {
      case (?n) "Start: " # n;
      case null "Start of game";
    };
    add(store, make("start", caption, -1, -1, board));
  };

  public func addMove(store : FrameTypes.FrameStore, board : [?Types.Piece], team : Types.Team, from : Nat, to : Nat) {
    add(store, make("move", teamName(team) # ": " # squareName(from) # "-" # squareName(to), from, to, board));
  };

  // `by` is who cast it (e.g. "White", or "Jalca (Black)"). `fired` is false
  // when the other team's shield stopped it; the board is then unchanged but
  // the step is still shown.
  public func addSpell(store : FrameTypes.FrameStore, board : [?Types.Piece], by : Text, spellName : Text, fired : Bool) {
    let caption = by # " cast " # spellName # (if (fired) "" else " (blocked by the shield)");
    add(store, make("spell", caption, -1, -1, board));
  };

  func countChar(text : Text, c : Char) : Nat {
    var n = 0;
    for (ch in text.chars()) {
      if (ch == c) { n += 1 };
    };
    n;
  };

  // The piece types (never the king) the team has lost in the current game,
  // found by comparing each saved board position with the one before it.
  // Whenever the team has fewer pieces than a step earlier, every type whose
  // count went down counts as lost. A promotion keeps the number of pieces
  // the same, so it is not a loss, and a Paladin merge is not a loss either.
  // Runtime-only like the frames: after an upgrade mid-game the list starts
  // again. Order: queen, rook, bishop, knight, pawn.
  public func lostTypes(store : FrameTypes.FrameStore, team : Types.Team) : [Types.PieceType] {
    let letters : [(Char, Types.PieceType)] = switch (team) {
      case (#White) [('Q', #Queen), ('R', #Rook), ('B', #Bishop), ('N', #Knight), ('P', #Pawn)];
      case (#Black) [('q', #Queen), ('r', #Rook), ('b', #Bishop), ('n', #Knight), ('p', #Pawn)];
    };
    let paladin : Char = switch (team) {
      case (#White) 'A';
      case (#Black) 'a';
    };
    var lostQueen = false;
    var lostRook = false;
    var lostBishop = false;
    var lostKnight = false;
    var lostPawn = false;
    let frames = store.items;
    var i = 1;
    while (i < frames.size()) {
      let before = frames[i - 1].board;
      let after = frames[i].board;
      var totalBefore = 0;
      var totalAfter = 0;
      for ((c, _) in letters.values()) {
        totalBefore += countChar(before, c);
        totalAfter += countChar(after, c);
      };
      let paladinGain = countChar(after, paladin) > countChar(before, paladin);
      if (totalAfter < totalBefore and not paladinGain) {
        for ((c, t) in letters.values()) {
          if (countChar(after, c) < countChar(before, c)) {
            switch (t) {
              case (#Queen) { lostQueen := true };
              case (#Rook) { lostRook := true };
              case (#Bishop) { lostBishop := true };
              case (#Knight) { lostKnight := true };
              case (#Pawn) { lostPawn := true };
              case (_) {};
            };
          };
        };
      };
      i += 1;
    };
    let out = List.empty<Types.PieceType>();
    if (lostQueen) { out.add(#Queen) };
    if (lostRook) { out.add(#Rook) };
    if (lostBishop) { out.add(#Bishop) };
    if (lostKnight) { out.add(#Knight) };
    if (lostPawn) { out.add(#Pawn) };
    out.toArray();
  };

  public func list(store : FrameTypes.FrameStore) : FrameTypes.BoardFrameList {
    { generation = store.generation; frames = store.items };
  };
};
