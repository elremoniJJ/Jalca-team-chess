import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";

import Types "../types/armillaria";

// Pure helpers for the Armillaria board.
module {
  public let maxChars : Nat = 140;
  // How many entries one page holds, and how many the board keeps in all (a safety cap).
  public let pageSize : Nat = 40;
  public let maxKept : Nat = 20_000;
  // At least this long between two posts of one player (nanoseconds, 60 s).
  public let gapNs : Int = 60_000_000_000;

  public func add(store : Types.ArmillariaStore, author : Principal, text : Text, now : Int) : Types.PostResult {
    let n = text.size();
    if (n == 0) { return #empty };
    if (n > maxChars) { return #tooLong };
    switch (store.lastAt.get(author)) {
      case (?t) { if (now - t < gapNs) { return #tooSoon } };
      case null {};
    };
    let id = store.nextId;
    store.nextId := id + 1;
    store.lastAt.add(author, now);
    let all = store.posts.concat([{ id = id; author = author; text = text; at = now }]);
    store.posts := if (all.size() > maxKept) {
      Array.tabulate<Types.ArmPost>(maxKept, func(i : Nat) : Types.ArmPost { all[all.size() - maxKept + i] });
    } else { all };
    #ok(id);
  };

  // True when a post of that id by that author existed and was removed.
  public func remove(store : Types.ArmillariaStore, author : Principal, id : Nat) : Bool {
    var found = false;
    var kept : [Types.ArmPost] = [];
    for (p in store.posts.values()) {
      if (p.id == id and p.author == author) { found := true } else { kept := kept.concat([p]) };
    };
    if (found) { store.posts := kept };
    found;
  };

  // One page of entries, newest first. `center` is an entry number: the page is built around it (that entry in the
  // middle). A number above the highest, or no number, gives the newest page. A number that no longer exists
  // (deleted) uses the next entry that does.
  public func page(store : Types.ArmillariaStore, caller : Principal, center : ?Nat) : Types.ArmPage {
    let total = store.posts.size();
    if (total == 0) { return { highest = 0; count = 0; posts = [] } };
    let highest = store.posts[total - 1].id;
    // `mid` is the index (0 = oldest) the page is built around.
    var mid : Nat = total - 1;
    switch (center) {
      case (?c) {
        if (c <= highest) {
          // The first entry whose id is at least c (ids only grow, so a binary search works).
          var lo : Nat = 0;
          var hi : Nat = total - 1;
          while (lo < hi) {
            let m = (lo + hi) / 2;
            if (store.posts[m].id < c) { lo := m + 1 } else { hi := m };
          };
          mid := lo;
        };
      };
      case null {};
    };
    let half : Nat = pageSize / 2;
    var first : Nat = if (mid > half) { mid - half } else { 0 };
    var last : Nat = first + pageSize; // exclusive
    if (last > total) {
      last := total;
      first := if (total > pageSize) { total - pageSize } else { 0 };
    };
    let n : Nat = last - first;
    let posts = Array.tabulate<Types.ArmView>(n, func(i : Nat) : Types.ArmView {
      let p = store.posts[last - 1 - i];
      { id = p.id; text = p.text; at = p.at; mine = p.author == caller };
    });
    { highest = highest; count = total; posts = posts };
  };
};
