import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";

import Types "../types/quest-progress";

// "Redo quest": lets a signed-in player take named perks back out of their saved Quest progress.
// Saving progress (saveMyQuestProgress) can only ever add, so without this a redone quest would be
// merged back in the next time the app syncs. Nothing else is touched: realms, sections and unlocked
// stages stay as they are. The stored shape is unchanged, so no migration is needed.
mixin (questProgressStore : Types.QuestProgressStore) {

  // Remove these exact perks from the caller's saved progress; returns the progress that is left.
  public shared ({ caller }) func removeMyQuestPerks(
    perks : [Text],
  ) : async Types.QuestProgress {
    if (Principal.equal(caller, Principal.fromText("2vxsx-fae"))) {
      Runtime.trap("Sign in with Internet Identity to change Quest progress");
    };
    if (perks.size() > 256) {
      Runtime.trap("Too many perks to remove at once");
    };
    let have : Types.QuestProgress = switch (questProgressStore.items.get(caller)) {
      case (?p) { p };
      case null {
        {
          realmsDone = [];
          sectionReached = [];
          unlockedStages = [];
          perks = [];
          updatedAt = 0;
        };
      };
    };
    var kept : [Text] = [];
    for (p in have.perks.values()) {
      if (not perks.any(func(r : Text) : Bool { r == p })) {
        kept := kept.concat([p]);
      };
    };
    let next : Types.QuestProgress = {
      realmsDone = have.realmsDone;
      sectionReached = have.sectionReached;
      unlockedStages = have.unlockedStages;
      perks = kept;
      updatedAt = Time.now();
    };
    questProgressStore.items.add(caller, next);
    next;
  };
};
