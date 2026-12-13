module {
  // A piece carrying a Hex disease (Be Ben, Rat Ben, Be Neyum Ben, Rat Neyum
  // Ben, Be Hoaitoo). The piece is identified by the square it stands on; the
  // square follows the piece when it moves.
  //   turnsLeft: how many more moves its owner must make before it dies.
  //   spreads:   true for Be Hoaitoo's carrier: when it dies it infects every
  //              piece on the eight surrounding squares (kings excepted).
  public type DiseasedPiece = {
    square : Nat;
    turnsLeft : Nat;
    spreads : Bool;
  };

  // The diseased pieces of the current game. Emptied at every new game.
  public type DiseaseStore = {
    var items : [DiseasedPiece];
  };
};
