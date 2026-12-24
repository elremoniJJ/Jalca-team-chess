import Array "mo:core/Array";

import Types "../types/speed-run";

// Pure helpers for the Quest speed runs.
module {
  // A level faster than this, or slower than the cap, is not recorded.
  public let minMs : Nat = 5_000;
  public let maxMs : Nat = 21_600_000;

  // How many levels each stage has. Stage 1 is the Kingdom (6 levels), stage 2
  // is The Chase (13 steps). Other stages have no speed run yet.
  public func levelCount(stage : Nat) : Nat {
    if (stage == 1) { 6 } else if (stage == 2) { 6 } else { 0 };
  };

  public func stageList() : [Nat] { [1, 2] };

  // Remember the in-game name of a signed-in player at arena login, but only
  // when they have no speed-run name yet (a name chosen in Quest is kept).
  public func rememberName(store : Types.SpeedRunStore, player : Principal, name : Text, now : Int) {
    if (name.size() == 0) { return };
    switch (store.items.get(player)) {
      case (?r) {
        if (r.name.size() == 0) { store.items.add(player, { r with name = name }) };
      };
      case null {
        store.items.add(player, { name = name; best = []; updatedAt = now });
      };
    };
  };

  // Set (or change) the speed-run name of a signed-in player, keeping their times.
  public func setName(store : Types.SpeedRunStore, player : Principal, name : Text, now : Int) {
    switch (store.items.get(player)) {
      case (?r) { store.items.add(player, { r with name = name }) };
      case null { store.items.add(player, { name = name; best = []; updatedAt = now }) };
    };
  };

  public func keyOf(stage : Nat, n : Nat) : Text {
    stage.toText() # "-" # n.toText();
  };

  public func isValidKey(key : Text) : Bool {
    for (s in stageList().values()) {
      var n = 1;
      while (n <= levelCount(s)) {
        if (keyOf(s, n) == key) { return true };
        n += 1;
      };
    };
    false;
  };

  public func bestFor(rec : Types.SpeedRunRecord, key : Text) : ?Nat {
    for ((k, ms) in rec.best.values()) {
      if (k == key) { return ?ms };
    };
    null;
  };

  // The record with `ms` stored for `key` when it beats the old time (or there
  // is none), and the latest name.
  public func withBest(rec : Types.SpeedRunRecord, name : Text, key : Text, ms : Nat, now : Int) : Types.SpeedRunRecord {
    var found = false;
    var best : [(Text, Nat)] = [];
    for ((k, v) in rec.best.values()) {
      if (k == key) {
        found := true;
        best := best.concat([(k, if (ms < v) { ms } else { v })]);
      } else {
        best := best.concat([(k, v)]);
      };
    };
    if (not found) { best := best.concat([(key, ms)]) };
    { name = name; best = best; updatedAt = now };
  };

  // Sum of the best times of every level of the stage; null when one is missing.
  public func stageTotal(rec : Types.SpeedRunRecord, stage : Nat) : ?Nat {
    var total = 0;
    var n = 1;
    while (n <= levelCount(stage)) {
      switch (bestFor(rec, keyOf(stage, n))) {
        case (?ms) { total += ms };
        case null { return null };
      };
      n += 1;
    };
    ?total;
  };

  // The three fastest entries, fastest first.
  func topThree(rows : [Types.SpeedEntry]) : [Types.SpeedEntry] {
    let sorted = rows.sort(func(a, b) {
      if (a.ms < b.ms) { #less }
      else if (a.ms > b.ms) { #greater }
      else { #equal };
    });
    let n = if (sorted.size() < 3) { sorted.size() } else { 3 };
    Array.tabulate<Types.SpeedEntry>(n, func(i : Nat) : Types.SpeedEntry { sorted[i] });
  };

  public func board(store : Types.SpeedRunStore, caller : Principal) : Types.SpeedBoard {
    let all = store.items.entries().toArray();
    var levels : [(Text, [Types.SpeedEntry])] = [];
    var stages : [(Nat, [Types.SpeedEntry])] = [];
    for (s in stageList().values()) {
      var n = 1;
      while (n <= levelCount(s)) {
        let key = keyOf(s, n);
        var rows : [Types.SpeedEntry] = [];
        for ((_, rec) in all.values()) {
          switch (bestFor(rec, key)) {
            case (?ms) { rows := rows.concat([{ name = rec.name; ms = ms }]) };
            case null {};
          };
        };
        levels := levels.concat([(key, topThree(rows))]);
        n += 1;
      };
      var totals : [Types.SpeedEntry] = [];
      for ((_, rec) in all.values()) {
        switch (stageTotal(rec, s)) {
          case (?ms) { totals := totals.concat([{ name = rec.name; ms = ms }]) };
          case null {};
        };
      };
      stages := stages.concat([(s, topThree(totals))]);
    };
    let mine = switch (store.items.get(caller)) {
      case (?r) { r.best };
      case null { [] };
    };
    { levels = levels; stages = stages; mine = mine };
  };
};
