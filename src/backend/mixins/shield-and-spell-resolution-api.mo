import Time "mo:core/Time";

import BurnTypes "../types/burn";
import ChessGameTypes "../types/chess-game";
import RecorderTypes "../types/game-recorder";
import Types "../types/shield-and-spell-resolution";
import ShieldResolution "../lib/shield-and-spell-resolution";
import FrameTypes "../types/board-frames";
import BoardFrames "../lib/board-frames";
import InvTypes "../types/spell-inventory";
import SpellInventory "../lib/spell-inventory";
import Spells "../lib/spells";
import DiseaseTypes "../types/disease";
import Disease "../lib/disease";
import FearTypes "../types/fear";
import Fear "../lib/fear";

mixin (
  shieldResolutionStore : Types.ShieldResolutionStore,
  burnStore : BurnTypes.BurnStore,
  gameState : ChessGameTypes.GameState,
  players : ChessGameTypes.PlayerStore,
  recorder : RecorderTypes.RecorderStore,
  concludeBySpellCheck : (ChessGameTypes.Team, Text, ChessGameTypes.Timestamp) -> async (),
  concludeByInsufficientMaterial : (ChessGameTypes.Timestamp) -> async (),
  boardFrames : FrameTypes.FrameStore,
  rosterBindings : ChessGameTypes.RosterBindingStore,
  spellInventoryStore : InvTypes.SpellInventoryStore,
  guestSpells : InvTypes.GuestSpellStore,
  diseaseStore : DiseaseTypes.DiseaseStore,
  fearStore : FearTypes.FearStore,
) {
  // Burn-in-progress guard: true while a burnAndPlay is mid-flight (between
  // the guard set and its clear). Prevents a second concurrent burnAndPlay
  // from interleaving with the first across the Nft.burnNft await inside
  // ShieldResolution.burnAndPlay. Set BEFORE the burn call (so it is set
  // before Nft.burnNft) and cleared on every exit path (success, early #err
  // return, and trap) via a try/finally. Transient: this is a runtime-only
  // guard — if the canister restarts, no burnAndPlay is actually in-flight,
  // so the flag must re-initialize to false rather than persist a stale true.
  transient var burnInProgress : Bool = false;

  // Burn and play an NFT spell for the current Move_Maker. The Move_Maker
  // calls this after their NFT is burned. Enforces the burn restrictions
  // server-side, applies the shield math, and returns the burn-and-play
  // payload the distinct toast renders plus the updated shield state. When the
  // spell's board effect left the defending king in check, the game concludes
  // immediately as a win for the caster via the concludeBySpellCheck callback.
  // After an accepted cast: record the board position, then conclude the game
  // when the spell won it or left insufficient material.
  // A Hex disease spell needs a piece to infect. Checked BEFORE anything is
  // burned, so a cast with no valid target is refused and the spell is kept.
  func diseaseRefusal(spellName : Text) : ?Text {
    if (Disease.isDiseaseSpell(spellName) and not Disease.hasTarget(gameState.board, diseaseStore.items, gameState.currentTurn, spellName)) {
      ?("No enemy piece can catch " # spellName # " right now");
    } else { null };
  };

  // Wind spells move pieces: their diseases move with them.
  func windMoved(moves : [(Nat, Nat)]) {
    diseaseStore.items := Disease.remap(diseaseStore.items, moves);
  };

  func finishBurn(result : Types.BurnAndPlayResult2) : async () {
      switch (result) {
        case (#ok({ burn })) {
          // A Hex disease that got through the shield infects a random piece.
          if (Disease.isDiseaseSpell(burn.spellName)) {
            let fired = switch (burn.resolution) { case (?x) x.firesOnBoard; case null false };
            if (fired) {
              let infected = Disease.infect(gameState.board, diseaseStore.items, burn.team, burn.spellName);
              diseaseStore.items := infected.items;
            };
          };
          // A Hex fear spell that got through the shield frightens the other team.
          if (Fear.isFearSpell(burn.spellName)) {
            let fearFired = switch (burn.resolution) { case (?x) x.firesOnBoard; case null false };
            if (fearFired) { Fear.cast(fearStore, burn.team, burn.spellName) };
          };
          BoardFrames.addSpell(boardFrames, gameState.board, BoardFrames.teamName(burn.team), burn.spellName, switch (burn.resolution) { case (?x) x.firesOnBoard; case null true });
          switch (burn.spellCheckWin) {
            case (?winner) {
              await concludeBySpellCheck(winner, burn.spellName, Time.now());
            };
            case null {
              // No spell-check win. When the spell's board effect left the
              // position with insufficient material, conclude the game as a
              // draw (#InsufficientMaterial) the same way the normal move path
              // does. A spell-check win takes precedence: the game is already
              // concluded, so the draw is not triggered.
              if (burn.insufficientMaterial) {
                await concludeByInsufficientMaterial(Time.now());
              };
            };
          };
        };
        case (#err(_)) {};
      };
  };

  // The kind (Subao Ve, Minor, Major or Balls) of a spell, from the spell table.
  func spellKindFor(spellName : Text) : ?Types.SpellKind {
    for (entry in Spells.allSpells().values()) {
      if (entry.name == spellName) {
        return ?(switch (entry.category) {
          case (#Block) #SubaoVe;
          case (#Major) #Major;
          case (#Minor) #Minor;
          case (#Balls) #Balls;
        });
      };
    };
    null;
  };

  // Cast a spell kept in an inventory (Internet Identity account or guest).
  // Same rules as burnAndPlay; the spell leaves the inventory only when the
  // cast is accepted.
  func castFromSpells(
    caller : Principal,
    principal : ChessGameTypes.PseudoPrincipal,
    itemId : Nat,
  ) : async Types.BurnAndPlayResult2 {
    let bound = rosterBindings.items.get(principal);
    switch (bound) {
      case (?b) {
        if (b.principal != caller) {
          return #err("These spells belong to a different Internet Identity account");
        };
      };
      case null {};
    };
    let list = switch (bound) {
      case (?b) SpellInventory.listAccount(spellInventoryStore, b.principal);
      case null SpellInventory.listGuest(guestSpells, principal);
    };
    let item = switch (list.find(func(x) = x.id == itemId)) {
      case (?x) x;
      case null { return #err("That spell is not in your spells") };
    };
    let kind = switch (spellKindFor(item.spellName)) {
      case (?k) k;
      case null { return #err("Unknown spell") };
    };
    switch (diseaseRefusal(item.spellName)) {
      case (?message) { return #err(message) };
      case null {};
    };
    let request : Types.BurnAndPlayRequest = {
      tokenId = item.id;
      spellName = item.spellName;
      gameNumber = ?item.gameNumber;
      kind;
    };
    let consume = func() : Bool {
      switch (bound) {
        case (?b) {
          switch (SpellInventory.takeAccount(spellInventoryStore, b.principal, itemId)) {
            case (?_) true;
            case null false;
          };
        };
        case null {
          switch (SpellInventory.takeGuest(guestSpells, principal, itemId)) {
            case (?_) true;
            case null false;
          };
        };
      };
    };
    let result = await ShieldResolution.burnAndPlay(
      shieldResolutionStore,
      burnStore,
      gameState,
      players,
      recorder,
      principal,
      request,
      BoardFrames.lostTypes(boardFrames, #White),
      BoardFrames.lostTypes(boardFrames, #Black),
      ?{ spellName = item.spellName; gameNumber = item.gameNumber; consume },
      windMoved,
    );
    await finishBurn(result);
    result;
  };

  // Cast a spell from the player's own spells (Internet Identity account or
  // guest spells) instead of burning an NFT.
  public shared ({ caller }) func burnAndPlayFromSpells(
    principal : ChessGameTypes.PseudoPrincipal,
    itemId : Nat,
  ) : async Types.BurnAndPlayResult2 {
    if (burnInProgress) {
      return #err("A burn is already in progress");
    };
    burnInProgress := true;
    try {
      await castFromSpells(caller, principal, itemId);
    } finally {
      burnInProgress := false;
    };
  };

  public func burnAndPlay(
    principal : ChessGameTypes.PseudoPrincipal,
    request : Types.BurnAndPlayRequest,
  ) : async Types.BurnAndPlayResult2 {
    // Burn-in-progress guard: set BEFORE the burn call (and therefore before
    // Nft.burnNft inside ShieldResolution.burnAndPlay). A second burnAndPlay
    // arriving while this one is mid-flight is rejected here, so two calls can
    // never interleave across the burn await. Cleared on every exit path by
    // the try/finally below — including early #err returns and a trap.
    if (burnInProgress) {
      return #err("A burn is already in progress");
    };
    burnInProgress := true;
    try {
      switch (diseaseRefusal(request.spellName)) {
        case (?message) { return #err(message) };
        case null {};
      };
      let result = await ShieldResolution.burnAndPlay(
        shieldResolutionStore,
        burnStore,
        gameState,
        players,
        recorder,
        principal,
        request,
        BoardFrames.lostTypes(boardFrames, #White),
        BoardFrames.lostTypes(boardFrames, #Black),
        null,
        windMoved,
      );
      await finishBurn(result);
      result;
    } finally {
      // Clear the burn-in-progress guard on every exit path of burnAndPlay:
      // success, every early #err return, and a trap.
      burnInProgress := false;
    };
  };

  // Read the current per-game shield totals for both teams, so the frontend's
  // two embedded team windows (White and Black) can render each team's
  // current shield total and the space beneath it for the defensive number.
  public query func getShieldState() : async Types.ShieldState {
    ShieldResolution.getShieldState(shieldResolutionStore);
  };

  // Read the current shield-and-spell-resolution snapshot: both shields plus
  // the pending burn-and-play result for the toast poll. Read-only so the
  // frontend can poll for the burn-and-play toast.
  public query func getShieldResolutionSnapshot() : async Types.ShieldResolutionSnapshot {
    ShieldResolution.getShieldResolutionSnapshot(shieldResolutionStore);
  };
};
