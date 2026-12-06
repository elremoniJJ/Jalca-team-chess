import Map "mo:core/Map";

module {
  // One spell kept in an inventory (instead of as an NFT). `id` is unique
  // within one owner's list. `gameNumber` is the game the spell was earned in:
  // like an NFT spell, an older spell is more powerful.
  public type InventoryItem = {
    id : Nat;
    spellName : Text;
    gameNumber : Nat;
  };

  // Spells kept in an Internet Identity account, keyed by the bound II
  // principal (permanent, survives upgrades through the migration chain).
  // `walletChosen` records the players who chose where the NEXT earned spell
  // goes: true = their wallet (NFT), false = their account. A player who has
  // not chosen has no entry.
  public type SpellInventoryStore = {
    var items : Map.Map<Principal, [InventoryItem]>;
    var nextId : Nat;
    var walletChosen : Map.Map<Principal, Bool>;
  };

  // Temporary spells of players who are not bound to an Internet Identity,
  // keyed by roster key. Runtime-only: removed when the player leaves and
  // cleared by every upgrade.
  public type GuestSpellStore = {
    var items : Map.Map<Text, [InventoryItem]>;
    var nextId : Nat;
    var walletChosen : Map.Map<Text, Bool>;
  };

  // Where a player's next earned spell goes.
  public type DestinationInfo = {
    // The player's own choice (true = wallet), or null when none was made.
    chosen : ?Bool;
    // Whether the player is signed in with an Internet Identity.
    bound : Bool;
  };
};
