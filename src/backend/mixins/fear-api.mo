import FearTypes "../types/fear";

// Read-only view of the fear spells, for the board: how many more moves each
// team must make without moving forward (0 = not frightened).
mixin (fearStore : FearTypes.FearStore) {
  public query func getFearStatus() : async { white : Nat; black : Nat } {
    { white = fearStore.white; black = fearStore.black };
  };
};
