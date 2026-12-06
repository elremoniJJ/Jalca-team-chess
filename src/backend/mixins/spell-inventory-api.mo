import Runtime "mo:core/Runtime";

import Types "../types/chess-game";
import InvTypes "../types/spell-inventory";
import SpellInventory "../lib/spell-inventory";

// Spell inventories: the spells a player keeps in their Internet Identity
// account (permanent) or as a guest (temporary), and the player's choice of
// where the next earned spell goes (account or wallet).
mixin (
  rosterBindings : Types.RosterBindingStore,
  spellInventoryStore : InvTypes.SpellInventoryStore,
  guestSpells : InvTypes.GuestSpellStore,
) {
  // The player's own spells. A player bound to an Internet Identity can only
  // read them with that identity; a guest's spells are read by roster key.
  public shared query ({ caller }) func getMySpells(
    principal : Types.PseudoPrincipal,
  ) : async [InvTypes.InventoryItem] {
    switch (rosterBindings.items.get(principal)) {
      case (?binding) {
        if (binding.principal == caller) {
          SpellInventory.listAccount(spellInventoryStore, binding.principal);
        } else { [] };
      };
      case null { SpellInventory.listGuest(guestSpells, principal) };
    };
  };

  // Where the player's next earned spell goes: their choice (true = wallet),
  // and whether they are signed in with an Internet Identity.
  public shared query ({ caller }) func getRewardDestination(
    principal : Types.PseudoPrincipal,
  ) : async InvTypes.DestinationInfo {
    switch (rosterBindings.items.get(principal)) {
      case (?binding) {
        {
          chosen = if (binding.principal == caller) {
            spellInventoryStore.walletChosen.get(binding.principal);
          } else { null };
          bound = true;
        };
      };
      case null {
        { chosen = guestSpells.walletChosen.get(principal); bound = false };
      };
    };
  };

  // Choose where the next earned spell goes: true = the wallet (an NFT),
  // false = the account (II) or the temporary guest spells.
  public shared ({ caller }) func setRewardDestination(
    principal : Types.PseudoPrincipal,
    wallet : Bool,
  ) : async () {
    switch (rosterBindings.items.get(principal)) {
      case (?binding) {
        if (binding.principal != caller) {
          Runtime.trap("This player is signed in with a different Internet Identity account");
        };
        spellInventoryStore.walletChosen.add(binding.principal, wallet);
      };
      case null { guestSpells.walletChosen.add(principal, wallet) };
    };
  };
};
