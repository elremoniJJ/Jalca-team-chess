import Principal "mo:core/Principal";
import Time "mo:core/Time";

import ChessTypes "../types/chess-game";
import SpeedTypes "../types/speed-run";
import Types "../types/armillaria";
import Armillaria "../lib/armillaria";

// The Armillaria board. Anyone may read. Only a player signed in with Internet
// Identity who has an in-game name (the same name the speed runs use) may
// write, and only to delete their own posts. The time of every post is the
// canister's clock.
mixin (armillariaStore : Types.ArmillariaStore, speedRunStore : SpeedTypes.SpeedRunStore, rosterBindings : ChessTypes.RosterBindingStore) {

  func armNameOf(caller : Principal) : ?Text {
    if (Principal.equal(caller, Principal.fromText("2vxsx-fae"))) { return null };
    switch (speedRunStore.items.get(caller)) {
      case (?r) { if (r.name.size() > 0) { return ?r.name } };
      case null {};
    };
    for ((_, binding) in rosterBindings.items.entries()) {
      if (Principal.equal(binding.principal, caller) and binding.displayName.size() > 0) {
        return ?binding.displayName;
      };
    };
    null;
  };

  // The newest 50 posts, newest first. `mine` marks the caller's own posts.
  public shared query ({ caller }) func getArmillariaPosts() : async [Types.ArmView] {
    Armillaria.newest(armillariaStore, caller);
  };

  public shared ({ caller }) func postArmillaria(text : Text) : async Types.PostResult {
    switch (armNameOf(caller)) {
      case null { #needsName };
      case (?name) { Armillaria.add(armillariaStore, caller, name, text, Time.now()) };
    };
  };

  // Delete one of the caller's own posts.
  public shared ({ caller }) func deleteArmillaria(id : Nat) : async Bool {
    Armillaria.remove(armillariaStore, caller, id);
  };
};
