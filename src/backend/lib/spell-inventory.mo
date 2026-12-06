import Map "mo:core/Map";

import Types "../types/spell-inventory";

module {
  // Maximum spells kept for one guest, so the temporary store cannot grow
  // without limit.
  let guestMaxItems : Nat = 100;

  public func newGuestStore() : Types.GuestSpellStore {
    { var items = Map.empty(); var nextId = 0; var walletChosen = Map.empty() };
  };

  // ---- Internet Identity accounts ----

  public func listAccount(store : Types.SpellInventoryStore, owner : Principal) : [Types.InventoryItem] {
    switch (store.items.get(owner)) {
      case (?list) list;
      case null [];
    };
  };

  public func addAccount(store : Types.SpellInventoryStore, owner : Principal, spellName : Text, gameNumber : Nat) {
    let item : Types.InventoryItem = { id = store.nextId; spellName; gameNumber };
    store.nextId += 1;
    store.items.add(owner, listAccount(store, owner).concat([item]));
  };

  // Remove and return one spell, or null when the owner does not hold it.
  public func takeAccount(store : Types.SpellInventoryStore, owner : Principal, id : Nat) : ?Types.InventoryItem {
    let list = listAccount(store, owner);
    switch (list.find(func(x) = x.id == id)) {
      case (?item) {
        store.items.add(owner, list.filter(func(x) = x.id != id));
        ?item;
      };
      case null null;
    };
  };

  // ---- Guests (temporary) ----

  public func listGuest(store : Types.GuestSpellStore, owner : Text) : [Types.InventoryItem] {
    switch (store.items.get(owner)) {
      case (?list) list;
      case null [];
    };
  };

  public func addGuest(store : Types.GuestSpellStore, owner : Text, spellName : Text, gameNumber : Nat) {
    let list = listGuest(store, owner);
    if (list.size() >= guestMaxItems) { return };
    let item : Types.InventoryItem = { id = store.nextId; spellName; gameNumber };
    store.nextId += 1;
    store.items.add(owner, list.concat([item]));
  };

  public func takeGuest(store : Types.GuestSpellStore, owner : Text, id : Nat) : ?Types.InventoryItem {
    let list = listGuest(store, owner);
    switch (list.find(func(x) = x.id == id)) {
      case (?item) {
        store.items.add(owner, list.filter(func(x) = x.id != id));
        ?item;
      };
      case null null;
    };
  };
};
