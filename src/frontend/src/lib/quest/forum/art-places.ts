import { TS, type Building } from "./world";
import {
  door, mk, planks, rr, shingles, stonewall, window_,
  type BuildingArt, type Ctx, type Light,
} from "./art";

/** The clue places of the ghost town, drawn in the same 3/4 view as the village buildings. */
export const PLACE_KINDS = ["station", "office", "bank", "mansion", "factory", "mine", "clocktower", "watertower", "workshop"];
export const isPlace = (kind: string) => PLACE_KINDS.includes(kind);

/** Extra height above the roof, for chimneys, towers and spires. */
const EXTRA: Record<string, number> = {
  station: 10, office: 6, bank: 8, mansion: 14, factory: 44, mine: 16, clocktower: 16, watertower: 26, workshop: 12,
};

export function makePlace(b: Building): BuildingArt {
  const extra = EXTRA[b.kind] ?? 8;
  const W = b.w * TS + 8, H = (b.h + 1) * TS + extra;
  const { cv, g } = mk(W, H);
  const lights: Light[] = [];
  const x0 = 4;
  const bw = b.w * TS;
  const wallY = H - TS;
  const roofTop = extra;
  const roofH = wallY - roofTop;
  const seed = 200 + b.id.length * 11 + b.style * 17;
  const lit = (x: number, y: number, r = 20, color = "rgba(255,170,70,0.5)") => lights.push({ x: x + 2, y: y + 3, r, color });
  rr(g, "rgba(0,0,0,0.3)", x0 - 2, H - 3, bw + 4, 4);
  switch (b.kind) {
    case "office": station(g, b, { x0, bw, wallY, roofTop, roofH, seed, lit, H }); break;
    case "station": station(g, b, { x0, bw, wallY, roofTop, roofH, seed, lit, H }); break;
    case "bank": bank(g, { x0, bw, wallY, roofTop, roofH, seed, lit, H }); break;
    case "mansion": mansion(g, { x0, bw, wallY, roofTop, roofH, seed, lit, H }); break;
    case "factory": factory(g, { x0, bw, wallY, roofTop, roofH, seed, lit, H }); break;
    case "mine": mine(g, { x0, bw, wallY, roofTop, roofH, seed, lit, H, W }, lights); break;
    case "clocktower": clock(g, { W, H }, lights); break;
    case "watertower": waterTower(g, { W, H }); break;
    case "workshop": workshop(g, { x0, bw, wallY, roofTop, roofH, seed, lit, H }); break;
    default: break;
  }
  rr(g, "rgba(0,0,0,0.25)", x0, H - 3, bw, 3);
  return { cv, gx: b.c * TS - x0, gy: (b.r + b.h) * TS - H, lights };
}

interface P {
  x0: number; bw: number; wallY: number; roofTop: number; roofH: number; seed: number;
  lit: (x: number, y: number, r?: number, color?: string) => void; H: number;
}

/** Station building and the two small offices (land office, census house). */
function station(g: Ctx, b: Building, p: P) {
  const { x0, bw, wallY, roofTop, roofH, seed } = p;
  if (b.kind === "station") {
    planks(g, x0 + 1, wallY, bw - 2, TS, "#6a5a48", "#2e251d", seed);
    shingles(g, x0 - 2, roofTop + 2, bw + 4, roofH - 2, "#5a2f2a", "#2a1613", seed + 1, 0.1);
    rr(g, "#2a1613", x0 - 2, wallY - 1, bw + 4, 2);
    // Canopy over the platform side.
    rr(g, "#3a2a1c", x0, wallY + 1, bw, 2);
    for (let i = 0; i < bw; i += 12) rr(g, "#2a1e14", x0 + i, wallY + 3, 2, 8);
    stonewall(g, x0 + 10, roofTop - 6, 7, 14, "#6a6258", "#2f2b27", seed + 3);
    // Clock above the door: stopped.
    const cx = x0 + Math.floor(bw / 2);
    rr(g, "#14100c", cx - 5, roofTop + 8, 11, 11);
    rr(g, "#d8d0b8", cx - 4, roofTop + 9, 9, 9);
    rr(g, "#2a2a2a", cx, roofTop + 10, 1, 4);
    rr(g, "#2a2a2a", cx - 2, roofTop + 13, 3, 1);
    door(g, cx - 5, wallY + 5, 10, 11, true);
    window_(g, x0 + 8, wallY + 5, true, false);
    window_(g, x0 + 24, wallY + 5, false, true);
    window_(g, x0 + bw - 14, wallY + 5, false, true);
    window_(g, x0 + bw - 30, wallY + 5, true, false);
    p.lit(x0 + 8, wallY + 5, 24); p.lit(x0 + bw - 30, wallY + 5, 24);
    // Hanging lantern by the door.
    rr(g, "#1c1815", cx + 7, wallY + 4, 3, 4);
    rr(g, "#ffc860", cx + 8, wallY + 5, 1, 2);
    p.lit(cx + 7, wallY + 4, 20, "rgba(255,190,90,0.5)");
  } else if (b.style === 0) {
    // Land office: plank walls, green door, a ledger-shaped board.
    planks(g, x0 + 1, wallY, bw - 2, TS, "#566050", "#252d22", seed);
    shingles(g, x0 - 2, roofTop + 2, bw + 4, roofH - 2, "#454a3c", "#1f2319", seed + 1, 0.14);
    rr(g, "#1f2319", x0 - 2, wallY - 1, bw + 4, 2);
    stonewall(g, x0 + bw - 14, roofTop - 3, 7, 12, "#66605a", "#2f2b27", seed + 2);
    door(g, x0 + 10, wallY + 5, 7, 11);
    rr(g, "#3f6a3a", x0 + 11, wallY + 6, 5, 9);
    window_(g, x0 + 28, wallY + 5, true, false);
    window_(g, x0 + 44, wallY + 5, false, true);
    p.lit(x0 + 28, wallY + 5, 22);
    // A book-shaped sign above the door.
    rr(g, "#2a1e14", x0 + 8, wallY - 1, 11, 5);
    rr(g, "#7a3a2a", x0 + 9, wallY, 9, 3);
    rr(g, "#d8c88a", x0 + 13, wallY, 1, 3);
  } else {
    // Census house: stone, tall narrow windows, a ragged flag.
    stonewall(g, x0 + 1, wallY, bw - 2, TS, "#6c6458", "#302b25", seed);
    shingles(g, x0 - 2, roofTop + 2, bw + 4, roofH - 2, "#3e3f4a", "#1e1f26", seed + 1, 0.1);
    rr(g, "#1e1f26", x0 - 2, wallY - 1, bw + 4, 2);
    rr(g, "#2a1e14", x0 + bw / 2 - 1, roofTop - 6, 1, 14);
    rr(g, "#7a2a2a", x0 + bw / 2, roofTop - 6, 7, 4);
    rr(g, "#4a1a1a", x0 + bw / 2 + 5, roofTop - 5, 2, 3);
    door(g, x0 + Math.floor(bw / 2) - 4, wallY + 4, 8, 12, true);
    window_(g, x0 + 7, wallY + 4, true, false);
    window_(g, x0 + bw - 13, wallY + 4, true, false);
    rr(g, "#14100c", x0 + 8, wallY + 10, 3, 5);
    p.lit(x0 + 7, wallY + 4, 22); p.lit(x0 + bw - 13, wallY + 4, 22);
  }
}

/** Henry_Suso's woodworking shop: warm plank walls, a wide door, a saw sign and a stack of boards. */
function workshop(g: Ctx, p: P) {
  const { x0, bw, wallY, roofTop, roofH, seed } = p;
  planks(g, x0 + 1, wallY, bw - 2, TS, "#8a6238", "#3a2614", seed);
  shingles(g, x0 - 2, roofTop + 2, bw + 4, roofH - 2, "#5c4630", "#2a1e14", seed + 1, 0.1);
  rr(g, "#2a1e14", x0 - 2, wallY - 1, bw + 4, 2);
  stonewall(g, x0 + bw - 14, roofTop - 4, 7, 12, "#6a6258", "#2f2b27", seed + 2);
  door(g, x0 + 7, wallY + 4, 12, 12);
  window_(g, x0 + bw - 17, wallY + 5, true, false);
  p.lit(x0 + bw - 17, wallY + 5, 26);
  // A saw hanging over the door as the shop sign.
  rr(g, "#2a1e14", x0 + 5, wallY - 3, 16, 4);
  rr(g, "#c9c9d0", x0 + 6, wallY - 2, 14, 2);
  for (let i = 0; i < 7; i++) rr(g, "#c9c9d0", x0 + 7 + i * 2, wallY, 1, 1);
  rr(g, "#6a3a22", x0 + 19, wallY - 2, 3, 2);
  // A stack of boards against the wall.
  for (let i = 0; i < 4; i++) {
    rr(g, i % 2 ? "#b08a52" : "#c9a066", x0 + 24, wallY + 7 + i * 2, 16, 2);
    rr(g, "#6a4a28", x0 + 24, wallY + 8 + i * 2, 16, 1);
  }
  rr(g, "#4a3320", x0 + 23, wallY + 6, 1, 10);
  rr(g, "#4a3320", x0 + 40, wallY + 6, 1, 10);
}

function bank(g: Ctx, p: P) {
  const { x0, bw, wallY, roofTop, roofH, seed } = p;
  stonewall(g, x0 + 1, wallY, bw - 2, TS, "#8a857c", "#3a3733", seed);
  shingles(g, x0 - 2, roofTop + 8, bw + 4, roofH - 8, "#3a3b44", "#1c1d22", seed + 1, 0.06);
  rr(g, "#1c1d22", x0 - 2, wallY - 1, bw + 4, 2);
  // Pediment above the columns.
  const cx = x0 + Math.floor(bw / 2);
  for (let i = 0; i < 11; i++) rr(g, i % 2 ? "#9a958a" : "#8a857c", cx - 22 + i * 2, roofTop + 8 - i, 44 - i * 4, 1);
  rr(g, "#6a655d", cx - 22, roofTop + 8, 44, 3);
  rr(g, "#c9a23a", cx - 3, roofTop + 3, 6, 6);
  rr(g, "#f0d060", cx - 2, roofTop + 4, 4, 4);
  rr(g, "#7a5a18", cx - 1, roofTop + 5, 2, 2);
  // Four columns.
  for (const dx of [-24, -12, 12, 24]) {
    rr(g, "#b3ada0", cx + dx - 2, wallY - 1, 5, 18);
    rr(g, "#6a655d", cx + dx - 3, wallY - 1, 7, 2);
    rr(g, "#6a655d", cx + dx - 3, wallY + 14, 7, 2);
    rr(g, "#7a756c", cx + dx + 1, wallY + 1, 1, 14);
  }
  // Heavy barred door and barred windows.
  rr(g, "#14100c", cx - 7, wallY + 3, 14, 13);
  rr(g, "#4a3a2c", cx - 6, wallY + 4, 12, 12);
  for (let i = 0; i < 4; i++) rr(g, "#1c1815", cx - 5 + i * 3, wallY + 4, 1, 12);
  rr(g, "#c9a23a", cx + 3, wallY + 10, 2, 2);
  for (const dx of [-17, 11]) {
    rr(g, "#14100c", cx + dx, wallY + 4, 7, 9);
    rr(g, "#1b2330", cx + dx + 1, wallY + 5, 5, 7);
    for (let i = 0; i < 3; i++) rr(g, "#3a3a42", cx + dx + 1 + i * 2, wallY + 5, 1, 7);
  }
  // Steps.
  rr(g, "#5a564f", cx - 11, wallY + 14, 22, 2);
  p.lit(cx - 17, wallY + 4, 14, "rgba(120,140,200,0.2)");
}

function mansion(g: Ctx, p: P) {
  const { x0, bw, wallY, roofTop, roofH, seed } = p;
  stonewall(g, x0 + 1, wallY, bw - 2, TS, "#5a4f4c", "#2a2422", seed);
  // Dark mansard roof with dormers.
  shingles(g, x0 - 2, roofTop + 6, bw + 4, roofH - 6, "#33343e", "#17181d", seed + 1, 0.05);
  rr(g, "#17181d", x0 - 2, wallY - 1, bw + 4, 2);
  rr(g, "#3f4050", x0 - 2, roofTop + 6, bw + 4, 2);
  for (const dx of [14, 44, 74]) {
    const x = x0 + dx;
    rr(g, "#5a4f4c", x, roofTop + 24, 14, 20);
    rr(g, "#2a2422", x, roofTop + 24, 14, 1);
    for (let i = 0; i < 7; i++) rr(g, "#33343e", x - 1 + i, roofTop + 24 - i, 16 - i * 2, 1);
    rr(g, "#14100c", x + 3, roofTop + 29, 8, 10);
    rr(g, dx === 44 ? "#e8b04a" : "#1b2330", x + 4, roofTop + 30, 6, 8);
    if (dx === 44) p.lit(x + 4, roofTop + 30, 26, "rgba(255,170,70,0.45)");
  }
  // Tall chimneys.
  for (const dx of [10, bw - 18]) {
    stonewall(g, x0 + dx, roofTop - 8, 8, 20, "#6a5a52", "#2a2422", seed + dx);
    rr(g, "#1c1815", x0 + dx - 1, roofTop - 9, 10, 2);
  }
  // Portico, door and windows.
  const cx = x0 + Math.floor(bw / 2);
  rr(g, "#7a7068", cx - 14, wallY - 2, 28, 3);
  for (const dx of [-12, 10]) rr(g, "#b3ada0", cx + dx, wallY, 3, 14);
  door(g, cx - 5, wallY + 4, 10, 12, true);
  for (const dx of [-42, -28, 24, 38]) {
    window_(g, cx + dx, wallY + 4, dx === 24, false);
    if (dx === 24) p.lit(cx + dx, wallY + 4, 22);
  }
  rr(g, "#4a4038", cx - 16, wallY + 14, 32, 2);
}

function factory(g: Ctx, p: P) {
  const { x0, bw, wallY, roofTop, roofH, seed } = p;
  stonewall(g, x0 + 1, wallY, bw - 2, TS, "#6a3a30", "#2c1713", seed);
  rr(g, "rgba(0,0,0,0.18)", x0 + 1, wallY, bw - 2, 3);
  // Saw-tooth roof: a row of slanted glass-and-iron teeth.
  const top = roofTop + 14;
  rr(g, "#3a3a40", x0 - 2, top, bw + 4, wallY - top);
  const teeth = 4, tw = Math.floor((bw + 4) / teeth);
  for (let t = 0; t < teeth; t++) {
    const x = x0 - 2 + t * tw;
    for (let i = 0; i < 18; i++) rr(g, i % 3 ? "#4a4a52" : "#55555e", x + Math.floor(i * tw / 22), top + 4 + i * 2, tw - Math.floor(i * tw / 22), 2);
    rr(g, "#17181d", x, top + 2, 2, wallY - top - 2);
    rr(g, "#2a3a44", x + 3, top + 6, tw - 8, 5);
    rr(g, "#1b2430", x + 6, top + 8, 4, 3);
  }
  rr(g, "#17181d", x0 - 2, wallY - 1, bw + 4, 2);
  // Tall cold chimney with bands, no smoke.
  const cxp = x0 + bw - 22;
  stonewall(g, cxp, 2, 11, top + 6, "#7a4034", "#2c1713", seed + 9);
  rr(g, "#17181d", cxp - 1, 0, 13, 3);
  rr(g, "#c8b8a0", cxp, 12, 11, 1);
  rr(g, "#c8b8a0", cxp, 22, 11, 1);
  g.fillStyle = "rgba(20,16,14,0.45)";
  for (let i = 0; i < 6; i++) g.fillRect(cxp + 1 + (i % 4) * 2, 4 + i * 6, 1, 8);
  // Great loading doors and rows of broken windows.
  rr(g, "#14100c", x0 + 40, wallY + 1, 32, 15);
  rr(g, "#3a2a1c", x0 + 41, wallY + 2, 15, 14);
  rr(g, "#2e2216", x0 + 57, wallY + 2, 14, 14);
  rr(g, "#17110c", x0 + 56, wallY + 2, 1, 14);
  rr(g, "#7a6a30", x0 + 53, wallY + 8, 2, 2);
  for (let i = 0; i < 5; i++) {
    for (const x of [x0 + 6 + i * 6, x0 + 84 + i * 5]) {
      if (x + 4 > x0 + bw - 3) continue;
      rr(g, "#14100c", x, wallY + 4, 4, 6);
      rr(g, (i + x) % 3 ? "#1b2330" : "#0a0c10", x + 1, wallY + 5, 2, 4);
    }
  }
}

function mine(g: Ctx, p: P & { W: number }, lights: Light[]) {
  const { x0, bw, wallY, roofTop, seed, W, H } = p;
  // A rocky hillside with the mine mouth cut into its foot.
  for (let x = 0; x < W; x++) {
    const u = (x - W / 2) / (W / 2);
    const bump = Math.sin(x * 0.7) * 1.5 + Math.sin(x * 0.23) * 2.5;
    const top = Math.round(roofTop + 4 + Math.pow(Math.abs(u), 2.2) * (H - roofTop - 20) + bump);
    for (let y = top; y < H - 3; y++) {
      const n = ((x * 7349 + y * 3709 + seed * 31) >>> 0) % 100;
      const base = y < top + 3 ? [112, 108, 98] : n < 25 ? [86, 82, 74] : n < 60 ? [96, 92, 84] : [78, 74, 66];
      g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
      g.fillRect(x, y, 1, 1);
    }
  }
  stonewall(g, x0 + 2, wallY - 4, bw - 4, 20, "#605c52", "#2c2a25", seed + 3);
  // Timber-framed mouth.
  const cx = x0 + Math.floor(bw / 2);
  rr(g, "#0a0806", cx - 12, wallY + 1, 24, 15);
  rr(g, "#1c1815", cx - 9, wallY + 4, 18, 12);
  rr(g, "#3a2c20", cx - 14, wallY - 2, 28, 4);
  rr(g, "#4e3d2d", cx - 14, wallY - 2, 28, 1);
  rr(g, "#3a2c20", cx - 14, wallY - 2, 3, 18);
  rr(g, "#3a2c20", cx + 11, wallY - 2, 3, 18);
  rr(g, "#4e3d2d", cx - 13, wallY, 1, 16);
  // Rails running out.
  rr(g, "#6a6a72", cx - 4, wallY + 14, 1, 3);
  rr(g, "#6a6a72", cx + 3, wallY + 14, 1, 3);
  // Hanging lantern and a few flecks of gold in the rock.
  rr(g, "#1c1815", cx + 15, wallY, 3, 4);
  rr(g, "#ffc860", cx + 16, wallY + 1, 1, 2);
  lights.push({ x: cx + 16, y: wallY + 3, r: 30, color: "rgba(255,190,90,0.5)" });
  for (const [dx, dy] of [[-30, 2], [24, 6], [-22, 10], [34, -2]]) rr(g, "#f0c030", cx + dx, wallY + dy, 2, 1);
}

/** The town clock: a narrow stone tower. The hands stand at five to twelve. */
function clock(g: Ctx, o: { W: number; H: number }, lights: Light[]) {
  const { W, H } = o;
  const cx = Math.floor(W / 2);
  const bx = cx - 12;
  // Body.
  stonewall(g, bx, 18, 24, H - 21, "#7a756c", "#34312c", 321);
  rr(g, "rgba(0,0,0,0.2)", bx + 18, 18, 6, H - 21);
  // Pointed roof and a weather vane.
  for (let i = 0; i < 16; i++) rr(g, i % 2 ? "#3b3b45" : "#33333c", bx - 2 + Math.floor(i * 0.9), 18 - i, 28 - Math.floor(i * 1.8), 1);
  rr(g, "#22222a", cx - 1, 0, 2, 4);
  rr(g, "#c8b078", cx - 3, 1, 6, 1);
  rr(g, "#c8b078", cx + 1, 0, 3, 2);
  rr(g, "#4a463e", bx - 2, 18, 28, 2);
  // Clock face with a ring and numerals.
  const fy = 31;
  rr(g, "#14100c", cx - 9, fy - 9, 18, 18);
  rr(g, "#4a463e", cx - 8, fy - 8, 16, 16);
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= 40) { g.fillStyle = "#d8d0b8"; g.fillRect(cx + x, fy + y, 1, 1); }
  g.fillStyle = "#2a2a2a";
  for (const [x, y] of [[0, -6], [0, 6], [-6, 0], [6, 0]]) g.fillRect(cx + x, fy + y, 1, 1);
  // Hands at five to twelve: the minute hand on the eleven, the hour hand almost upright.
  for (let i = 0; i <= 6; i++) g.fillRect(cx - Math.round(i * 0.5), fy - i, 1, 1);
  for (let i = 0; i <= 3; i++) g.fillRect(cx, fy - i, 1, 1);
  g.fillStyle = "#7a2a2a";
  g.fillRect(cx, fy, 1, 1);
  // Arched door and slit windows.
  rr(g, "#14100c", cx - 5, H - 17, 10, 14);
  rr(g, "#3a2a1c", cx - 4, H - 16, 8, 13);
  rr(g, "#2a1d12", cx, H - 16, 1, 13);
  rr(g, "#14100c", cx - 1, 46, 3, 5);
  lights.push({ x: cx, y: fy, r: 24, color: "rgba(255,230,150,0.28)" });
}

/** A wooden water tower: a leaking tank on legs, a thin trickle still running. */
function waterTower(g: Ctx, o: { W: number; H: number }) {
  const { W, H } = o;
  const cx = Math.floor(W / 2);
  // Legs and cross braces.
  g.fillStyle = "#3a2c20";
  for (let y = 36; y < H - 4; y++) {
    const spread = Math.floor((y - 36) * 0.14);
    g.fillRect(cx - 12 - spread, y, 2, 1);
    g.fillRect(cx + 10 + spread, y, 2, 1);
  }
  g.fillRect(cx - 4, 36, 2, H - 41);
  g.fillRect(cx + 2, 36, 2, H - 41);
  for (let i = 0; i < 12; i++) {
    g.fillRect(cx - 12 + Math.floor(i * 1.9), 42 + Math.floor(i * 1.4), 2, 1);
    g.fillRect(cx + 10 - Math.floor(i * 1.9), 42 + Math.floor(i * 1.4), 2, 1);
  }
  rr(g, "#2a1e14", cx - 14, H - 6, 28, 3);
  // The tank: wooden staves and iron hoops.
  planks(g, cx - 14, 10, 28, 28, "#5b4631", "#2a1e14", 330);
  rr(g, "rgba(0,0,0,0.22)", cx + 8, 10, 6, 28);
  for (const y of [13, 22, 31]) { rr(g, "#2a2a30", cx - 14, y, 28, 2); rr(g, "#5a5a64", cx - 14, y, 28, 1); }
  rr(g, "#3a2c20", cx - 15, 8, 30, 3);
  // Conical roof.
  for (let i = 0; i < 9; i++) rr(g, i % 2 ? "#33333c" : "#3b3b45", cx - 16 + i * 2, 9 - i, 32 - i * 4, 1);
  rr(g, "#22222a", cx - 1, 0, 2, 2);
  // A crack with a thin trickle that still runs down to a puddle.
  rr(g, "#14100c", cx + 2, 16, 1, 9);
  rr(g, "#6aa0c0", cx + 2, 25, 1, H - 31);
  rr(g, "#8ac0d8", cx + 2, 30, 1, 3);
  rr(g, "#2a3a46", cx - 1, H - 6, 7, 2);
  rr(g, "#4a6a7a", cx, H - 6, 5, 1);
  // Ladder.
  g.fillStyle = "#4a3a2c";
  g.fillRect(cx - 9, 38, 1, H - 46);
  g.fillRect(cx - 6, 38, 1, H - 46);
  for (let y = 40; y < H - 8; y += 4) g.fillRect(cx - 9, y, 4, 1);
}
