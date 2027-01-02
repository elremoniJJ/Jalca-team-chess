/**
 * Quest mode engine: pure game state and rules, no DOM and no React.
 * The route calls newLevel() once, then tickState() every 140 ms and the
 * input helpers on clicks and key presses.
 */
import { LEVELS, type LevelId, MAPS } from "./level-data";

export interface Pos {
  r: number;
  c: number;
}

export type DangerType =
  | "soldier"
  | "jaguar"
  | "monkey"
  | "croc"
  | "pirate"
  | "bigfoot"
  | "falcon"
  | "goat"
  | "guard"
  | "zombie"
  | "mummy"
  | "werewolf";

export type DangerKind = "kill" | "steal";

export interface Danger {
  type: DangerType;
  kind: DangerKind;
  r: number;
  c: number;
  /** Home post: the danger wanders at most 2 tiles from here. */
  hr: number;
  hc: number;
  /** Ticks since the last step. */
  t: number;
  /** True while the strike countdown runs ("!" above the danger). */
  warned: boolean;
  /** Ticks left before a thief may steal again. */
  cd: number;
  /** Facing: 1 = left, 0 = right. */
  fl: number;
  /** Ticks the player has stayed in contact. */
  fuse: number;
}

/** A spell the player holds, earned from one sprite. */
export interface HeldSpell {
  /** Sprite number 1 to 6 who gave it. */
  sprite: number;
  /** 0 Basic, 1 Skilled, 2 Advanced, 3 Mastery, 4 OP. */
  tier: number;
  /** The level that villager lives on. Spells are kept from level to level; a spell without one belongs to the current level. */
  lv?: number;
}

export type QuestEvent =
  | { kind: "stolen"; by: DangerType; lost: number }
  /** The level-1 guard's first meeting with the player: the frisk scene plays, then he takes the spells. */
  | { kind: "frisk"; by: DangerType }
  | { kind: "hurt"; by: DangerType }
  | { kind: "died"; by: DangerType };

export interface QuestState {
  lv: LevelId;
  map: string[];
  pl: Pos;
  /** The player's exact place on the map, in pixels (centre of the body). Kept in step with `pl`, the tile under it. */
  fx?: number;
  fy?: number;
  path: Pos[];
  dangers: Danger[];
  spells: number;
  /** The spells in hand; `spells` is always their count. */
  held: HeldSpell[];
  /** 256 flags: which tiles the player has seen at least once. */
  mem: boolean[];
  /** True when an unseen killer is within 3 tiles (red edge flash). */
  cue: boolean;
  tick: number;
  /** While true (a sprite conversation is open) nothing moves or strikes. */
  frozen: boolean;
  /** Selected villager number 1 to 6, or 0. */
  sel: number;
  /** Health in halves: 2 is full, 1 is half. A killer's hit takes one half. */
  hp: number;
  /** When true, the first thief to touch the player (the level-1 guard) frisks him first. Set by the screen, off by default. */
  frisk?: boolean;
  /** The tile character the chef is standing on, or "" when no chef is out. */
  chefUnder: string;
  /** Level 3: the player is in the river, swimming slowly, and crocodiles come for them. */
  swim?: boolean;
  crocs?: Croc[];
  /** Seconds spent in the water this swim. */
  swimT?: number;
  /** Seconds until the next crocodile may appear. */
  crocNext?: number;
  /** Seconds since the player last stood in the water. */
  dry?: number;
  crocSeq?: number;
}

/** A river crocodile hunting the swimming player, at an exact place in pixels. */
export interface Croc {
  id: number;
  x: number;
  y: number;
  face: 1 | -1;
  /** The water tiles still to swim through to reach the player, refreshed every so often. */
  path?: Pos[];
  re?: number;
}

/** Full health, in halves of a life. */
export const FULL_HP = 2;
/** The map tile of the chef who appears when the player is hurt. */
export const CHEF_TILE = "8";

/** Ticks of contact before a danger strikes: 7 x 140 ms is about 1 second. */
export const FUSE_TICKS = 7;
/** Ticks a thief ignores the player after stealing: about 12 seconds. */
export const THIEF_COOLDOWN = 85;
/** Tiles a plain move opens the path to. */
export const WALKABLE = ".pf=Ss@G";

export const DANGER_SETS: Record<LevelId, [DangerType, number, DangerKind][]> = {
  1: [["soldier", 2, "steal"]],
  2: [
    ["jaguar", 1, "kill"],
    ["monkey", 1, "steal"],
  ],
  3: [
    ["pirate", 2, "steal"],
  ],
  4: [
    ["bigfoot", 1, "kill"],
    ["falcon", 1, "steal"],
    ["goat", 1, "steal"],
  ],
  5: [["guard", 4, "steal"]],
  6: [
    ["zombie", 1, "kill"],
    ["mummy", 1, "kill"],
    ["werewolf", 1, "kill"],
  ],
};

export const DANGER_NAMES: Record<DangerType, string> = {
  soldier: "Jalca soldier",
  jaguar: "jaguar",
  monkey: "monkey",
  croc: "crocodile",
  pirate: "pirate",
  bigfoot: "bigfoot",
  falcon: "falcon",
  goat: "mountain goat",
  guard: "Lady Jalca's guard",
  zombie: "zombie",
  mummy: "mummy",
  werewolf: "werewolf",
};

/** Tiles each kind of danger may stand on. */
const ALLOW: Record<DangerType, string> = {
  soldier: ".p",
  jaguar: ".pf",
  monkey: ".pf",
  croc: "~",
  pirate: ".p=",
  bigfoot: ".pf",
  falcon: ".p^f",
  goat: ".p",
  guard: ".p",
  zombie: ".",
  mummy: ".",
  werewolf: ".",
};

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** 1 to 6 are the villagers, 7 the spell teacher (level 1), 8 the chef, 9 the cyclops (level 4). */
export function isSprite(ch: string): boolean {
  return (ch >= "1" && ch <= "9") || ch === LEPRECHAUN_TILE;
}

/** The map tile of the leprechaun (sprite number 10): he is on every level of Stage 1. */
export const LEPRECHAUN_TILE = "L";
export const LEPRECHAUN_SPRITE = 10;

/** The sprite number of a map tile. */
export const spriteNumber = (ch: string): number => (ch === LEPRECHAUN_TILE ? LEPRECHAUN_SPRITE : Number(ch));
const tileOf = (i: number): string => (i === LEPRECHAUN_SPRITE ? LEPRECHAUN_TILE : String(i));

/** The map tile of the spell teacher. */
export const TEACHER_TILE = "7";

/**
 * Put the spell teacher on a free, open tile of level 1: a few steps from the
 * entrance, away from the dangers and the villagers, and never in a spot that
 * would block the way to the gate or to anyone.
 */
function placeTeacher(
  map: string[],
  dangers: Danger[],
  rnd: () => number,
): string[] {
  const ent = findTile(map, "@") as Pos;
  const out: Pos[] = [];
  for (let r = 1; r < 15; r++) {
    for (let c = 1; c < 15; c++) {
      if (map[r][c] !== "." && map[r][c] !== "p") continue;
      const d = Math.abs(ent.r - r) + Math.abs(ent.c - c);
      if (d < 4 || d > 9) continue;
      if (dangers.some((x) => Math.abs(x.r - r) + Math.abs(x.c - c) < 5)) continue;
      let open = 0;
      let near = false;
      for (const [a, b] of DIRS) {
        const q = tileAt(map, r + a, c + b);
        if (WALKABLE.includes(q)) open++;
        if (isSprite(q)) near = true;
      }
      for (let i = 1; i <= 6; i++) {
        const p = findTile(map, String(i));
        if (p && Math.abs(p.r - r) + Math.abs(p.c - c) < 3) near = true;
      }
      if (open >= 3 && !near) out.push({ r, c });
    }
  }
  // Take the first candidate that leaves every villager and the gate reachable.
  const order = out
    .map((p) => ({ p, k: rnd() }))
    .sort((x, y) => x.k - y.k)
    .map((x) => x.p);
  for (const p of order) {
    const rows = map.map((row, r) =>
      r === p.r ? row.slice(0, p.c) + TEACHER_TILE + row.slice(p.c + 1) : row,
    );
    if (openWorld(rows)) return rows;
  }
  return map;
}

/** The map tile of the cyclops who hands out test spells (level 4). */
export const CYCLOPS_TILE = "9";

/**
 * Put the cyclops on a random path tile of level 4. He is never next to a
 * villager, never close to the entrance or the dangers, and the placement is
 * only taken when the gate, every villager and the cyclops himself can still
 * be reached from the entrance.
 */
function placeCyclops(
  map: string[],
  dangers: Danger[],
  rnd: () => number,
): string[] {
  const ent = findTile(map, "@") as Pos;
  for (const kinds of ["p", ".p"]) {
    const out: Pos[] = [];
    for (let r = 1; r < 15; r++) {
      for (let c = 1; c < 15; c++) {
        if (!kinds.includes(map[r][c])) continue;
        if (Math.abs(ent.r - r) + Math.abs(ent.c - c) < 3) continue;
        if (dangers.some((x) => Math.abs(x.r - r) + Math.abs(x.c - c) < 3)) continue;
        let open = 0;
        let near = false;
        for (const [a, b] of DIRS) {
          const q = tileAt(map, r + a, c + b);
          if (WALKABLE.includes(q)) open++;
          if (isSprite(q)) near = true;
        }
        for (let i = 1; i <= 6; i++) {
          const p = findTile(map, String(i));
          if (p && Math.abs(p.r - r) + Math.abs(p.c - c) < 2) near = true;
        }
        if (open >= 2 && !near) out.push({ r, c });
      }
    }
    const order = out
      .map((p) => ({ p, k: rnd() }))
      .sort((x, y) => x.k - y.k)
      .map((x) => x.p);
    for (const p of order) {
      const rows = map.map((row, r) =>
        r === p.r ? row.slice(0, p.c) + CYCLOPS_TILE + row.slice(p.c + 1) : row,
      );
      if (openWorld(rows)) return rows;
    }
  }
  return map;
}

/**
 * The leprechaun (every level of Stage 1) has a tile of his own ("L", sprite 10). He stands on a random open tile right next to the trees, never close
 * to the entrance, the dangers or a villager, and only where the gate and every
 * villager can still be reached.
 */
function placeLeprechaun(
  map: string[],
  dangers: Danger[],
  rnd: () => number,
): string[] {
  const ent = findTile(map, "@") as Pos;
  for (const nearTrees of [true, false]) {
    const out: Pos[] = [];
    for (let r = 1; r < 15; r++) {
      for (let c = 1; c < 15; c++) {
        if (map[r][c] !== "." && map[r][c] !== "p") continue;
        if (Math.abs(ent.r - r) + Math.abs(ent.c - c) < 5) continue;
        if (dangers.some((x) => Math.abs(x.r - r) + Math.abs(x.c - c) < 3)) continue;
        let open = 0;
        let trees = false;
        let near = false;
        for (const [a, b] of DIRS) {
          const q = tileAt(map, r + a, c + b);
          if (WALKABLE.includes(q)) open++;
          if (isSprite(q)) near = true;
        }
        for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1], ...DIRS]) {
          const q = tileAt(map, r + a, c + b);
          if (q === "T" || q === "D") trees = true;
        }
        for (let i = 1; i <= 6; i++) {
          const p = findTile(map, String(i));
          if (p && Math.abs(p.r - r) + Math.abs(p.c - c) < 2) near = true;
        }
        if (open >= 2 && !near && (trees || !nearTrees)) out.push({ r, c });
      }
    }
    const order = out
      .map((p) => ({ p, k: rnd() }))
      .sort((x, y) => x.k - y.k)
      .map((x) => x.p);
    for (const p of order) {
      const rows = map.map((row, r) =>
        r === p.r ? row.slice(0, p.c) + LEPRECHAUN_TILE + row.slice(p.c + 1) : row,
      );
      if (openWorld(rows)) return rows;
    }
  }
  return map;
}

/** The leprechaun vanishes: his tile becomes open ground again (no longer used: he stays after a wrong answer). */
export function removeLeprechaun(st: QuestState): void {
  const t = findTile(st.map, LEPRECHAUN_TILE);
  if (!t) return;
  const under = MAPS[st.lv]?.[t.r]?.[t.c];
  const ch = under && under !== LEPRECHAUN_TILE ? under : ".";
  st.map = st.map.map((row, r) =>
    r === t.r ? row.slice(0, t.c) + ch + row.slice(t.c + 1) : row,
  );
}

/** True when the gate and a tile next to every villager can still be reached. */
function openWorld(map: string[]): boolean {
  const ent = findTile(map, "@") as Pos;
  const seen = new Set<number>([ent.r * 16 + ent.c]);
  const queue: Pos[] = [ent];
  while (queue.length) {
    const p = queue.shift() as Pos;
    for (const [a, b] of DIRS) {
      const r = p.r + a;
      const c = p.c + b;
      if (r < 0 || c < 0 || r > 15 || c > 15 || seen.has(r * 16 + c)) continue;
      if (!WALKABLE.includes(map[r][c])) continue;
      seen.add(r * 16 + c);
      queue.push({ r, c });
    }
  }
  const gate = findTile(map, "G");
  if (gate && !seen.has(gate.r * 16 + gate.c)) return false;
  for (let i = 1; i <= 9; i++) {
    const t = findTile(map, String(i));
    if (!t) continue;
    if (!DIRS.some(([a, b]) => seen.has((t.r + a) * 16 + (t.c + b)))) return false;
  }
  return true;
}

export function findTile(map: string[], ch: string): Pos | null {
  for (let r = 0; r < 16; r++) {
    const c = map[r].indexOf(ch);
    if (c >= 0) return { r, c };
  }
  return null;
}

function tileAt(map: string[], r: number, c: number): string {
  return r < 0 || c < 0 || r > 15 || c > 15 ? "x" : map[r][c];
}

/** Small seeded generator so danger posts are the same every attempt. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Tiles a danger could reach from its post inside its 2-tile leash. */
function reachable(
  map: string[],
  type: DangerType,
  hr: number,
  hc: number,
): number {
  const seen = new Set<number>([hr * 16 + hc]);
  const queue: [number, number][] = [[hr, hc]];
  while (queue.length) {
    const [r, c] = queue.shift() as [number, number];
    for (const [a, b] of DIRS) {
      const nr = r + a;
      const nc = c + b;
      if (nr < 0 || nc < 0 || nr > 15 || nc > 15) continue;
      if (seen.has(nr * 16 + nc)) continue;
      if (!ALLOW[type].includes(map[nr][nc])) continue;
      if (Math.abs(nr - hr) + Math.abs(nc - hc) > 2) continue;
      seen.add(nr * 16 + nc);
      queue.push([nr, nc]);
    }
  }
  return seen.size;
}

function placeDangers(lv: LevelId, map: string[]): Danger[] {
  const rnd = seeded(lv * 977 + 13);
  const ent = findTile(map, "@") as Pos;
  const gate = findTile(map, "G") as Pos;
  const sprites = [1, 2, 3, 4, 5, 6]
    .map((i) => findTile(map, String(i)))
    .filter((p): p is Pos => p !== null);
  const out: Danger[] = [];
  for (const [type, count, kind] of DANGER_SETS[lv]) {
    for (let k = 0; k < count; k++) {
      let cand: [number, number][] = [];
      for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
          if (!ALLOW[type].includes(map[r][c])) continue;
          const d = (a: Pos) => Math.abs(a.r - r) + Math.abs(a.c - c);
          if (d(ent) < 6 || d(gate) < 3) continue;
          if (sprites.some((p) => d(p) < 2)) continue;
          if (out.some((x) => Math.abs(x.r - r) + Math.abs(x.c - c) < 4))
            continue;
          if (type === "croc") {
            const shore = DIRS.some(([a, b]) => {
              const q = tileAt(map, r + a, c + b);
              return q === "=" || q === ".";
            });
            if (!shore) continue;
          }
          cand.push([r, c]);
        }
      }
      // Never start a danger in a pocket it cannot walk out of.
      const roomy = cand.filter(
        ([r, c]) => reachable(map, type, r, c) >= (type === "croc" ? 4 : 7),
      );
      const fair = cand.filter(([r, c]) => reachable(map, type, r, c) >= 3);
      cand = roomy.length ? roomy : fair;
      if (!cand.length) continue;
      const [r, c] = cand[Math.floor(rnd() * cand.length)];
      out.push({
        type,
        kind,
        r,
        c,
        hr: r,
        hc: c,
        t: Math.floor(rnd() * 6),
        warned: false,
        cd: 0,
        fl: 0,
        fuse: 0,
      });
    }
  }
  return out;
}

/** True when tile (r, c) is inside the player's current view. */
export function seeing(st: QuestState, r: number, c: number): boolean {
  const dr = Math.abs(r - st.pl.r);
  const dc = Math.abs(c - st.pl.c);
  return dr <= 2 && dc <= (dr === 2 ? 1 : 2);
}

function remember(st: QuestState): void {
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      if (seeing(st, r, c)) st.mem[r * 16 + c] = true;
    }
  }
}

export function newLevel(
  lv: LevelId,
  rnd: () => number = Math.random,
): QuestState {
  const map = MAPS[lv];
  const start = findTile(map, "@") as Pos;
  const dangers = placeDangers(lv, map);
  // Level 1 has the spell teacher, an extra person who gives no spell.
  // (Levels 1 and 2 keep the teacher and the leprechaun indoors, in houses of their own; see houses.ts.)
  void placeTeacher;
  // Level 4 has the cyclops, who lets the player pick spells for testing.
  // The cyclops and the leprechaun live in houses now (see houses.ts), not on the map.
  void placeCyclops;
  // Every level of Stage 1 has a leprechaun, who guards the secret question.
  void placeLeprechaun;
  const st: QuestState = {
    lv,
    map,
    pl: { r: start.r, c: start.c },
    path: [],
    dangers,
    spells: 0,
    held: [],
    mem: new Array<boolean>(256).fill(false),
    cue: false,
    tick: 0,
    frozen: false,
    sel: 0,
    hp: FULL_HP,
    chefUnder: "",
  };
  remember(st);
  return st;
}

/**
 * Put the chef on an open tile a few steps from the player, away from the
 * dangers and the villagers, where the way to everyone stays open.
 */
export function placeChef(st: QuestState, rnd: () => number = Math.random): boolean {
  if (findTile(st.map, CHEF_TILE)) return true;
  const dist = new Map<number, number>([[st.pl.r * 16 + st.pl.c, 0]]);
  const queue: Pos[] = [{ r: st.pl.r, c: st.pl.c }];
  while (queue.length) {
    const p = queue.shift() as Pos;
    const d = dist.get(p.r * 16 + p.c) as number;
    for (const [a, b] of DIRS) {
      const r = p.r + a;
      const c = p.c + b;
      if (r < 0 || c < 0 || r > 15 || c > 15 || dist.has(r * 16 + c)) continue;
      if (!WALKABLE.includes(st.map[r][c])) continue;
      dist.set(r * 16 + c, d + 1);
      queue.push({ r, c });
    }
  }
  for (const [minStep, maxStep, clear] of [[4, 9, 3], [3, 14, 2], [2, 40, 1]]) {
    const cands: Pos[] = [];
    for (const [k, d] of dist) {
      const r = Math.floor(k / 16);
      const c = k % 16;
      const ch = st.map[r][c];
      if (d < minStep || d > maxStep || (ch !== "." && ch !== "p")) continue;
      if (st.dangers.some((x) => Math.abs(x.r - r) + Math.abs(x.c - c) < clear)) continue;
      let near = false;
      for (let i = 1; i <= 9; i++) {
        const t = findTile(st.map, String(i));
        if (t && Math.abs(t.r - r) + Math.abs(t.c - c) < 2) near = true;
      }
      if (!near) cands.push({ r, c });
    }
    const order = cands
      .map((p) => ({ p, k: rnd() }))
      .sort((x, y) => x.k - y.k)
      .map((x) => x.p);
    for (const p of order) {
      const rows = st.map.map((row, r) =>
        r === p.r ? row.slice(0, p.c) + CHEF_TILE + row.slice(p.c + 1) : row,
      );
      if (!openWorld(rows)) continue;
      st.chefUnder = st.map[p.r][p.c];
      st.map = rows;
      return true;
    }
  }
  return false;
}

/** The chef feeds the player: full health again, and the chef goes away. */
export function healPlayer(st: QuestState): void {
  st.hp = FULL_HP;
  const t = findTile(st.map, CHEF_TILE);
  if (t) {
    const under = st.chefUnder || ".";
    st.map = st.map.map((row, r) =>
      r === t.r ? row.slice(0, t.c) + under + row.slice(t.c + 1) : row,
    );
  }
  st.chefUnder = "";
}

/** Shortest walk from a to b over walkable tiles; sprites block unless b. */
export function findPath(st: QuestState, a: Pos, b: Pos): Pos[] {
  const key = (r: number, c: number) => r * 16 + c;
  const prev = new Map<number, number>([[key(a.r, a.c), -1]]);
  const queue: Pos[] = [a];
  while (queue.length) {
    const p = queue.shift() as Pos;
    if (p.r === b.r && p.c === b.c) break;
    for (const [dr, dc] of DIRS) {
      const n = { r: p.r + dr, c: p.c + dc };
      if (n.r < 0 || n.c < 0 || n.r > 15 || n.c > 15) continue;
      if (prev.has(key(n.r, n.c))) continue;
      const ch = st.map[n.r][n.c];
      const isTarget = n.r === b.r && n.c === b.c;
      if (isSprite(ch) ? !isTarget : !WALKABLE.includes(ch)) continue;
      prev.set(key(n.r, n.c), key(p.r, p.c));
      queue.push(n);
    }
  }
  if (!prev.has(key(b.r, b.c))) return [];
  const out: Pos[] = [];
  let cur = key(b.r, b.c);
  while (cur !== -1) {
    out.unshift({ r: Math.floor(cur / 16), c: cur % 16 });
    cur = prev.get(cur) as number;
  }
  out.shift();
  return out;
}

/**
 * Click on a tile. Returns the sprite number when a sprite was clicked
 * (the player then walks next to it), otherwise 0.
 */
export function clickTile(st: QuestState, r: number, c: number): number {
  if (st.frozen || r < 0 || c < 0 || r > 15 || c > 15) return 0;
  const ch = st.map[r][c];
  const path = findPath(st, st.pl, { r, c });
  if (isSprite(ch)) {
    if (path.length) path.pop();
    st.path = path;
    return spriteNumber(ch);
  }
  st.path = path;
  return 0;
}

/** One keyboard step. Returns the sprite number when bumping into one. */
export function stepPlayer(st: QuestState, dr: number, dc: number): number {
  if (st.frozen) return 0;
  const n = { r: st.pl.r + dr, c: st.pl.c + dc };
  if (n.r < 0 || n.c < 0 || n.r > 15 || n.c > 15) return 0;
  const ch = st.map[n.r][n.c];
  if (isSprite(ch)) return spriteNumber(ch);
  if (WALKABLE.includes(ch)) {
    st.pl = n;
    st.path = [];
    remember(st);
  }
  return 0;
}

/** Pixels in a map tile. */
export const TILE = 16;
/** How close (centre to centre, in pixels) counts as "next to" someone: a tile away, or just across a corner. */
export const NEAR_PX = 20;
/** Half the size of the box at the player's feet that bumps into things. */
const HALF = 5;
/** Walking speed at full push of the pad, in pixels a second. */
export const WALK_PX = 70;

/** A tile the player was pushing into and could not enter; `dr`/`dc` is the way they were pushing. */
export interface Bump {
  r: number;
  c: number;
  dr: number;
  dc: number;
}

function solidTile(st: QuestState, r: number, c: number): boolean {
  if (r < 0 || c < 0 || r > 15 || c > 15) return true;
  const ch = st.map[r][c];
  // The boss gate is walked into (the screen asks to go through), never walked over.
  if (ch === "G") return true;
  // The river of level 3 can be swum, and the chasms of level 4 can be walked into (and fallen into).
  if (st.lv === 3 && ch === "~") return false;
  if (st.lv === 4 && ch === "^") return false;
  return !WALKABLE.includes(ch);
}

/** The solid tiles a box at (x, y) overlaps. */
function solidsAt(st: QuestState, x: number, y: number): Pos[] {
  const out: Pos[] = [];
  const c0 = Math.floor((x - HALF) / TILE);
  const c1 = Math.floor((x + HALF - 0.001) / TILE);
  const r0 = Math.floor((y - HALF) / TILE);
  const r1 = Math.floor((y + HALF - 0.001) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solidTile(st, r, c)) out.push({ r, c });
  return out;
}

/** Put the exact position on the tile the player is on (first use, or after the tile was changed from outside). */
export function snapPlayer(st: QuestState): void {
  st.fx = st.pl.c * TILE + TILE / 2;
  st.fy = st.pl.r * TILE + TILE / 2;
}

/**
 * Walk the player smoothly for `dt` seconds. (vx, vy) is the push on the pad (-1 to 1 each way; a lighter push is a
 * slower walk, diagonals work). Rocks, water and houses stop the player, who slides along them. Returns the tiles that
 * were pushed into and blocked, so the screen can tell a door or the boss gate from a wall.
 */
export function glide(st: QuestState, vx: number, vy: number, dt: number, speed = WALK_PX): Bump[] {
  if (st.frozen) return [];
  if (st.fx === undefined || st.fy === undefined || Math.floor(st.fx / TILE) !== st.pl.c || Math.floor(st.fy / TILE) !== st.pl.r) snapPlayer(st);
  const len = Math.hypot(vx, vy);
  if (len < 0.12) return [];
  const k = (Math.min(1, len) * speed * dt) / len;
  const dx = vx * k;
  const dy = vy * k;
  const bumps: Bump[] = [];
  let x = st.fx as number;
  let y = st.fy as number;
  if (dx) {
    const hit = solidsAt(st, x + dx, y);
    if (!hit.length) x += dx;
    else {
      const sgn = dx > 0 ? 1 : -1;
      const near = hit.reduce((m, t) => (sgn > 0 ? Math.min(m, t.c) : Math.max(m, t.c)), sgn > 0 ? 99 : -99);
      x = sgn > 0 ? near * TILE - HALF - 0.01 : (near + 1) * TILE + HALF + 0.01;
      for (const t of hit) bumps.push({ r: t.r, c: t.c, dr: 0, dc: sgn });
      // Slide round a corner: only a sliver of the box is against the wall.
      const rows = new Set(hit.map((t) => t.r));
      const top = Math.floor((y - HALF) / TILE);
      const bot = Math.floor((y + HALF - 0.001) / TILE);
      if (top !== bot && rows.size === 1) y += (rows.has(top) ? 1 : -1) * Math.min(Math.abs(dx), speed * dt) * 0.8;
    }
  }
  if (dy) {
    const hit = solidsAt(st, x, y + dy);
    if (!hit.length) y += dy;
    else {
      const sgn = dy > 0 ? 1 : -1;
      const near = hit.reduce((m, t) => (sgn > 0 ? Math.min(m, t.r) : Math.max(m, t.r)), sgn > 0 ? 99 : -99);
      y = sgn > 0 ? near * TILE - HALF - 0.01 : (near + 1) * TILE + HALF + 0.01;
      for (const t of hit) bumps.push({ r: t.r, c: t.c, dr: sgn, dc: 0 });
      const cols = new Set(hit.map((t) => t.c));
      const left = Math.floor((x - HALF) / TILE);
      const right = Math.floor((x + HALF - 0.001) / TILE);
      if (left !== right && cols.size === 1) x += (cols.has(left) ? 1 : -1) * Math.min(Math.abs(dy), speed * dt) * 0.8;
    }
  }
  st.fx = x;
  st.fy = y;
  const r = Math.floor(y / TILE);
  const c = Math.floor(x / TILE);
  if (r !== st.pl.r || c !== st.pl.c) {
    st.pl = { r, c };
    st.path = [];
    remember(st);
  }
  return bumps;
}

/** Is the player next to (or on) sprite number i? */
export function nextToSprite(st: QuestState, i: number): boolean {
  const p = findTile(st.map, tileOf(i));
  if (!p) return false;
  if (st.fx !== undefined && st.fy !== undefined) {
    return Math.hypot(p.c * TILE + TILE / 2 - st.fx, p.r * TILE + TILE / 2 - st.fy) <= NEAR_PX + 2;
  }
  return Math.abs(p.r - st.pl.r) + Math.abs(p.c - st.pl.c) <= 1;
}

/** Step the player along the walking path. Returns true if it moved. */
function walk(st: QuestState): void {
  const next = st.path.shift();
  if (next) {
    st.pl = next;
    snapPlayer(st);
    remember(st);
  }
}

/** Advance the world by one 140 ms tick and return what happened. */
export function tickState(
  st: QuestState,
  rnd: () => number = Math.random,
): QuestEvent[] {
  st.tick++;
  if (st.frozen) return [];
  walk(st);
  const events: QuestEvent[] = [];
  st.cue = false;
  for (const d of st.dangers) {
    const man = Math.abs(d.r - st.pl.r) + Math.abs(d.c - st.pl.c);
    if (d.kind === "kill" && man <= 3 && !seeing(st, d.r, d.c)) st.cue = true;
    if (d.cd > 0) d.cd--;
    const close =
      st.fx !== undefined && st.fy !== undefined
        ? Math.hypot(d.c * TILE + TILE / 2 - st.fx, d.r * TILE + TILE / 2 - st.fy) <= NEAR_PX
        : man <= 1;
    const live = close && !(d.cd > 0);
    if (live) {
      if (st.frisk && d.kind === "steal") {
        // The first meeting is a scene of its own; the screen takes the spells when it is over.
        st.frisk = false;
        st.frozen = true;
        st.path = [];
        d.cd = THIEF_COOLDOWN;
        d.fuse = 0;
        d.warned = false;
        events.push({ kind: "frisk", by: d.type });
        return events;
      }
      d.fuse++;
      d.warned = true;
      if (d.fuse >= FUSE_TICKS) {
        d.fuse = 0;
        d.warned = false;
        if (d.kind === "kill") {
          // A killer's hit takes half a life; a second hit is the end.
          if (st.hp <= 1) {
            events.push({ kind: "died", by: d.type });
            return events;
          }
          st.hp = 1;
          d.cd = THIEF_COOLDOWN;
          placeChef(st, rnd);
          events.push({ kind: "hurt", by: d.type });
          continue;
        }
        // Soldiers and guards take every spell in the binder; the other thieves take 2 to 4 of them, picked at random.
        const all = d.type === "soldier" || d.type === "guard";
        const n = all ? st.held.length : Math.min(st.held.length, 2 + Math.floor(rnd() * 3));
        const pool = st.held.slice();
        while (pool.length > st.held.length - n) pool.splice(Math.floor(rnd() * pool.length), 1);
        events.push({ kind: "stolen", by: d.type, lost: n });
        setHeld(st, pool);
        d.cd = THIEF_COOLDOWN;
      }
      continue;
    }
    d.fuse = 0;
    d.warned = false;
    d.t++;
    if (d.t < 6) continue;
    d.t = 0;
    if (rnd() >= 0.75) continue;
    const [a, b] = DIRS[Math.floor(rnd() * 4)];
    const nr = d.r + a;
    const nc = d.c + b;
    if (nr < 0 || nc < 0 || nr > 15 || nc > 15) continue;
    if (!ALLOW[d.type].includes(st.map[nr][nc])) continue;
    if (Math.abs(nr - d.hr) + Math.abs(nc - d.hc) > 2) continue;
    if (st.dangers.some((x) => x !== d && x.r === nr && x.c === nc)) continue;
    d.r = nr;
    d.c = nc;
    if (b) d.fl = b < 0 ? 1 : 0;
  }
  return events;
}

export function levelTitle(lv: LevelId): string {
  const info = LEVELS[lv];
  return `Level ${lv}: ${info.boss}, ${info.area.toLowerCase()}`;
}

/** Replace the spells in hand and keep the count in step. */
export function setHeld(st: QuestState, held: HeldSpell[]): void {
  st.held = held;
  st.spells = held.length;
}

/** Swimming speed in pixels a second at full push: well under the walking speed. */
export const SWIM_PX = 36;
/** A crocodile's speed in the water: faster than the player can swim. */
export const CROC_PX = 58;
/** A crocodile this close (pixels, centre to centre) has the player, and the fight starts. */
export const CROC_BITE_PX = 13;
/** Seconds in the water before the third crocodile comes. */
export const THIRD_CROC_AFTER = 9;

const isWaterCh = (ch: string | undefined): boolean => ch === "~" || ch === "=";

/** Is the player's body in the river of level 3 (not on a bridge)? */
export function inWater(st: QuestState): boolean {
  if (st.lv !== 3 || st.fx === undefined || st.fy === undefined) return false;
  return st.map[Math.floor(st.fy / TILE)]?.[Math.floor(st.fx / TILE)] === "~";
}

function crocBoxOk(st: QuestState, x: number, y: number): boolean {
  for (const [dx, dy] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) {
    if (!isWaterCh(st.map[Math.floor((y + dy) / TILE)]?.[Math.floor((x + dx) / TILE)])) return false;
  }
  return true;
}

/** Water tiles joined to the player's by water, so a new crocodile can really swim to them. */
function connectedWater(st: QuestState): Pos[] {
  const out: Pos[] = [];
  const seen = new Set<number>();
  const q: Pos[] = [{ r: Math.floor((st.fy as number) / TILE), c: Math.floor((st.fx as number) / TILE) }];
  seen.add(q[0].r * 16 + q[0].c);
  while (q.length) {
    const t = q.pop() as Pos;
    out.push(t);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = t.r + a;
      const c = t.c + b;
      if (r < 0 || c < 0 || r > 15 || c > 15 || seen.has(r * 16 + c) || !isWaterCh(st.map[r][c])) continue;
      seen.add(r * 16 + c);
      q.push({ r, c });
    }
  }
  return out;
}

/** The water tiles (including bridges) from `from` to `to`, by the shortest way, or just [to] when there is none. */
function waterPath(st: QuestState, from: Pos, to: Pos): Pos[] {
  const prev = new Map<number, number>();
  const start = from.r * 16 + from.c;
  const goal = to.r * 16 + to.c;
  prev.set(start, -1);
  const q = [start];
  for (let i = 0; i < q.length && !prev.has(goal); i++) {
    const cur = q[i];
    const r = (cur / 16) | 0;
    const c = cur % 16;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + a;
      const nc = c + b;
      const n = nr * 16 + nc;
      if (nr < 0 || nc < 0 || nr > 15 || nc > 15 || prev.has(n) || !isWaterCh(st.map[nr][nc])) continue;
      prev.set(n, cur);
      q.push(n);
    }
  }
  if (!prev.has(goal)) return [to];
  const out: Pos[] = [];
  for (let n = goal; n !== -1; n = prev.get(n) as number) out.push({ r: (n / 16) | 0, c: n % 16 });
  return out.reverse();
}

/**
 * Advance the swim by `dt` seconds (level 3 only). Two crocodiles come for a swimmer, a third after a while; each is
 * faster than the swimmer. Returns the id of a crocodile that has reached the player (a fight), or 0. Leaving the
 * water for a moment makes them all sink away.
 */
export function swimTick(st: QuestState, dt: number, rnd: () => number = Math.random): number {
  if (st.lv !== 3 || st.fx === undefined || st.fy === undefined) return 0;
  const crocs = st.crocs ?? (st.crocs = []);
  if (!inWater(st)) {
    st.swim = false;
    st.dry = (st.dry ?? 0) + dt;
    if (st.dry > 0.8 && (crocs.length || st.swimT)) {
      st.crocs = [];
      st.swimT = 0;
      st.crocNext = undefined;
    }
    return 0;
  }
  st.swim = true;
  st.dry = 0;
  st.swimT = (st.swimT ?? 0) + dt;
  const want = st.swimT >= THIRD_CROC_AFTER ? 3 : 2;
  st.crocNext = (st.crocNext ?? 1.4) - dt;
  if (crocs.length < want && st.crocNext <= 0) {
    const px = st.fx;
    const py = st.fy;
    const pool = connectedWater(st).filter((t) => {
      const d = Math.hypot(t.c * TILE + 8 - px, t.r * TILE + 8 - py);
      return d >= 64 && d <= 170;
    });
    if (pool.length) {
      const t = pool[Math.floor(rnd() * pool.length)];
      st.crocSeq = (st.crocSeq ?? 0) + 1;
      crocs.push({ id: st.crocSeq, x: t.c * TILE + 8, y: t.r * TILE + 8, face: t.c * TILE + 8 < px ? 1 : -1 });
      st.crocNext = 3.2;
    } else st.crocNext = 0.5;
  }
  let bite = 0;
  const pr = Math.floor(st.fy / TILE);
  const pc = Math.floor(st.fx / TILE);
  for (const k of crocs) {
    const d = Math.hypot(st.fx - k.x, st.fy - k.y);
    if (d <= CROC_BITE_PX) {
      bite = bite || k.id;
      continue;
    }
    k.re = (k.re ?? 0) - dt;
    if (!k.path || k.re <= 0) {
      k.path = waterPath(st, { r: Math.floor(k.y / TILE), c: Math.floor(k.x / TILE) }, { r: pr, c: pc });
      k.re = 0.3;
    }
    // Swim to the middle of the next water tile, or straight at the player once in the same or the next tile.
    while (k.path.length > 1 && Math.hypot(k.path[0].c * TILE + 8 - k.x, k.path[0].r * TILE + 8 - k.y) < 2) k.path.shift();
    const near = k.path.length <= 1;
    const tx = near ? st.fx : k.path[0].c * TILE + 8;
    const ty = near ? st.fy : k.path[0].r * TILE + 8;
    const vx = tx - k.x;
    const vy = ty - k.y;
    const dd = Math.hypot(vx, vy) || 1;
    const step = Math.min(dd, CROC_PX * dt);
    const nx = k.x + (vx / dd) * step;
    const ny = k.y + (vy / dd) * step;
    if (!near || crocBoxOk(st, nx, ny)) {
      k.x = nx;
      k.y = ny;
    }
    if (Math.abs(vx) > 1) k.face = vx > 0 ? 1 : -1;
    if (Math.hypot(st.fx - k.x, st.fy - k.y) <= CROC_BITE_PX) bite = bite || k.id;
  }
  return bite;
}

/** A crocodile lost the fight and sinks away; the next one comes after a pause. */
export function sinkCroc(st: QuestState, id: number): void {
  st.crocs = (st.crocs ?? []).filter((k) => k.id !== id);
  st.crocNext = 4;
}

/** Back to the start of this level with full health; spells, dangers and the rest stay as they are. */
export function respawnAtStart(st: QuestState): void {
  const start = findTile(st.map, "@") as Pos;
  st.pl = { r: start.r, c: start.c };
  snapPlayer(st);
  st.path = [];
  st.hp = FULL_HP;
  st.chefUnder = "";
  st.crocs = [];
  st.swim = false;
  st.swimT = 0;
  st.crocNext = undefined;
  st.dry = 0;
  st.frozen = false;
  remember(st);
}
