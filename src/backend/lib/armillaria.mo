import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";

import Types "../types/armillaria";

// Pure helpers for the Armillaria board.
module {
  public let maxChars : Nat = 140;
  public let showNewest : Nat = 50;
  public let maxKept : Nat = 1000;
  // At least this long between two posts of one player (nanoseconds, 60 s).
  public let gapNs : Int = 60_000_000_000;

  // Words that may not appear anywhere in a post (matched in lower case).
  let blockedWords : [Text] = [
    "fuck", "shit", "cunt", "bitch", "nigger", "nigga", "faggot", "retard",
    "whore", "slut", "rape", "kys", "http://", "https://", "www.", ".com",
  ];

  func containsWord(hay : [Char], needle : [Char]) : Bool {
    let n = needle.size();
    if (n == 0 or hay.size() < n) { return false };
    var i = 0;
    while (i + n <= hay.size()) {
      var j = 0;
      while (j < n and hay[i + j] == needle[j]) { j += 1 };
      if (j == n) { return true };
      i += 1;
    };
    false;
  };

  public func isBlocked(text : Text) : Bool {
    let hay = text.toLower().toArray();
    for (w in blockedWords.values()) {
      if (containsWord(hay, w.toArray())) { return true };
    };
    false;
  };

  public func add(store : Types.ArmillariaStore, author : Principal, name : Text, text : Text, now : Int) : Types.PostResult {
    let n = text.size();
    if (n == 0) { return #empty };
    if (n > maxChars) { return #tooLong };
    if (isBlocked(text)) { return #blocked };
    switch (store.lastAt.get(author)) {
      case (?t) { if (now - t < gapNs) { return #tooSoon } };
      case null {};
    };
    let id = store.nextId;
    store.nextId := id + 1;
    store.lastAt.add(author, now);
    let all = store.posts.concat([{ id = id; author = author; name = name; text = text; at = now }]);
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

  // The newest `showNewest` posts, newest first.
  public func newest(store : Types.ArmillariaStore, caller : Principal) : [Types.ArmView] {
    let total = store.posts.size();
    let n = if (total < showNewest) { total } else { showNewest };
    Array.tabulate<Types.ArmView>(n, func(i : Nat) : Types.ArmView {
      let p = store.posts[total - 1 - i];
      { id = p.id; name = p.name; text = p.text; at = p.at; mine = p.author == caller };
    });
  };
};
