import Int "mo:core/Int";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

import ChessTypes "../types/chess-game";
import Types "../types/speed-run";
import SpeedRun "../lib/speed-run";

// Quest speed runs. Only a player signed in with Internet Identity who also has
// an in-game name bound to it takes part: nobody else gets a clock, a time or
// a place on the board. The backend measures every time itself, from the
// moment the level starts to the moment the player reports the win, so a
// time cannot be invented by the browser.
mixin (speedRunStore : Types.SpeedRunStore, rosterBindings : ChessTypes.RosterBindingStore) {

  // Levels being timed right now, keyed by "<principal>|<level key>". A run is
  // lost when the canister restarts, which is harmless: the next start begins
  // a new one. Transient on purpose.
  transient let speedActiveRuns = Map.empty<Text, Int>();

  func speedIsAnonymous(caller : Principal) : Bool {
    Principal.equal(caller, Principal.fromText("2vxsx-fae"));
  };

  // The in-game name bound to this Internet Identity, if any.
  func speedRunNameOf(caller : Principal) : ?Text {
    if (speedIsAnonymous(caller)) { return null };
    // The name the player chose (or saved at the last arena login).
    switch (speedRunStore.items.get(caller)) {
      case (?r) { if (r.name.size() > 0) { return ?r.name } };
      case null {};
    };
    // Otherwise the name of the live arena roster binding, if any.
    for ((_, binding) in rosterBindings.items.entries()) {
      if (Principal.equal(binding.principal, caller) and binding.displayName.size() > 0) {
        return ?binding.displayName;
      };
    };
    null;
  };

  func speedRunKey(caller : Principal, key : Text) : Text {
    caller.toText() # "|" # key;
  };

  // The caller's speed-run name, or null when they do not take part.
  public shared query ({ caller }) func getMySpeedRunName() : async ?Text {
    speedRunNameOf(caller);
  };

  // Choose the name shown on the speed run board (2 to 20 characters). Only a
  // signed-in player can; the name is saved against their Internet Identity.
  public shared ({ caller }) func setSpeedRunName(name : Text) : async Bool {
    if (speedIsAnonymous(caller)) { return false };
    if (name.size() < 2 or name.size() > 20) { return false };
    SpeedRun.setName(speedRunStore, caller, name, Time.now());
    true;
  };

  // Start (or restart) the clock for a level. False when the caller does not
  // take part or the level key is not valid.
  public shared ({ caller }) func startSpeedLevel(key : Text) : async Bool {
    switch (speedRunNameOf(caller)) {
      case null { return false };
      case (?_) {};
    };
    if (not SpeedRun.isValidKey(key)) { return false };
    speedActiveRuns.add(speedRunKey(caller, key), Time.now());
    true;
  };

  // Stop the clock after a win. Returns the time in milliseconds, or null when
  // nothing was recorded (not taking part, no clock running, or a time outside
  // the sane range). A better time replaces the player's best for the level.
  public shared ({ caller }) func finishSpeedLevel(key : Text) : async ?Nat {
    let name = switch (speedRunNameOf(caller)) {
      case (?n) { n };
      case null { return null };
    };
    if (not SpeedRun.isValidKey(key)) { return null };
    let rk = speedRunKey(caller, key);
    let started = switch (speedActiveRuns.get(rk)) {
      case (?t) { t };
      case null { return null };
    };
    speedActiveRuns.remove(rk);
    let now = Time.now();
    let elapsedNs = now - started;
    if (elapsedNs <= 0) { return null };
    let ms = Int.abs(elapsedNs / 1_000_000);
    if (ms < SpeedRun.minMs or ms > SpeedRun.maxMs) { return null };
    let have : Types.SpeedRunRecord = switch (speedRunStore.items.get(caller)) {
      case (?r) { r };
      case null { { name = name; best = []; updatedAt = 0 } };
    };
    speedRunStore.items.add(caller, SpeedRun.withBest(have, name, key, ms, now));
    ?ms;
  };

  // The top 3 per level, the top 3 stage totals and the caller's own times.
  public shared query ({ caller }) func getSpeedBoard() : async Types.SpeedBoard {
    SpeedRun.board(speedRunStore, caller);
  };
};
