import Map "mo:core/Map";

module {
  // Quest-mode speed runs. A level is identified by a key "<stage>-<level>",
  // e.g. "1-4" (Kingdom level 4) or "2-5" (The Chase, step 5, counted from 1).
  //
  // SpeedRunRecord: one player's best time for each level they have beaten.
  //   name:  the in-game name bound to the player's Internet Identity.
  //   best:  (level key, best time in milliseconds) pairs.
  public type SpeedRunRecord = {
    name : Text;
    best : [(Text, Nat)];
    updatedAt : Int;
  };

  public type SpeedRunStore = {
    var items : Map.Map<Principal, SpeedRunRecord>;
  };

  public type SpeedEntry = { name : Text; ms : Nat };

  // The top 3 per level, the top 3 stage totals (players with a time for every
  // level of the stage) and the caller's own best times.
  public type SpeedBoard = {
    levels : [(Text, [SpeedEntry])];
    stages : [(Nat, [SpeedEntry])];
    mine : [(Text, Nat)];
  };
};
