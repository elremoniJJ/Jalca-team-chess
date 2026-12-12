import Map "mo:core/Map";

module {
  // A player's Quest-mode progress, saved in their Internet Identity account.
  //
  // realmsDone: the realms (stages) the player has finished, e.g. [1].
  // sectionReached: for each stage, the furthest section reached, as
  //   (stage, section) pairs, e.g. [(2, 4)].
  // unlockedStages: stages the player has unlocked by name, e.g. ["krasue"].
  // perks: things the player keeps between levels, e.g. "subao-ve-start".
  public type QuestProgress = {
    realmsDone : [Nat];
    sectionReached : [(Nat, Nat)];
    unlockedStages : [Text];
    perks : [Text];
    updatedAt : Int;
  };

  public type QuestProgressStore = {
    var items : Map.Map<Principal, QuestProgress>;
  };
};
