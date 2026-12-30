import { EGG_NPCS } from "./egg";
/**
 * The ICP ghost town, 1726: a dying village, 40 x 40 tiles. The old village sits in the
 * north-west corner; the clue places (clock, water tower, station, bank...) lie around it.
 * This file holds the layout only (terrain, buildings, trees, people, collision
 * and walking paths); art.ts draws it.
 */
export const FW = 40;
export const FH = 40;
export const TS = 16;

/** 0 grass, 1 dirt, 2 cobbles, 3 water, 4 churchyard / forge yard, 5 bridge, 6 railway. */
export type Terrain = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const GRASS = 0, DIRT = 1, COBBLE = 2, WATER = 3, YARD = 4, BRIDGE = 5, RAIL = 6;

export type BuildingKind =
  | "house" | "tavern" | "smith" | "shop" | "church"
  | "station" | "office" | "bank" | "mansion" | "factory" | "mine" | "clocktower" | "watertower" | "workshop";
export interface Building {
  id: string;
  kind: BuildingKind;
  /** Top-left tile of the footprint (the part that blocks walking). */
  r: number;
  c: number;
  h: number;
  w: number;
  style: number;
}

export type DecorKind =
  | "fountain" | "bench" | "crate" | "grave" | "cross" | "anvil" | "dummy" | "post" | "barrel" | "villager"
  | "sign" | "table" | "train" | "cart" | "pile" | "pillar";
export interface Decor {
  kind: DecorKind;
  r: number;
  c: number;
  /** Footprint in tiles. */
  h: number;
  w: number;
  variant: number;
  /** Does it block walking? */
  solid: boolean;
}

export interface Npc {
  id: string;
  name: string;
  role: string;
  r: number;
  c: number;
  /** Which way they face: -1 left, 1 right. */
  face: -1 | 1;
  /** Only there once the Dionysus quest is done (cowlevel and Spoon, freed from the box). */
  freed?: boolean;
  /** Only there once ZackDS's hook is back (the big crocodile of the river). */
  crocOnly?: boolean;
}

/** River: left water column for each row (4 columns wide: room for the crocodile). */
const WIGGLE = [0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0, 0, 0, 1, 1, 1, 0, 0, -1, -1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0, 0, 0, 0];
export const riverLeft = (r: number) => 20 + WIGGLE[r];

export const BUILDINGS: Building[] = [
  { id: "church", kind: "church", r: 3, c: 9, h: 3, w: 6, style: 0 },
  { id: "smith", kind: "smith", r: 3, c: 16, h: 3, w: 3, style: 0 },
  { id: "tavern", kind: "tavern", r: 9, c: 2, h: 3, w: 4, style: 0 },
  { id: "shop", kind: "shop", r: 16, c: 13, h: 3, w: 3, style: 0 },
  { id: "houseA", kind: "house", r: 6, c: 4, h: 2, w: 2, style: 0 },
  { id: "houseB", kind: "house", r: 15, c: 3, h: 2, w: 2, style: 1 },
  { id: "houseC", kind: "house", r: 19, c: 5, h: 2, w: 2, style: 2 },
  { id: "houseD", kind: "house", r: 20, c: 17, h: 2, w: 2, style: 1 },
  { id: "houseE", kind: "house", r: 17, c: 18, h: 2, w: 2, style: 0 },
  // The clue places.
  { id: "clock", kind: "clocktower", r: 16, c: 7, h: 2, w: 2, style: 0 },
  { id: "watertower", kind: "watertower", r: 29, c: 14, h: 2, w: 2, style: 0 },
  { id: "landoffice", kind: "office", r: 22, c: 1, h: 3, w: 4, style: 0 },
  { id: "station", kind: "station", r: 31, c: 1, h: 3, w: 7, style: 0 },
  { id: "census", kind: "office", r: 7, c: 24, h: 3, w: 4, style: 1 },
  { id: "bank", kind: "bank", r: 7, c: 29, h: 3, w: 4, style: 0 },
  { id: "mansion", kind: "mansion", r: 2, c: 32, h: 4, w: 7, style: 0 },
  { id: "mine", kind: "mine", r: 19, c: 33, h: 3, w: 4, style: 0 },
  { id: "factory", kind: "factory", r: 28, c: 27, h: 4, w: 7, style: 0 },
  { id: "workshop", kind: "workshop", r: 27, c: 16, h: 3, w: 4, style: 0 },
  // Phasma's house, on the left of the town, across the road from Henry_Suso. Nothing marks it.
  { id: "phasma", kind: "house", r: 27, c: 7, h: 2, w: 3, style: 2 },
];

/**
 * Two places on Phasma's house that can be tapped: the door (the middle tile of its front) and the window (the left
 * tile). They are not signs on a post; the hero walks to the tile in front of them.
 */
export const PHASMA_DOOR: Sign = { id: "phasma-door", r: 29, c: 8, variant: 0 };
export const PHASMA_WINDOW: Sign = { id: "phasma-window", r: 29, c: 7, variant: 0 };

/** A readable sign: stand next to it and read the note. `place` is the building it belongs to. */
export interface Sign {
  id: string;
  r: number;
  c: number;
  place?: string;
  /** 0 post with a board, 1 notice board, 2 boundary stone. */
  variant: number;
}
export const SIGNS: Sign[] = [
  { id: "watertower", r: 31, c: 14, place: "watertower", variant: 0 },
  { id: "station", r: 35, c: 3, place: "station", variant: 1 },
  { id: "timetable", r: 35, c: 6, variant: 1 },
  { id: "landoffice", r: 25, c: 2, place: "landoffice", variant: 0 },
  { id: "tavern", r: 12, c: 3, place: "tavern", variant: 1 },
  { id: "clock", r: 18, c: 7, place: "clock", variant: 0 },
  { id: "bank", r: 10, c: 30, place: "bank", variant: 0 },
  { id: "census", r: 10, c: 25, place: "census", variant: 1 },
  { id: "mansion", r: 6, c: 33, place: "mansion", variant: 0 },
  { id: "mine", r: 22, c: 34, place: "mine", variant: 0 },
  { id: "factory", r: 32, c: 30, place: "factory", variant: 0 },
  { id: "boundary", r: 38, c: 12, variant: 2 },
  { id: "church", r: 6, c: 13, variant: 0 },
  { id: "registry", r: 30, c: 19, place: "workshop", variant: 1 },
];

export const NPCS: Npc[] = [
  { id: "lorimer", name: "Lorimer", role: "Blacksmith", r: 6, c: 17, face: -1 },
  { id: "dionysus", name: "Dionysus", role: "Ventriloquist", r: 10, c: 13, face: 1 },
  { id: "roboklop", name: "Roboklop", role: "Financier", r: 12, c: 7, face: 1 },
  { id: "henn", name: "Henn", role: "Onlooker", r: 9, c: 18, face: -1 },
  { id: "tmin", name: "Tmin", role: "Cups and ball", r: 13, c: 15, face: -1 },
  { id: "zackds", name: "ZackDS", role: "Fisherman", r: 14, c: riverLeft(14) - 1, face: 1 },
  { id: "jaxopaxo", name: "Jaxopaxo", role: "Painter", r: 6, c: 10, face: -1 },
  { id: "webtree", name: "Webtree", role: "Shop owner", r: 19, c: 14, face: 1 },
  { id: "henrysuso", name: "Henry_Suso", role: "Woodworker", r: 30, c: 17, face: 1 },
  { id: "cow", name: "cowlevel", role: "Dionysus' friend", r: 10, c: 14, face: -1, freed: true },
  { id: "spoon", name: "Spoon", role: "Dionysus' friend", r: 10, c: 15, face: -1, freed: true },
  { id: "croc", name: "The Crocodile", role: "Guardian of the river", r: 17, c: 20, face: -1, crocOnly: true },
  // Four more of the angry townsfolk, in the town centre (they only talk).
  ...EGG_NPCS,
];

export const DECOR: Decor[] = [
  { kind: "bench", r: 14, c: 13, h: 1, w: 2, variant: 0, solid: true },
  { kind: "crate", r: 13, c: 7, h: 1, w: 1, variant: 0, solid: true },
  { kind: "anvil", r: 7, c: 16, h: 1, w: 1, variant: 0, solid: true },
  { kind: "dummy", r: 10, c: 14, h: 1, w: 1, variant: 0, solid: true },
  { kind: "dummy", r: 10, c: 15, h: 1, w: 1, variant: 1, solid: true },
  { kind: "grave", r: 7, c: 9, h: 1, w: 1, variant: 0, solid: true },
  { kind: "cross", r: 8, c: 13, h: 1, w: 1, variant: 1, solid: true },
  { kind: "grave", r: 7, c: 14, h: 1, w: 1, variant: 2, solid: true },
  { kind: "cross", r: 8, c: 9, h: 1, w: 1, variant: 0, solid: true },
  { kind: "barrel", r: 12, c: 6, h: 1, w: 1, variant: 0, solid: true },
  { kind: "barrel", r: 8, c: 3, h: 1, w: 1, variant: 1, solid: true },
  { kind: "barrel", r: 19, c: 16, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 12, c: 8, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 11, c: 16, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 17, c: 10, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 8, c: 12, h: 1, w: 1, variant: 0, solid: true },
  // Tmin's cups-and-ball table, out in the open on the plaza.
  { kind: "table", r: 13, c: 13, h: 1, w: 2, variant: 0, solid: true },
  // The railway: a stopped train beside the platform.
  { kind: "train", r: 37, c: 1, h: 1, w: 9, variant: 0, solid: true },
  // The mine: a cart and a heap of spoil.
  { kind: "cart", r: 22, c: 32, h: 1, w: 1, variant: 0, solid: true },
  { kind: "pile", r: 21, c: 37, h: 1, w: 1, variant: 0, solid: true },
  // The mansion gate.
  { kind: "pillar", r: 6, c: 34, h: 1, w: 1, variant: 0, solid: true },
  { kind: "pillar", r: 6, c: 37, h: 1, w: 1, variant: 0, solid: true },
  // More lamps along the new roads.
  { kind: "post", r: 26, c: 12, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 35, c: 12, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 13, c: 26, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 10, c: 37, h: 1, w: 1, variant: 0, solid: true },
  { kind: "post", r: 26, c: 24, h: 1, w: 1, variant: 0, solid: true },
  // The woodworking shop: a barrel and a crate of offcuts by the river.
  { kind: "barrel", r: 28, c: 20, h: 1, w: 1, variant: 0, solid: true },
  { kind: "crate", r: 29, c: 20, h: 1, w: 1, variant: 0, solid: true },
  // The signs.
  ...SIGNS.map((g): Decor => ({ kind: "sign", r: g.r, c: g.c, h: 1, w: 1, variant: g.variant, solid: true })),
];

export const SPAWN = { r: 22, c: 10 };

/** Ways out of the town into other maps: the lane at the west edge leads to the canyon road. */
export const EXITS = [{ id: "canyonroad", r: 23, c: 0 }];
/** The cobbled road east ends at the beach, where the bards land at dusk. */
export const BEACH_EXIT = { id: "beach", r: 11, c: 39 };
/** The north road leads up into the Bear Hills, where Jerry fights the bears. */
export const NORTH_EXIT = { id: "bearhills", r: 0, c: 24 };
/** Where Jerry stands in the town once he has been brought home, by Lorimer's forge. */
export const JERRY_HOME = { r: 7, c: 18 };

function rect(t: Uint8Array, r0: number, c0: number, r1: number, c1: number, v: Terrain, over: number[] = [0, 4]) {
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (r < 0 || c < 0 || r >= FH || c >= FW) continue;
      if (over.includes(t[r * FW + c])) t[r * FW + c] = v;
    }
  }
}

export function buildTerrain(): Uint8Array {
  const t = new Uint8Array(FW * FH);
  // Churchyard and forge yard.
  rect(t, 6, 8, 9, 15, YARD);
  rect(t, 6, 16, 7, 19, YARD);
  // Roads and lanes of packed earth.
  rect(t, 15, 10, 23, 11, DIRT, [0, 4]);
  rect(t, 6, 11, 8, 12, DIRT, [0, 4]);
  rect(t, 11, 16, 12, 22, DIRT, [0, 4, 3]);
  rect(t, 12, 3, 13, 7, DIRT);
  rect(t, 6, 17, 10, 17, DIRT);
  rect(t, 8, 4, 8, 9, DIRT);
  rect(t, 17, 3, 17, 9, DIRT);
  rect(t, 21, 5, 21, 10, DIRT);
  rect(t, 23, 0, 23, 11, DIRT);
  rect(t, 22, 11, 22, 18, DIRT);
  rect(t, 19, 10, 19, 19, DIRT);
  rect(t, 9, 23, 14, 23, DIRT);
  // The north road: a worn track of earth from the town up the east bank of the river to the Bear Hills.
  rect(t, 0, 23, 8, 24, DIRT, [0, 4]);
  rect(t, 7, 23, 8, 23, DIRT, [0, 4]);
  // The new roads: south to the station, over the south bridge, east to the bank and mansion.
  rect(t, 24, 10, 38, 11, DIRT);
  rect(t, 24, 12, 25, 19, DIRT);
  rect(t, 24, 22, 25, 37, DIRT);
  rect(t, 11, 24, 12, 37, DIRT);
  rect(t, 13, 24, 23, 25, DIRT);
  rect(t, 6, 29, 6, 39, YARD);
  rect(t, 6, 35, 10, 36, DIRT);
  rect(t, 22, 35, 23, 36, DIRT);
  // The station platform, gravel and the railway line.
  rect(t, 34, 0, 35, 9, COBBLE, [0, 1, 4]);
  rect(t, 36, 0, 36, 19, DIRT);
  rect(t, 37, 0, 37, 19, RAIL, [0, 1, 2, 4]);
  // The plaza.
  rect(t, 9, 8, 14, 15, COBBLE, [0, 1, 4]);
  // The river and its bridge.
  for (let r = 0; r < FH; r++) {
    const l = riverLeft(r);
    t[r * FW + l] = WATER;
    t[r * FW + l + 1] = WATER;
    t[r * FW + l + 2] = WATER;
    t[r * FW + l + 3] = WATER;
  }
  for (const r of [11, 12, 24, 25]) {
    for (let c = 18; c <= 26; c++) {
      if (t[r * FW + c] === WATER) t[r * FW + c] = BRIDGE;
    }
  }
  return t;
}

/** Deterministic random numbers. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Tree {
  r: number;
  c: number;
  variant: number;
}

/** Dead trees: a small woodland in the north-west, a few elsewhere, and a ragged border. */
export function buildTrees(t: Uint8Array, blocked: Set<number>, clear: Set<number> = new Set()): Tree[] {
  const rnd = rng(1726);
  const trees: Tree[] = [];
  const free = (r: number, c: number) => {
    if (r < 0 || c < 0 || r >= FH || c >= FW) return false;
    if (t[r * FW + c] !== GRASS) return false;
    if (blocked.has(r * FW + c)) return false;
    if (clear.has(r * FW + c)) return false;
    return true;
  };
  const add = (r: number, c: number) => {
    if (!free(r, c) || trees.some((x) => x.r === r && x.c === c)) return;
    trees.push({ r, c, variant: Math.floor(rnd() * 4) });
  };
  // The woodland.
  for (let r = 0; r <= 5; r++) {
    for (let c = 0; c <= 7; c++) {
      const edge = (8 - c) * 0.04 + (6 - r) * 0.03;
      if (rnd() < 0.78 - edge * 0.6 && !(r === 5 && c >= 4) ) add(r, c);
    }
  }
  // A winding way through it, kept open.
  const open = new Set<number>();
  for (const [r, c] of [[5, 8], [4, 7], [4, 6], [3, 6], [2, 5], [2, 4], [1, 3], [1, 2]]) open.add(r * FW + c);
  const kept = trees.filter((x) => !open.has(x.r * FW + x.c));
  trees.length = 0;
  trees.push(...kept);
  // A ragged border and a few lone trees.
  for (let c = 0; c < FW; c += 2) {
    if (rnd() < 0.8) add(0, c + (rnd() < 0.5 ? 1 : 0));
    if (rnd() < 0.7) add(FH - 1, c + (rnd() < 0.5 ? 1 : 0));
  }
  for (let r = 0; r < FH; r += 2) {
    if (rnd() < 0.8) add(r, 0);
    if (rnd() < 0.5) add(r, FW - 1);
  }
  for (const [r, c] of [[8, 1], [14, 1], [20, 1], [21, 3], [22, 7], [22, 13], [22, 14], [13, 17], [16, 19], [9, 21 + 1], [15, 22], [18, 23], [17, 7], [14, 5], [9, 7]]) add(r, c);
  // Dead trees scattered over the new land (the old village keeps its own layout).
  const rnd2 = rng(1727);
  for (let r = 0; r < FH; r++) {
    for (let c = 0; c < FW; c++) {
      if (r < 24 && c < 24) continue;
      if (rnd2() < 0.07) add(r, c);
    }
  }
  for (let c = 0; c < FW; c += 2) {
    if (rnd2() < 0.5) add(FH - 1, c + (rnd2() < 0.5 ? 1 : 0));
  }
  return trees;
}

export interface World {
  terrain: Uint8Array;
  trees: Tree[];
  walkable: Uint8Array;
}

export function buildWorld(): World {
  const terrain = buildTerrain();
  const blocked = new Set<number>();
  const block = (r: number, c: number) => {
    if (r >= 0 && c >= 0 && r < FH && c < FW) blocked.add(r * FW + c);
  };
  for (const b of BUILDINGS) {
    for (let r = b.r; r < b.r + b.h; r++) for (let c = b.c; c < b.c + b.w; c++) block(r, c);
  }
  for (const d of DECOR) {
    if (!d.solid) continue;
    for (let r = d.r; r < d.r + d.h; r++) for (let c = d.c; c < d.c + d.w; c++) block(r, c);
  }
  for (const n of NPCS) block(n.r, n.c);
  // Keep the ground in front of the new places and around every sign free of trees.
  const clear = new Set<number>();
  const ring = (r0: number, c0: number, r1: number, c1: number, pad: number) => {
    for (let r = r0 - pad; r <= r1 + pad; r++) for (let c = c0 - pad; c <= c1 + pad; c++) if (r >= 0 && c >= 0 && r < FH && c < FW) clear.add(r * FW + c);
  };
  for (const b of BUILDINGS.slice(9)) ring(b.r, b.c, b.r + b.h - 1, b.c + b.w - 1, 1);
  for (const g of SIGNS) ring(g.r, g.c, g.r, g.c, 1);
  for (const x of EXITS) ring(x.r, 0, x.r, 11, 1);
  const trees = buildTrees(terrain, blocked, clear);
  for (const tr of trees) block(tr.r, tr.c);
  const walkable = new Uint8Array(FW * FH);
  for (let i = 0; i < FW * FH; i++) {
    const ter = terrain[i];
    walkable[i] = ter !== WATER && !blocked.has(i) ? 1 : 0;
  }
  return { terrain, trees, walkable };
}

/** Walking path (4 directions) between tiles; empty when there is none. */
export function findPath(w: World, a: { r: number; c: number }, b: { r: number; c: number }): { r: number; c: number }[] {
  const key = (r: number, c: number) => r * FW + c;
  if (!w.walkable[key(b.r, b.c)]) return [];
  const prev = new Map<number, number>([[key(a.r, a.c), -1]]);
  const q = [{ r: a.r, c: a.c }];
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    if (p.r === b.r && p.c === b.c) break;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = p.r + dr;
      const c = p.c + dc;
      if (r < 0 || c < 0 || r >= FH || c >= FW) continue;
      const k = key(r, c);
      if (prev.has(k) || !w.walkable[k]) continue;
      prev.set(k, key(p.r, p.c));
      q.push({ r, c });
    }
  }
  if (!prev.has(key(b.r, b.c))) return [];
  const out: { r: number; c: number }[] = [];
  let k = key(b.r, b.c);
  while (k !== key(a.r, a.c)) {
    out.push({ r: Math.floor(k / FW), c: k % FW });
    k = prev.get(k) as number;
  }
  return out.reverse();
}
