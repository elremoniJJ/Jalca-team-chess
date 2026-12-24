import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";

import Types "../types/quest-progress";

// Quest-mode progress, saved per Internet Identity account. Guests keep their
// progress in the browser only; on sign-in the app merges both and saves here.
// Progress only ever moves forward: a save can add realms, sections, stages
// and perks, but never removes or lowers anything already stored.
mixin (questProgressStore : Types.QuestProgressStore) {

  func isAnonymous(caller : Principal) : Bool {
    Principal.equal(caller, Principal.fromText("2vxsx-fae"));
  };

  func empty() : Types.QuestProgress {
    {
      realmsDone = [];
      sectionReached = [];
      unlockedStages = [];
      perks = [];
      updatedAt = 0;
    };
  };

  func unionNat(a : [Nat], b : [Nat], cap : Nat) : [Nat] {
    var out : [Nat] = a;
    for (x in b.values()) {
      if (out.size() < cap and not out.any(func(y : Nat) : Bool { y == x })) {
        out := out.concat([x]);
      };
    };
    out;
  };

  func unionText(a : [Text], b : [Text], cap : Nat) : [Text] {
    var out : [Text] = a;
    for (x in b.values()) {
      if (x.size() > 0 and x.size() <= 40 and out.size() < cap and not out.any(func(y : Text) : Bool { y == x })) {
        out := out.concat([x]);
      };
    };
    out;
  };

  func mergeSections(a : [(Nat, Nat)], b : [(Nat, Nat)]) : [(Nat, Nat)] {
    var out : [(Nat, Nat)] = a;
    for (pair in b.values()) {
      let stage = pair.0;
      let section = pair.1;
      var found = false;
      var rebuilt : [(Nat, Nat)] = [];
      for (have in out.values()) {
        if (have.0 == stage) {
          found := true;
          rebuilt := rebuilt.concat([(stage, if (section > have.1) { section } else { have.1 })]);
        } else {
          rebuilt := rebuilt.concat([have]);
        };
      };
      if (not found and rebuilt.size() < 32) {
        rebuilt := rebuilt.concat([(stage, section)]);
      };
      out := rebuilt;
    };
    out;
  };

  // The signed-in player's saved Quest progress (empty when nothing is saved
  // or the caller is not signed in).
  public shared query ({ caller }) func getMyQuestProgress() : async Types.QuestProgress {
    if (isAnonymous(caller)) { return empty() };
    switch (questProgressStore.items.get(caller)) {
      case (?p) { p };
      case null { empty() };
    };
  };

  // Save progress for the signed-in player. It is merged with what is already
  // stored, so it can only move forward, and the merged result is returned.
  public shared ({ caller }) func saveMyQuestProgress(
    progress : Types.QuestProgress,
  ) : async Types.QuestProgress {
    if (isAnonymous(caller)) {
      Runtime.trap("Sign in with Internet Identity to save Quest progress");
    };
    let have = switch (questProgressStore.items.get(caller)) {
      case (?p) { p };
      case null { empty() };
    };
    let merged : Types.QuestProgress = {
      realmsDone = unionNat(have.realmsDone, progress.realmsDone, 32);
      sectionReached = mergeSections(have.sectionReached, progress.sectionReached);
      unlockedStages = unionText(have.unlockedStages, progress.unlockedStages, 32);
      perks = unionText(have.perks, progress.perks, 256);
      updatedAt = Time.now();
    };
    questProgressStore.items.add(caller, merged);
    merged;
  };
};
