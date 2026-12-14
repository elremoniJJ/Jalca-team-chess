import List "mo:core/List";

import Types "../types/chess-game";
import ShieldTypes "../types/shield-and-spell-resolution";
import SpellTypes "../types/spells";
import ChessGame "chess-game";
import Spells "spells";
import Wind "wind";

// Jalca's free spells: which spell to cast, and with what power. Pure
// functions only; the casting itself reuses the game's own spell code
// (ShieldResolution.botCast), so shields, board effects and the spell log
// behave exactly as they do for a human's spell.
module {
  public type BotSpell = {
    name : Text;
    kind : ShieldTypes.SpellKind;
    necromancy : Bool;
    level : Nat;
  };

  // 1 = Basic, 2 = Skilled, 3 = Advanced, 4 = Mastery, 5 = OP.
  func levelNumber(l : SpellTypes.SpellLevel) : Nat {
    switch (l) {
      case (#Basic) 1;
      case (#Skilled) 2;
      case (#Advanced) 3;
      case (#Mastery) 4;
      case (#OP) 5;
    };
  };

  // Odds of each level when several are allowed (renormalised over the
  // levels that actually have a usable spell).
  func levelWeight(n : Nat) : Nat {
    if (n == 1) { 50 } else if (n == 2) { 25 } else if (n == 3) { 13 } else if (n == 4) { 8 } else { 4 };
  };

  func countOf(board : [?Types.Piece], color : Types.Team, t : Types.PieceType) : Nat {
    var n = 0;
    for (sq in board.values()) {
      switch (sq) {
        case (?p) { if (p.color == color and p.pieceType == t) { n += 1 } };
        case null {};
      };
    };
    n;
  };

  func summonType(name : Text) : ?Types.PieceType {
    if (name == "Thayma") { ?#Pawn } else if (name == "Hipsy Titam") { ?#Knight } else if (name == "Lazarus") { ?#Bishop } else if (name == "Cuoclot Sac Wonmuc Rook") { ?#Rook } else if (name == "Anne Boleyn") { ?#Queen } else { null };
  };

  // Would this spell actually change the board right now? (No point wasting a
  // removal spell on a piece the enemy no longer has.)
  func hasEffect(board : [?Types.Piece], team : Types.Team, name : Text) : Bool {
    let enemy = ChessGame.opponent(team);
    if (name == "Tia Lua" or name == "Cau Lua" or name == "Hoa Boc" or name == "Buc Tung Lua" or name == "Mua Lua" or name == "Bendika") {
      return countOf(board, enemy, #Pawn) > 0;
    };
    if (name == "Bendika Tah") {
      return countOf(board, #White, #Pawn) + countOf(board, #Black, #Pawn) > 0;
    };
    if (name == "Mayban Dadoy Tron" or name == "Bamburgh") {
      return countOf(board, enemy, #Rook) > 0;
    };
    if (Wind.isWindSpell(name)) { return true };
    if (name == "Newkai Dodan") { return countOf(board, enemy, #Queen) > 0 };
    if (name == "Chila Cao") { return countOf(board, enemy, #Knight) > 0 };
    if (name == "Handom Zitie Zumuc") { return countOf(board, enemy, #Bishop) > 0 };
    switch (summonType(name)) {
      case (?t) {
        switch (ChessGame.summonPiece(board, team, t)) {
          case (?_) true;
          case null false;
        };
      };
      case null false;
    };
  };

  // ---------- Summon limits ----------
  // Jalca stops summoning once the pieces he has summoned (and that are still
  // on the board) plus the new piece would be worth more than 10 points.
  public let summonPointsCap : Nat = 10;

  func summonedPoints(board : [?Types.Piece], team : Types.Team) : Nat {
    var n = 0;
    for (sq in board.values()) {
      switch (sq) {
        case (?p) { if (p.color == team and p.summoned) { n += ChessGame.pieceValue(p.pieceType) } };
        case null {};
      };
    };
    n;
  };

  // A summon is allowed only if the pieces Jalca has already summoned plus
  // the new piece stay within the cap (10 points).
  func summonLimitReached(board : [?Types.Piece], team : Types.Team, name : Text) : Bool {
    switch (summonType(name)) {
      case (?t) { summonedPoints(board, team) + ChessGame.pieceValue(t) > summonPointsCap };
      case null false;
    };
  };

  // Jalca unchained stops casting necromancy (killing) spells once the
  // opponent is down to this much material or less.
  let necromancyStopMaterial : Nat = 12;

  // Is this one of the summoning spells (a piece is placed on the board)?
  public func isSummon(name : Text) : Bool {
    switch (summonType(name)) {
      case (?_) true;
      case null false;
    };
  };

  func pickIn(board : [?Types.Piece], team : Types.Team, necromancy : Bool, lo : Nat, hi : Nat, r : Nat) : ?BotSpell {
    let pool = List.empty<BotSpell>();
    for (e in Spells.spellTable.minor.concat(Spells.spellTable.major).values()) {
      switch (e.magicCategory, e.level) {
        case (?mc, ?lv) {
          let isNecro = switch (mc) { case (#Necromancy) true; case _ false };
          let isConj = switch (mc) { case (#Conjuring) true; case _ false };
          if ((necromancy and isNecro) or ((not necromancy) and isConj)) {
            let n = levelNumber(lv);
            let allowed =
              if (isNecro) { ChessGame.materialOf(board, ChessGame.opponent(team)) > necromancyStopMaterial }
              else { not summonLimitReached(board, team, e.name) };
            if (allowed and n >= lo and n <= hi and hasEffect(board, team, e.name)) {
              let kind : ShieldTypes.SpellKind = switch (e.category) {
                case (#Major) #Major;
                case _ #Minor;
              };
              pool.add({ name = e.name; kind; necromancy; level = n });
            };
          };
        };
        case _ {};
      };
    };
    let all = pool.toArray();
    if (all.size() == 0) { return null };
    let levels : [Nat] = [1, 2, 3, 4, 5];
    func present(n : Nat) : Bool {
      for (s in all.values()) { if (s.level == n) { return true } };
      false;
    };
    var total = 0;
    for (n in levels.values()) { if (present(n)) { total += levelWeight(n) } };
    var roll = r % total;
    var chosen = 0;
    for (n in levels.values()) {
      if (chosen == 0 and present(n)) {
        if (roll < levelWeight(n)) { chosen := n } else { roll -= levelWeight(n) };
      };
    };
    let atLevelList = List.empty<BotSpell>();
    for (s in all.values()) { if (s.level == chosen) { atLevelList.add(s) } };
    let atLevel = atLevelList.toArray();
    ?atLevel[(r / total) % atLevel.size()];
  };

  // Pick a spell for `team` among levels `lo`..`hi` (1..5). 50/50 between
  // Necromancy and Summoning (Conjuring); if the chosen kind has nothing
  // useful in range, the other kind is tried. Null when nothing fits.
  // `r` is one random number.
  public func pickSpell(board : [?Types.Piece], team : Types.Team, lo : Nat, hi : Nat, r : Nat) : ?BotSpell {
    let firstNecro = r % 2 == 0;
    let r2 = r / 2;
    switch (pickIn(board, team, firstNecro, lo, hi, r2)) {
      case (?s) ?s;
      case null pickIn(board, team, not firstNecro, lo, hi, r2);
    };
  };

  // The spell Jalca casts when he is bored: a queen, if she can be placed.
  public func boredSpell(board : [?Types.Piece], team : Types.Team) : ?BotSpell {
    if (not hasEffect(board, team, "Anne Boleyn")) { return null };
    if (summonLimitReached(board, team, "Anne Boleyn")) { return null };
    ?{ name = "Anne Boleyn"; kind = #Minor; necromancy = false; level = 4 };
  };

  // The spell's power: 2 to 6.
  public func powerFor(r : Nat) : Nat {
    2 + ((r / 100_000) % 5);
  };

  // ---------- The Jalca family ----------
  // Six computer players take turns, one per game, in this fixed order. The
  // bot is still ONE player in the lobby; only its name and its spell habits
  // change from game to game.
  //   kill         - the spell it casts FIRST whenever it would have an effect
  //                  (removes or changes the opponent's pieces of its kind).
  //   summon       - the spell it casts otherwise, when its rhythm says so.
  //   everyTurn    - summons on every turn, whatever the material.
  public type Persona = {
    name : Text;
    kill : ?Text;
    summon : Text;
    everyTurn : Bool;
    unchained : Bool;
  };

  public let personas : [Persona] = [
    { name = "Jalca unchained"; kill = null; summon = "Anne Boleyn"; everyTurn = false; unchained = true },
    { name = "Sir Jalca"; kill = ?"Chila Cao"; summon = "Hipsy Titam"; everyTurn = false; unchained = false },
    { name = "Juggernaut Jalca"; kill = ?"Bamburgh"; summon = "Cuoclot Sac Wonmuc Rook"; everyTurn = false; unchained = false },
    { name = "Saint Jalca"; kill = ?"Handom Zitie Zumuc"; summon = "Lazarus"; everyTurn = false; unchained = false },
    { name = "Lady Jalca"; kill = ?"Newkai Dodan"; summon = "Anne Boleyn"; everyTurn = false; unchained = false },
    { name = "Peon Jalca"; kill = ?"Bendika"; summon = "Thayma"; everyTurn = true; unchained = false },
  ];

  // Game number 1 is Jalca unchained, game 2 is Sir Jalca, and so on round
  // the circle. The game number is fixed for the whole of a game.
  public func personaIndexFor(gameNumber : Nat) : Nat {
    (gameNumber + personas.size() - 1) % personas.size();
  };

  public func personaFor(gameNumber : Nat) : Persona {
    personas[personaIndexFor(gameNumber)];
  };

  // ---------- Difficulty tiers ----------
  // 0 Easy, 1 Tricky, 2 Challenging, 3 Nightmarish. `every`: he casts only on
  // every Nth turn of his own. `cutoff`: no spell while he leads by this many
  // points or more. `levelHi`: the highest spell level he draws freely (1 Basic
  // .. 4 Mastery); his own signature spells ignore it. `shield`: Subao Ve on his
  // first turn.
  public type Tier = {
    name : Text;
    short : Text;
    maxSummon : Nat;
    maxNecro : Nat;
    levelHi : Nat;
    every : Nat;
    cutoff : Nat;
    shield : Bool;
  };

  public let tiers : [Tier] = [
    { name = "Easy"; short = "E"; maxSummon = 2; maxNecro = 2; levelHi = 2; every = 3; cutoff = 5; shield = false },
    { name = "Tricky"; short = "T"; maxSummon = 5; maxNecro = 5; levelHi = 3; every = 3; cutoff = 10; shield = false },
    { name = "Challenging"; short = "C"; maxSummon = 5; maxNecro = 5; levelHi = 4; every = 2; cutoff = 10; shield = false },
    { name = "Nightmarish"; short = "N"; maxSummon = 1_000; maxNecro = 1_000; levelHi = 4; every = 2; cutoff = 10; shield = true },
  ];

  // "Easy Peon Jalca": the tier name in front of the persona's name.
  public func botName(tier : Nat, persona : Nat) : Text {
    tiers[tier].name # " " # personas[persona].name;
  };

  // The short form for tight places: "N Juggernaut Jalca".
  public func botShortName(tier : Nat, persona : Nat) : Text {
    tiers[tier].short # " " # personas[persona].name;
  };

  // Slayer slot: tier * 6 + persona (24 slots).
  public func slotFor(tier : Nat, persona : Nat) : Nat {
    tier * personas.size() + persona;
  };

  public func slotCount() : Nat {
    tiers.size() * personas.size();
  };

  // His own spells: the summon and the kill spell of his persona.
  func isSignature(p : Persona, spell : Text) : Bool {
    spell == p.summon or p.kill == ?spell;
  };

  // Spells a persona may not cast below Nightmarish.
  func lockedBelowNightmarish(p : Persona, spell : Text) : Bool {
    (p.name == "Peon Jalca" and spell == "Bendika") or (p.name == "Juggernaut Jalca" and spell == "Mayban Dadoy Tron");
  };

  // The spell for this turn, or null. Summons and killing spells are drawn from
  // the levels the tier allows (Jalca unchained always up to Mastery), plus the
  // persona's own signature spells at any tier, except the two locked above.
  // `summonsCast` and `killsCast` are what he has already cast this game; the
  // tier's maximums apply to each. Half of the time he prefers his signature
  // spell when one is on offer. `r` is one random number.
  public func pickForTier(
    board : [?Types.Piece],
    team : Types.Team,
    tier : Nat,
    persona : Nat,
    summonsCast : Nat,
    killsCast : Nat,
    r : Nat,
  ) : ?BotSpell {
    let t = tiers[tier];
    let p = personas[persona];
    let hi = if (p.unchained) { 4 } else { t.levelHi };
    let summons = List.empty<BotSpell>();
    let kills = List.empty<BotSpell>();
    for (e in Spells.spellTable.minor.concat(Spells.spellTable.major).values()) {
      let sig = isSignature(p, e.name);
      let isConj = switch (e.magicCategory) {
        case (?#Conjuring) true;
        case _ false;
      };
      let isNecro = switch (e.magicCategory) {
        case (?#Necromancy) true;
        case _ false;
      };
      let isKill = isNecro or p.kill == ?e.name or Wind.isWindSpell(e.name);
      let n = switch (e.level) {
        case (?lv) levelNumber(lv);
        case null 0;
      };
      let locked = tier < 3 and lockedBelowNightmarish(p, e.name);
      if ((isConj or isKill) and n > 0 and (n <= hi or sig) and (not locked) and hasEffect(board, team, e.name)) {
        let kind : ShieldTypes.SpellKind = switch (e.category) {
          case (#Major) #Major;
          case _ #Minor;
        };
        if (isConj) {
          if (summonsCast < t.maxSummon) { summons.add({ name = e.name; kind; necromancy = false; level = n }) };
        } else {
          if (killsCast < t.maxNecro) { kills.add({ name = e.name; kind; necromancy = true; level = n }) };
        };
      };
    };
    let sa = summons.toArray();
    let ka = kills.toArray();
    let killFirst = r % 2 == 0;
    let r2 = r / 2;
    let kindList : [BotSpell] =
      if (killFirst) { if (ka.size() > 0) { ka } else { sa } }
      else { if (sa.size() > 0) { sa } else { ka } };
    if (kindList.size() == 0) { return null };
    let sigs = List.empty<BotSpell>();
    for (s in kindList.values()) {
      if (isSignature(p, s.name)) { sigs.add(s) };
    };
    let sigArr = sigs.toArray();
    if (sigArr.size() > 0 and r2 % 2 == 0) {
      ?sigArr[(r2 / 2) % sigArr.size()];
    } else {
      ?kindList[(r2 / 2) % kindList.size()];
    };
  };

  // The power of Nightmarish's opening Subao Ve: 3 to 6.
  public func shieldPower(r : Nat) : Nat {
    3 + ((r / 100_000) % 4);
  };

  // Every name a player may not take (compared without regard to case): the six
  // Jalca names, each with its four tier prefixes, in full and in short form.
  public func isReservedName(name : Text) : Bool {
    let lower = name.toLower();
    if (lower == "jalca") { return true };
    for (p in personas.values()) {
      if (p.name.toLower() == lower) { return true };
      for (t in tiers.values()) {
        if ((t.name # " " # p.name).toLower() == lower) { return true };
        if ((t.short # " " # p.name).toLower() == lower) { return true };
      };
    };
    false;
  };

  // Look a spell up by name and describe it the way the bot needs it.
  func spellNamed(name : Text) : ?BotSpell {
    for (e in Spells.spellTable.minor.concat(Spells.spellTable.major).values()) {
      if (e.name == name) {
        let kind : ShieldTypes.SpellKind = switch (e.category) {
          case (#Major) #Major;
          case _ #Minor;
        };
        let necro = switch (e.magicCategory) {
          case (?#Necromancy) true;
          case _ false;
        };
        let lv = switch (e.level) {
          case (?l) levelNumber(l);
          case null 0;
        };
        return ?{ name; kind; necromancy = necro; level = lv };
      };
    };
    null;
  };

  // The persona's first-choice spell: the one that removes the opponent's
  // pieces of its kind, when it would actually do something.
  public func killSpell(p : Persona, board : [?Types.Piece], team : Types.Team) : ?BotSpell {
    switch (p.kill) {
      case (?k) { if (hasEffect(board, team, k)) { spellNamed(k) } else { null } };
      case null null;
    };
  };

  // The persona's summon, when a piece can be placed.
  public func summonSpell(p : Persona, board : [?Types.Piece], team : Types.Team) : ?BotSpell {
    if (summonLimitReached(board, team, p.summon)) { return null };
    if (hasEffect(board, team, p.summon)) { spellNamed(p.summon) } else { null };
  };

  // Material bands: 0 = behind, 1 = level up to 6 points ahead, 2 = 7 or more
  // points ahead.
  public func bandOf(mine : Nat, theirs : Nat) : Nat {
    if (mine < theirs) { 0 } else if (mine - theirs <= 6) { 1 } else { 2 };
  };

  // How many of its own turns, counted from the moment the band began, make
  // one summon: every turn, every 2nd turn, or every 3rd turn.
  public func summonDue(band : Nat, turnsInBand : Nat) : Bool {
    let period = if (band == 0) { 1 } else if (band == 1) { 2 } else { 3 };
    turnsInBand % period == 0;
  };
};
