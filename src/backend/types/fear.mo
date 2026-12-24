module {
  // The Hex fear spells (Noisa, Runray, Tin Twung). For the rest of the
  // frightened team's next N moves none of its pieces may move toward the
  // enemy side; only sideways or backward moves are legal.
  //   white / black: how many more moves that team must make under the spell
  //                  (0 means it is not frightened). Emptied at every new game.
  public type FearStore = {
    var white : Nat;
    var black : Nat;
  };
};
