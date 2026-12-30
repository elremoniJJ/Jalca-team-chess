/**
 * The Easy Jalca bosses of Realm 1, a browser copy of the Easy tier of the
 * backend bot (backend/lib/bot-spells.mo): same personas, same spell list, same
 * rhythm (a spell on every 3rd turn of his own, never while he leads by 5 or
 * more points, at most 2 summons and 2 Necromancy spells), same move habits
 * (mate when he can, never allow a mate in one, capture when he can).
 */
import {
  type Board,
  type Color,
  type Game,
  type Move,
  type PT,
  applyMove,
  inCheck,
  kingSquare,
  legalMoves,
  materialOf,
  other,
  PIECE_VALUE,
} from "./chess";
import { type Diseased, hexTargets, infect, isDiseaseSpell, remapDiseased } from "./disease";
import { castWind } from "./wind";

export interface Persona {
  name: string;
  /** Favours the five Hex disease spells (the Rat King). */
  hex?: boolean;
  /** Favours the three Hex fear spells (the traffic officer). */
  fear?: boolean;
  /** The Crab-man: casts only the Pincer and the Tidal wave. */
  crab?: boolean;
  /** His first-choice killing spell, if he has one. */
  kill: string | null;
  /** His own summon. */
  summon: string;
  unchained: boolean;
}

/** Level 1 to 6 boss, in the order of the Kingdom. */
export const BOSS_PERSONAS: Persona[] = [
  { name: "Peon Jalca", kill: "Bendika", summon: "Thayma", unchained: false },
  { name: "Sir Jalca", kill: "Chila Cao", summon: "Hipsy Titam", unchained: false },
  { name: "Saint Jalca", kill: "Handom Zitie Zumuc", summon: "Lazarus", unchained: false },
  { name: "Juggernaut Jalca", kill: "Bamburgh", summon: "Cuoclot Sac Wonmuc Rook", unchained: false },
  { name: "Lady Jalca", kill: "Newkai Dodan", summon: "Anne Boleyn", unchained: false },
  { name: "Jalca Unchained", kill: null, summon: "Anne Boleyn", unchained: true },
];

/** The Rat King of Stage 2: plays like Jalca Unchained and loves disease. */
export const RAT_KING: Persona = {
  name: "Rat King",
  kill: null,
  summon: "Anne Boleyn",
  unchained: true,
  hex: true,
};

export function personaForLevel(level: number): Persona {
  return BOSS_PERSONAS[Math.max(0, Math.min(5, level - 1))];
}

/** Spell rhythm and limits of a difficulty tier, as in the backend table. */
export interface TierDef {
  name: string;
  maxSummon: number;
  maxNecro: number;
  levelHi: number;
  every: number;
  cutoff: number;
  /** Casts Subao Ve on his first turn (Nightmarish). */
  shield?: boolean;
}

export const TIERS = {
  easy: { name: "Easy", maxSummon: 2, maxNecro: 2, levelHi: 2, every: 3, cutoff: 5, shield: false },
  tricky: { name: "Tricky", maxSummon: 5, maxNecro: 5, levelHi: 3, every: 3, cutoff: 10, shield: false },
  challenging: { name: "Challenging", maxSummon: 5, maxNecro: 5, levelHi: 4, every: 2, cutoff: 10, shield: false },
  nightmarish: { name: "Nightmarish", maxSummon: 1000, maxNecro: 1000, levelHi: 4, every: 2, cutoff: 10, shield: true },
} as const satisfies Record<string, TierDef>;
export type TierKey = keyof typeof TIERS;
export const EASY: TierDef = TIERS.easy;

type Effect =
  | { k: "pawns"; n: number }
  | { k: "pawnsAll" }
  | { k: "pawnsBoth" }
  | { k: "revive" }
  | { k: "piece"; t: PT }
  | { k: "rooksAll" }
  | { k: "queenToKnight" }
  | { k: "summon"; t: PT; random?: boolean }
  | { k: "disease"; name: string }
  | { k: "fear"; turns: number }
  | { k: "wind"; name: string }
  | { k: "freeze"; n: number; turns: number };

export interface SpellDef {
  name: string;
  kind: "kill" | "summon" | "hex" | "elemental";
  /** 1 Basic, 2 Skilled, 3 Advanced, 4 Mastery, 5 OP. */
  level: number;
  effect: Effect;
  /** What the spell does, in a few words, for the message line. */
  says: string;
}

export const SPELLS: SpellDef[] = [
  { name: "Tia Lua", kind: "kill", level: 1, effect: { k: "pawns", n: 1 }, says: "burns 1 of {their} pawns" },
  { name: "Cau Lua", kind: "kill", level: 1, effect: { k: "pawns", n: 2 }, says: "burns up to 2 of {their} pawns" },
  { name: "Hoa Boc", kind: "kill", level: 2, effect: { k: "pawns", n: 3 }, says: "burns up to 3 of {their} pawns" },
  { name: "Buc Tung Lua", kind: "kill", level: 2, effect: { k: "pawns", n: 4 }, says: "burns up to 4 of {their} pawns" },
  { name: "Mua Lua", kind: "kill", level: 3, effect: { k: "pawns", n: 5 }, says: "burns up to 5 of {their} pawns" },
  { name: "Chila Cao", kind: "kill", level: 2, effect: { k: "piece", t: "Knight" }, says: "removes one of {their} knights" },
  { name: "Handom Zitie Zumuc", kind: "kill", level: 2, effect: { k: "piece", t: "Bishop" }, says: "removes one of {their} bishops" },
  { name: "Bamburgh", kind: "kill", level: 3, effect: { k: "piece", t: "Rook" }, says: "removes one of {their} rooks" },
  { name: "Mayban Dadoy Tron", kind: "kill", level: 4, effect: { k: "rooksAll" }, says: "removes all {their} rooks" },
  { name: "Bendika", kind: "kill", level: 4, effect: { k: "pawnsAll" }, says: "removes all {their} pawns" },
  { name: "Bendika Tah", kind: "kill", level: 5, effect: { k: "pawnsBoth" }, says: "removes every pawn from the board, both sides" },
  { name: "Newkai Dodan", kind: "kill", level: 3, effect: { k: "queenToKnight" }, says: "turns {their} queen into a knight" },
  { name: "Thayma", kind: "summon", level: 1, effect: { k: "summon", t: "Pawn" }, says: "summons a pawn" },
  { name: "Hipsy Titam", kind: "summon", level: 2, effect: { k: "summon", t: "Knight" }, says: "summons a knight" },
  { name: "Lazarus", kind: "summon", level: 2, effect: { k: "summon", t: "Bishop" }, says: "summons a bishop" },
  { name: "Cuoclot Sac Wonmuc Rook", kind: "summon", level: 3, effect: { k: "summon", t: "Rook" }, says: "summons a rook" },
  { name: "Anne Boleyn", kind: "summon", level: 4, effect: { k: "summon", t: "Queen" }, says: "summons a queen" },
  { name: "Suphuc Sinh", kind: "summon", level: 5, effect: { k: "revive" }, says: "brings back one piece of each type lost this game, up to five" },
  { name: "Hipsy Tan Chin", kind: "summon", level: 5, effect: { k: "summon", t: "Paladin", random: true }, says: "summons a Paladin on a random free square" },
  { name: "Be Ben", kind: "hex", level: 1, effect: { k: "disease", name: "Be Ben" }, says: "gives a disease to one of {their} pawns" },
  { name: "Rat Ben", kind: "hex", level: 2, effect: { k: "disease", name: "Rat Ben" }, says: "gives a disease to one of {their} knights or bishops" },
  { name: "Be Neyum Ben", kind: "hex", level: 3, effect: { k: "disease", name: "Be Neyum Ben" }, says: "gives a disease to one of {their} rooks" },
  { name: "Rat Neyum Ben", kind: "hex", level: 4, effect: { k: "disease", name: "Rat Neyum Ben" }, says: "gives a disease to {their} queen" },
  { name: "Be Hoaitoo", kind: "hex", level: 5, effect: { k: "disease", name: "Be Hoaitoo" }, says: "gives a spreading gangrene to one of {their} pieces" },
  { name: "Zotu Benfy", kind: "elemental", level: 1, effect: { k: "wind", name: "Zotu Benfy" }, says: "blows a gust from the right across the middle ranks" },
  { name: "Zoto Benchai", kind: "elemental", level: 1, effect: { k: "wind", name: "Zoto Benchai" }, says: "blows a gust from the left across the middle ranks" },
  { name: "Zomantu Benfy", kind: "elemental", level: 2, effect: { k: "wind", name: "Zomantu Benfy" }, says: "blows a gale from the right across four ranks" },
  { name: "Zomantu Benchai", kind: "elemental", level: 2, effect: { k: "wind", name: "Zomantu Benchai" }, says: "blows a gale from the left across four ranks" },
  { name: "Conbaotu Benfy", kind: "elemental", level: 3, effect: { k: "wind", name: "Conbaotu Benfy" }, says: "blows a hurricane from the right across six ranks" },
  { name: "Conbaotu Benchai", kind: "elemental", level: 3, effect: { k: "wind", name: "Conbaotu Benchai" }, says: "blows a hurricane from the left across six ranks" },
  { name: "Luc Swhy", kind: "elemental", level: 4, effect: { k: "wind", name: "Luc Swhy" }, says: "sends a tornado over the board, shifting every piece" },
  { name: "Vet Dolin Sao Moc", kind: "elemental", level: 5, effect: { k: "wind", name: "Vet Dolin Sao Moc" }, says: "unleashes Jupiter's great red spot, flinging every piece across the board" },
  { name: "Noisa", kind: "hex", level: 3, effect: { k: "fear", turns: 1 }, says: "frightens {their} pieces so they cannot move forward for 1 turn" },
  { name: "Runray", kind: "hex", level: 4, effect: { k: "fear", turns: 2 }, says: "makes {their} pieces tremble so they cannot move forward for 2 turns" },
  { name: "Tin Twung", kind: "hex", level: 5, effect: { k: "fear", turns: 3 }, says: "traumatises {their} pieces so they cannot move forward for 3 turns" },
];

/** The Crab-man's own two spells (not in the player's pool). */
export const PINCER: SpellDef = {
  name: "Pincer",
  kind: "hex",
  level: 3,
  effect: { k: "freeze", n: 2, turns: 3 },
  says: "clamps two of {their} best pieces so they cannot move for 3 turns",
};
export const TIDAL_WAVE: SpellDef = {
  name: "Tidal wave",
  kind: "elemental",
  level: 4,
  effect: { k: "wind", name: "Tidal wave" },
  says: "washes a great wave across the board, sweeping pieces sideways",
};

/** The closest-to-centre order the backend uses to place summoned pieces. */
const SUMMON_ORDER = [
  27, 28, 35, 36, 19, 20, 26, 29, 34, 37, 43, 44, 18, 21, 42, 45, 11, 12, 25,
  30, 33, 38, 51, 52, 10, 13, 17, 22, 41, 46, 50, 53, 3, 4, 9, 14, 24, 31, 32,
  39, 49, 54, 59, 60, 2, 5, 16, 23, 40, 47, 58, 61, 1, 6, 8, 15, 48, 55, 57,
  62, 0, 7, 56, 63,
];

/** A random free square on the caster's own half for a summoned piece, or -1. */
function randomSummonSquare(board: Board, team: Color, t: PT, rnd: () => number): number {
  const foe = other(team);
  const first = team === "White" ? 0 : 32;
  const options: number[] = [];
  for (let sq = first; sq < first + 32; sq++) {
    if (board[sq]) continue;
    const next = board.slice();
    next[sq] = { t, c: team, summoned: true };
    if (!inCheck(next, foe)) options.push(sq);
  }
  if (options.length === 0) return -1;
  return options[Math.floor(rnd() * options.length) % options.length];
}

function count(board: Board, c: Color, t: PT): number {
  let n = 0;
  for (const p of board) if (p && p.c === c && p.t === t) n++;
  return n;
}

const START_COUNT: [PT, number][] = [
  ["Queen", 1],
  ["Rook", 2],
  ["Bishop", 2],
  ["Knight", 2],
  ["Pawn", 8],
];

/** The piece types a side is missing compared with the start of the game (never the king), queen first. */
function lostTypes(board: Board, team: Color): PT[] {
  return START_COUNT.filter(([t, n]) => count(board, team, t) < n).map(([t]) => t);
}

/** Where a summoned piece would stand, or -1 when no square will do. */
function summonSquare(board: Board, team: Color, t: PT): number {
  const foe = other(team);
  for (const sq of SUMMON_ORDER) {
    if (board[sq]) continue;
    const rank = sq >> 3;
    if (t === "Pawn" && (rank === 0 || rank === 7)) continue;
    const next = board.slice();
    next[sq] = { t, c: team, summoned: true };
    if (!inCheck(next, foe)) return sq;
  }
  return -1;
}

export function hasEffect(
  board: Board,
  team: Color,
  s: SpellDef,
  diseased: Diseased[] = [],
): boolean {
  const foe = other(team);
  const e = s.effect;
  switch (e.k) {
    case "pawns":
    case "pawnsAll":
      return count(board, foe, "Pawn") > 0;
    case "piece":
      return count(board, foe, e.t) > 0;
    case "pawnsBoth":
      return count(board, foe, "Pawn") + count(board, team, "Pawn") > 0;
    case "revive":
      return lostTypes(board, team).some((t) => summonSquare(board, team, t) >= 0);
    case "rooksAll":
      return count(board, foe, "Rook") > 0;
    case "queenToKnight":
      return count(board, foe, "Queen") > 0;
    case "summon":
      return (e.random ? randomSummonSquare(board, team, e.t, () => 0) : summonSquare(board, team, e.t)) >= 0;
    case "disease":
      return hexTargets(board, diseased, team, e.name).length > 0;
    case "fear":
      return true;
    case "wind":
      return true;
    case "freeze": {
      let n = 0;
      for (const p of board) if (p && p.c === foe && p.t !== "King" && p.t !== "Pawn") n++;
      return n >= 2;
    }
  }
}

export interface BotMemory {
  /** Turns he has already played. */
  turns: number;
  summonsCast: number;
  killsCast: number;
  /** Crab-man: Pincers and Tidal waves cast so far. */
  pinches?: number;
  waves?: number;
  /** Crab-man: the turn of his last Pincer (they are spaced out). */
  lastPinch?: number;
}

export function newMemory(): BotMemory {
  return { turns: 0, summonsCast: 0, killsCast: 0 };
}

/** Does his rhythm call for a spell on this turn? */
export function spellDue(
  mem: BotMemory,
  board: Board,
  team: Color,
  tier: TierDef = EASY,
): boolean {
  if (mem.turns < 2 || mem.turns % tier.every !== 0) return false;
  return materialOf(board, team) < materialOf(board, other(team)) + tier.cutoff;
}

/** Pick this turn's spell (the backend's pickForTier at the Easy tier). */
export function pickSpell(
  board: Board,
  team: Color,
  p: Persona,
  mem: BotMemory,
  rnd: () => number,
  tier: TierDef = EASY,
  diseased: Diseased[] = [],
): SpellDef | null {
  if (p.crab) return pickCrabSpell(board, team, mem, rnd);
  const hi = p.unchained ? 4 : tier.levelHi;
  const isSig = (name: string) =>
    name === p.summon ||
    p.kill === name ||
    (p.hex === true && isDiseaseSpell(name)) ||
    (p.fear === true && SPELLS.some((x) => x.name === name && x.effect.k === "fear"));
  const summons: SpellDef[] = [];
  const kills: SpellDef[] = [];
  for (const s of SPELLS) {
    const sig = isSig(s.name);
    // Only the traffic officer (and the player) casts the fear spells.
    if (s.effect.k === "fear" && p.fear !== true) continue;
    // Two spells stay locked for the Easy bosses: Peon's Bendika and
    // Juggernaut's Mayban Dadoy Tron.
    const locked =
      (p.name === "Peon Jalca" && s.name === "Bendika") ||
      (p.name === "Juggernaut Jalca" && s.name === "Mayban Dadoy Tron");
    // Only the Rat King casts the disease spells; every boss may whip up a wind.
    const hexOk = s.kind !== "hex" || p.hex === true || s.effect.k === "wind" || s.effect.k === "fear";
    if (hexOk && (s.level <= hi || sig) && !locked && hasEffect(board, team, s, diseased)) {
      if (s.kind === "summon") {
        if (mem.summonsCast < tier.maxSummon) summons.push(s);
      } else if (mem.killsCast < tier.maxNecro) kills.push(s);
    }
  }
  const killFirst = rnd() < 0.5;
  const list = killFirst
    ? kills.length > 0
      ? kills
      : summons
    : summons.length > 0
      ? summons
      : kills;
  if (list.length === 0) return null;
  const sigs = list.filter((s) => isSig(s.name));
  const pool = sigs.length > 0 && rnd() < 0.5 ? sigs : list;
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

/** The Crab-man: a Pincer when two good pieces are in reach; late in the game, sometimes a Tidal wave. */
function pickCrabSpell(board: Board, team: Color, mem: BotMemory, rnd: () => number): SpellDef | null {
  const pinches = mem.pinches ?? 0;
  const waves = mem.waves ?? 0;
  // The wave only comes when it would really wash some pieces along.
  const washes = castWind("Tidal wave", board, team, () => 0.5).moved.length >= 3;
  if (mem.turns >= 14 && waves < 2 && washes && rnd() < 0.6) {
    mem.waves = waves + 1;
    return TIDAL_WAVE;
  }
  // A Pincer holds for 3 of your turns, so he waits a while before the next one.
  if (pinches < 5 && mem.turns - (mem.lastPinch ?? -99) >= 7 && hasEffect(board, team, PINCER)) {
    mem.pinches = pinches + 1;
    mem.lastPinch = mem.turns;
    return PINCER;
  }
  return null;
}

export function spellByName(name: string): SpellDef | undefined {
  return SPELLS.find((s) => s.name === name);
}

/** The power of one Easy Jalca spell: 2 to 6, as in the backend. */
export function spellPower(rnd: () => number): number {
  return 2 + Math.floor(rnd() * 5);
}

/** A spell meets a Subao Ve shield: it fires when its power is greater than
 *  the shield or at least double it; otherwise it only wears the shield down. */
export function meetShield(
  shield: number,
  power: number,
): { fires: boolean; shield: number } {
  const fires = power > shield || power >= 2 * shield;
  const left = fires ? 0 : power >= shield ? 0 : shield - power;
  return { fires, shield: left };
}

export interface CastResult {
  /** True when the spell left the other king in check: the caster wins. */
  checkWin: boolean;
  game: Game;
  /** The diseased pieces after the cast (Hex spells only). */
  diseased?: Diseased[];
  /** Moves the other side must make without moving forward (fear spells only). */
  fear?: number;
  /** Wind and wave spells: each piece that was moved, as [from, to]. */
  moves?: [number, number][];
  /** Pieces clamped by a Pincer: squares and the turns they stay still. */
  frozen?: { sq: number; turns: number }[];
  /** One line for the message box. */
  text: string;
  /** Squares that changed, for a short flash on the board. */
  touched: number[];
}

/** Cast the spell for `team`. The turn does not change. */
export function castSpell(
  g: Game,
  team: Color,
  s: SpellDef,
  who: string,
  rnd: () => number,
  their = "your",
  diseased: Diseased[] = [],
): CastResult {
  const board = g.board.slice();
  const foe = other(team);
  const touched: number[] = [];
  const e = s.effect;
  const pick = (squares: number[], n: number) => {
    const pool = squares.slice();
    const out: number[] = [];
    while (out.length < n && pool.length > 0) {
      out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    }
    return out;
  };
  const squaresOf = (t: PT) => {
    const out: number[] = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p && p.c === foe && p.t === t) out.push(i);
    }
    return out;
  };
  if (e.k === "pawns" || e.k === "pawnsAll") {
    const all = squaresOf("Pawn");
    for (const sq of e.k === "pawnsAll" ? all : pick(all, e.n)) {
      board[sq] = null;
      touched.push(sq);
    }
  } else if (e.k === "pawnsBoth") {
    for (let sq = 0; sq < 64; sq++) {
      if (board[sq]?.t === "Pawn") {
        board[sq] = null;
        touched.push(sq);
      }
    }
  } else if (e.k === "revive") {
    // One piece of each type the caster has lost this game (queen first), each on the closest safe square to the centre.
    for (const t of lostTypes(board, team)) {
      const sq = summonSquare(board, team, t);
      if (sq >= 0) {
        board[sq] = { t, c: team, summoned: true };
        touched.push(sq);
      }
    }
  } else if (e.k === "piece") {
    for (const sq of pick(squaresOf(e.t), 1)) {
      board[sq] = null;
      touched.push(sq);
    }
  } else if (e.k === "rooksAll") {
    for (const sq of squaresOf("Rook")) {
      board[sq] = null;
      touched.push(sq);
    }
  } else if (e.k === "queenToKnight") {
    const myKing = kingSquare(board, team);
    for (const sq of squaresOf("Queen")) {
      board[sq] = { t: "Knight", c: foe, summoned: board[sq]?.summoned };
      // A knight that would check his king is destroyed instead.
      if (myKing >= 0 && knightHits(sq, myKing)) board[sq] = null;
      touched.push(sq);
    }
  } else if (e.k === "freeze") {
    // The two most valuable pieces that can still move (never the king).
    const cands: number[] = [];
    const theirs: Game = { ...g, board, turn: foe, ep: null };
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      // Only pieces that could move now: clamping a boxed-in piece does nothing.
      if (p && p.c === foe && p.t !== "King" && p.t !== "Pawn" && legalMoves(theirs).some((m) => m.from === i)) cands.push(i);
    }
    cands.sort((a, b) => PIECE_VALUE[board[b]!.t] - PIECE_VALUE[board[a]!.t] || rnd() - 0.5);
    const hit = cands.slice(0, e.n);
    const verbP = who === "You" ? "cast" : "casts";
    return {
      game: { ...g, ep: null },
      frozen: hit.map((sq) => ({ sq, turns: e.turns })),
      text: `${who} ${verbP} ${s.name}: it ${s.says.replace("{their}", their)}.`,
      touched: hit,
      checkWin: false,
    };
  } else if (e.k === "fear") {
    const verbF = who === "You" ? "cast" : "casts";
    return {
      game: { ...g, ep: null },
      fear: e.turns,
      text: `${who} ${verbF} ${s.name}: it ${s.says.replace("{their}", their)}.`,
      touched: [],
      checkWin: false,
    };
  } else if (e.k === "wind") {
    const r = castWind(e.name, board, team, rnd);
    const verbW = who === "You" ? "cast" : "casts";
    return {
      game: { ...g, board: r.board, ep: null },
      diseased: remapDiseased(diseased, r.moves),
      moves: r.moves,
      text: `${who} ${verbW} ${s.name}: it ${s.says}.`,
      touched: r.moved,
      checkWin: false,
    };
  } else if (e.k === "disease") {
    const r = infect(board, diseased, team, e.name, rnd);
    const verbH = who === "You" ? "cast" : "casts";
    if (r.square !== null) touched.push(r.square);
    return {
      game: { ...g, ep: null },
      diseased: r.items,
      text: `${who} ${verbH} ${s.name}: it ${s.says.replace("{their}", their)}.`,
      touched,
      checkWin: false,
    };
  } else {
    const sq = e.random ? randomSummonSquare(board, team, e.t, rnd) : summonSquare(board, team, e.t);
    if (sq >= 0) {
      board[sq] = { t: e.t, c: team, summoned: true };
      touched.push(sq);
    }
  }
  const verb = who === "You" ? "cast" : "casts";
  return {
    game: { ...g, board, ep: null },
    text: `${who} ${verb} ${s.name}: it ${s.says.replace("{their}", their)}.`,
    touched,
    checkWin: inCheck(board, foe),
  };
}

function knightHits(a: number, b: number): boolean {
  const dr = Math.abs((a >> 3) - (b >> 3));
  const df = Math.abs((a & 7) - (b & 7));
  return (dr === 1 && df === 2) || (dr === 2 && df === 1);
}

function givesMate(g: Game, m: Move): boolean {
  const next = applyMove(g, m);
  return inCheck(next.board, next.turn) && legalMoves(next).length === 0;
}

function allowsMateInOne(g: Game, m: Move): boolean {
  const next = applyMove(g, m);
  for (const reply of legalMoves(next)) {
    if (givesMate(next, reply)) return true;
  }
  return false;
}

/** His move: mate when he can, never allow a mate in one, capture when he can. */
export function chooseMove(g: Game, rnd: () => number, noForward = false): Move | null {
  let legal = legalMoves(g);
  if (legal.length === 0) return null;
  // Fear: no piece may move toward the player's side (unless nothing else is left).
  if (noForward) {
    const calm = legal.filter((m) => (g.turn === "White" ? (m.to >> 3) <= (m.from >> 3) : (m.to >> 3) >= (m.from >> 3)));
    if (calm.length > 0) legal = calm;
  }
  const choose = (arr: Move[]) => arr[Math.floor(rnd() * arr.length) % arr.length];
  const mates = legal.filter((m) => givesMate(g, m));
  if (mates.length > 0) return choose(mates);
  let pool = legal;
  const safe = legal.filter((m) => !allowsMateInOne(g, m));
  if (safe.length > 0 && safe.length < legal.length) pool = safe;
  const caps = pool.filter((m) => g.board[m.to] !== null);
  return choose(caps.length > 0 ? caps : pool);
}
