import Order "mo:core/Order";
import Principal "mo:core/Principal";
import Text "mo:core/Text";

import ChessTypes "../types/chess-game";
import SpeedRunTypes "../types/speed-run";
import Types "../types/quest-stats";
import Prize "../lib/prize";

// Counts how often Quest mode is entered: by Internet Identity players (per principal) and by guest
// devices (per random anonymous id). Only the owner (the admin principal checked by every admin
// call) can read the totals; nobody else can see anyone's numbers.
mixin (questStatsStore : Types.QuestStatsStore, speedRunStore : SpeedRunTypes.SpeedRunStore, rosterBindings : ChessTypes.RosterBindingStore) {

  // The most guest devices remembered, so the list cannot grow without end.
  func maxGuestDevices() : Nat { 100_000 };

  // Called once each time a player enters single-player Quest mode. A signed-in player is counted
  // under their Internet Identity; a guest under the anonymous id their browser made (8 to 64 characters).
  public shared ({ caller }) func recordQuestEntry(guestId : ?Text) : async () {
    if (caller.isAnonymous()) {
      switch (guestId) {
        case (?id) {
          if (id.size() < 8 or id.size() > 64) { return };
          switch (questStatsStore.guests.get(id)) {
            case (?n) { questStatsStore.guests.add(id, n + 1) };
            case null {
              if (questStatsStore.guests.size() < maxGuestDevices()) {
                questStatsStore.guests.add(id, 1);
              };
            };
          };
        };
        case null {};
      };
    } else {
      switch (questStatsStore.entries.get(caller)) {
        case (?n) { questStatsStore.entries.add(caller, n + 1) };
        case null { questStatsStore.entries.add(caller, 1) };
      };
    };
  };

  // The name shown for a player: the Quest name they chose, else their arena name, else a shortened id.
  func questStatsNameOf(p : Principal) : Text {
    switch (speedRunStore.items.get(p)) {
      case (?r) { if (r.name.size() > 0) { return r.name } };
      case null {};
    };
    for ((_, binding) in rosterBindings.items.entries()) {
      if (Principal.equal(binding.principal, p) and binding.displayName.size() > 0) {
        return binding.displayName;
      };
    };
    let t = p.toText();
    let chars = t.toArray();
    if (chars.size() <= 12) { return t };
    Text.fromArray(chars.sliceToArray(0, 5)) # "..." # Text.fromArray(chars.sliceToArray(chars.size() - 3, chars.size()));
  };

  // The totals for the owner's window; null for anybody else.
  public shared query ({ caller }) func getQuestStats() : async ?Types.QuestStats {
    if (not Prize.isAdmin(caller)) { return null };
    var rows : [Types.QuestStatsPlayer] = [];
    for ((p, n) in questStatsStore.entries.entries()) {
      rows := rows.concat([{ name = questStatsNameOf(p); entries = n }]);
    };
    let sorted = rows.sort(func(a : Types.QuestStatsPlayer, b : Types.QuestStatsPlayer) : Order.Order {
      if (a.entries > b.entries) { #less } else if (a.entries < b.entries) { #greater } else { #equal };
    });
    ?{
      guestDevices = questStatsStore.guests.size();
      identityPlayers = questStatsStore.entries.size();
      players = sorted;
    };
  };
};
