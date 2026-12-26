import Time "mo:core/Time";

import Types "../types/armillaria";
import Armillaria "../lib/armillaria";

// The Armillaria board. Anyone may read. Only a player signed in with Internet
// Identity may write, and only to delete their own posts. The time of every post
// is the canister's clock. There is no word filter: players have only 140
// characters and must be free to abbreviate.
mixin (armillariaStore : Types.ArmillariaStore) {

  // One page of 40 entries, newest first. With a number, the page is built around that entry; a number above the
  // highest (or none) gives the newest page. `mine` marks the caller's own posts.
  public shared query ({ caller }) func getArmillariaPage(center : ?Nat) : async Types.ArmPage {
    Armillaria.page(armillariaStore, caller, center);
  };

  public shared ({ caller }) func postArmillaria(text : Text) : async Types.PostResult {
    if (caller.isAnonymous()) { return #notSignedIn };
    Armillaria.add(armillariaStore, caller, text, Time.now());
  };

  // Delete one of the caller's own posts.
  public shared ({ caller }) func deleteArmillaria(id : Nat) : async Bool {
    if (caller.isAnonymous()) { return false };
    Armillaria.remove(armillariaStore, caller, id);
  };
};
