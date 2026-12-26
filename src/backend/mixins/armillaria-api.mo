import Time "mo:core/Time";

import Types "../types/armillaria";
import Armillaria "../lib/armillaria";

// The Armillaria board. Anyone may read. Only a player signed in with Internet
// Identity may write, and only to delete their own posts. The time of every post
// is the canister's clock. There is no word filter: players have only 140
// characters and must be free to abbreviate.
mixin (armillariaStore : Types.ArmillariaStore) {

  // The newest 50 posts, newest first. `mine` marks the caller's own posts.
  public shared query ({ caller }) func getArmillariaPosts() : async [Types.ArmView] {
    Armillaria.newest(armillariaStore, caller);
  };

  public shared ({ caller }) func postArmillaria(text : Text) : async Types.PostResult {
    if (caller.isAnonymous()) { return #notSignedIn };
    Armillaria.add(armillariaStore, caller, text, Time.now());
  };

  // Delete one of the caller's own posts.
  public shared ({ caller }) func deleteArmillaria(id : Nat) : async Bool {
    Armillaria.remove(armillariaStore, caller, id);
  };
};
