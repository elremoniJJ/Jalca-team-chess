import Types "../types/chess-game";
import FearTypes "../types/fear";
import ChessGame "chess-game";

// The three Hex fear spells. The caster's opponent cannot move any piece
// toward the caster's side for its next 1, 2 or 3 moves. Forward means a
// destination rank closer to the enemy side (higher for White, lower for
// Black); sideways and backward moves, castling included, stay legal. Spells
// do not stack: a new cast on a team that is already frightened keeps
// whichever has more moves left. If every legal move of the frightened team
// would be forward, the fear is ignored for that move, so it can never cause
// a stalemate or leave the game stuck.
module {
  type Team = Types.Team;
  type Move = Types.Move;

  public func isFearSpell(name : Text) : Bool {
    name == "Noisa" or name == "Runray" or name == "Tin Twung";
  };

  // How many of the opponent's moves the spell lasts.
  public func turnsFor(name : Text) : Nat {
    if (name == "Noisa") { 1 } else if (name == "Runray") { 2 } else if (name == "Tin Twung") { 3 } else { 0 };
  };

  public func turnsLeft(store : FearTypes.FearStore, team : Team) : Nat {
    switch (team) { case (#White) store.white; case (#Black) store.black };
  };

  public func reset(store : FearTypes.FearStore) {
    store.white := 0;
    store.black := 0;
  };

  // Cast by `caster`: the other team is frightened. No stacking.
  public func cast(store : FearTypes.FearStore, caster : Team, spellName : Text) {
    let n = turnsFor(spellName);
    if (n == 0) { return };
    switch (ChessGame.opponent(caster)) {
      case (#White) { if (n > store.white) { store.white := n } };
      case (#Black) { if (n > store.black) { store.black := n } };
    };
  };

  // `mover` has just made a move: one fewer move left under the spell.
  public func afterMove(store : FearTypes.FearStore, mover : Team) {
    switch (mover) {
      case (#White) { if (store.white > 0) { store.white -= 1 } };
      case (#Black) { if (store.black > 0) { store.black -= 1 } };
    };
  };

  // True when the move goes toward the enemy side for `team`.
  public func isForward(team : Team, move : Move) : Bool {
    let from = ChessGame.rank(move.fromSquare);
    let to = ChessGame.rank(move.toSquare);
    switch (team) {
      case (#White) { to > from };
      case (#Black) { to < from };
    };
  };

  // The moves the frightened team may make. Falls back to all of them when
  // none would be left.
  public func filterMoves(store : FearTypes.FearStore, team : Team, moves : [Move]) : [Move] {
    if (turnsLeft(store, team) == 0) { return moves };
    let ok = moves.filter(func(m : Move) : Bool { not isForward(team, m) });
    if (ok.size() == 0) { moves } else { ok };
  };

  // Is this single move forbidden by fear? `legal` is the team's full list of
  // legal moves, used to tell whether any non-forward move exists.
  public func forbids(store : FearTypes.FearStore, team : Team, move : Move, legal : [Move]) : Bool {
    if (turnsLeft(store, team) == 0) { return false };
    if (not isForward(team, move)) { return false };
    legal.any(func(m : Move) : Bool { not isForward(team, m) });
  };
};
