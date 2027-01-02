import { type Fighter, poseOf } from "./fight-engine";

/** The colours of one fighter's sprite. */
export interface FighterLook {
  tunic: string;
  skin: string;
  hair: string;
  /** The heroine's little bow (a colour), or nothing. */
  bow?: string;
  /** The cyclops has one big eye. */
  cyclops?: boolean;
}

type Part = [x0: number, x1: number, y0: number, y1: number, key: keyof Colors];
interface Colors {
  tunic: string;
  skin: string;
  hair: string;
  bow: string;
  pants: string;
  boots: string;
  belt: string;
  eye: string;
}

const OUTLINE = "#0b0b10";

const shade = (c: string, a: number): string => {
  const n = [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
  return `#${n.map((v) => Math.round(v * (1 - a)).toString(16).padStart(2, "0")).join("")}`;
};

/** A side view of one person, built from whole-unit blocks so it never shows gaps. Facing right; x is 0 at the middle. */
function partsOf(pose: string, walkFrame: number, female: boolean, bow: boolean, cyc = false): Part[] {
  const head = (dy: number, dx = 0): Part[] => [
    [-3 + dx, 3 + dx, 9 + dy, 14 + dy, "skin"],
    [-3 + dx, 3 + dx, 13 + dy, 14 + dy, "hair"],
    [-3 + dx, -2 + dx, 10 + dy, 13 + dy, "hair"],
    ...(female ? ([[-3 + dx, -2 + dx, 7 + dy, 10 + dy, "hair"]] as Part[]) : []),
    ...(bow ? ([[-4 + dx, -1 + dx, 13 + dy, 16 + dy, "bow"]] as Part[]) : []),
  ];
  const eyes = (dy: number, dx = 0): Part[] =>
    cyc
      ? [[1 + dx, 3 + dx, 10 + dy, 13 + dy, "eye"]]
      : [
    [-1 + dx, 0 + dx, 11 + dy, 12 + dy, "eye"],
    [2 + dx, 3 + dx, 11 + dy, 12 + dy, "eye"],
  ];
  const legsStand = (frontRaise = 0, backRaise = 0): Part[] => [
    [-3, -1, 1 + backRaise, 4, "pants"],
    [1, 3, 1 + frontRaise, 4, "pants"],
    [-3, -1, backRaise, 1 + backRaise, "boots"],
    [1, 3, frontRaise, 1 + frontRaise, "boots"],
  ];
  const torso: Part[] = [
    [-3, 3, 4, 9, "tunic"],
    [-3, 3, 4, 5, "belt"],
  ];
  switch (pose) {
    case "walk":
      return [
        ...legsStand(walkFrame ? 1 : 0, walkFrame ? 0 : 1),
        ...torso,
        [-4, -3, 4, 8, "tunic"],
        [-4, -3, 4, 5, "skin"],
        [3, 4, 4, 8, "tunic"],
        [3, 4, 4, 5, "skin"],
        ...head(0),
        ...eyes(0),
      ];
    case "punch":
      return [
        ...legsStand(),
        ...torso,
        [-4, -3, 4, 8, "tunic"],
        [3, 5, 7, 9, "tunic"],
        [5, 8, 7, 9, "skin"],
        ...head(0),
        ...eyes(0),
      ];
    case "kick":
      return [
        [-3, -1, 1, 4, "pants"],
        [-3, -1, 0, 1, "boots"],
        [1, 8, 7, 9, "pants"],
        [8, 10, 6, 10, "boots"],
        ...torso,
        [-4, -3, 4, 8, "tunic"],
        [3, 4, 5, 9, "tunic"],
        ...head(0),
        ...eyes(0),
      ];
    case "block":
      return [
        ...legsStand(),
        ...torso,
        [-4, -3, 4, 8, "tunic"],
        [2, 5, 5, 11, "tunic"],
        [2, 5, 11, 12, "skin"],
        ...head(0),
        ...eyes(0),
      ];
    case "crouch":
    case "crouch-punch":
    case "crouch-kick": {
      const base: Part[] = [
        [-4, -1, 0, 1, "boots"],
        [1, 4, 0, 1, "boots"],
        [-3, 3, 1, 2, "pants"],
        [-3, 3, 2, 4, "tunic"],
        [-3, 3, 2, 3, "belt"],
        [-3, 3, 3, 7, "skin"],
        [-3, 3, 6, 7, "hair"],
        [-3, -2, 3, 6, "hair"],
        ...(female ? ([[-3, -2, 1, 3, "hair"]] as Part[]) : []),
        ...(bow ? ([[-4, -1, 6, 9, "bow"]] as Part[]) : []),
        ...(cyc ? ([[1, 3, 3, 6, "eye"]] as Part[]) : ([[-1, 0, 4, 5, "eye"], [2, 3, 4, 5, "eye"]] as Part[])),
        [-4, -3, 2, 4, "tunic"],
      ];
      if (pose === "crouch-punch") return [...base, [3, 5, 2, 4, "tunic"], [5, 8, 2, 4, "skin"]];
      if (pose === "crouch-kick") return [...base, [1, 8, 0, 2, "pants"], [8, 10, 0, 3, "boots"]];
      return [...base, [3, 4, 2, 4, "tunic"], [3, 4, 2, 3, "skin"]];
    }
    case "jump":
      return [
        [-3, -1, 3, 4, "pants"],
        [1, 3, 3, 4, "pants"],
        [-3, -1, 2, 3, "boots"],
        [1, 3, 2, 3, "boots"],
        ...torso,
        [-4, -3, 5, 9, "tunic"],
        [3, 4, 5, 9, "tunic"],
        ...head(0),
        ...eyes(0),
      ];
    case "hurt":
      return [
        ...legsStand(),
        [-4, 2, 4, 9, "tunic"],
        [-4, 2, 4, 5, "belt"],
        [-5, -4, 4, 8, "tunic"],
        [2, 3, 3, 7, "tunic"],
        ...head(0, -1),
        [-2, 3, 11, 12, "eye"],
      ];
    case "ko":
      return [
        [-13, -11, 0, 2, "boots"],
        [-11, -8, 0, 3, "pants"],
        [-8, 1, 0, 4, "tunic"],
        [-8, 1, 1, 2, "belt"],
        [1, 7, 0, 5, "skin"],
        [5, 7, 0, 5, "hair"],
        [1, 7, 4, 5, "hair"],
        [2, 3, 3, 4, "eye"],
        [4, 5, 3, 4, "eye"],
      ];
    default:
      return [
        ...legsStand(),
        ...torso,
        [-4, -3, 4, 8, "tunic"],
        [-4, -3, 4, 5, "skin"],
        [3, 4, 4, 8, "tunic"],
        [3, 4, 4, 5, "skin"],
        ...head(0),
        ...eyes(0),
      ];
  }
}

/**
 * Paint a fighter. (cx, floorY) is the middle of its feet on the floor, `u` is the pixels of one unit, and the fighter's
 * pose comes from its state. Everything is drawn in whole-unit blocks, with a dark outline round the whole figure.
 */
export function paintFighter(
  c: CanvasRenderingContext2D,
  f: Fighter,
  cx: number,
  floorY: number,
  u: number,
  look: FighterLook,
  female: boolean,
  tick: number,
): void {
  let pose: string = poseOf(f);
  if (f.atk?.low && f.y === 0) pose = `crouch-${f.atk.kind}`;
  const col: Colors = {
    tunic: look.tunic,
    skin: look.skin,
    hair: look.hair,
    bow: look.bow ?? "#d85a8a",
    pants: "#2c2c3c",
    boots: "#4a2e18",
    belt: shade(look.tunic, 0.35),
    eye: "#0b0b10",
  };
  const parts = partsOf(pose, (tick >> 3) & 1, female, !!look.bow, !!look.cyclops);
  const lift = Math.round(f.y * u);
  const px = Math.round(cx);
  const rect = (p: Part, grow: number) => {
    const a = f.face === 1 ? p[0] : -p[1];
    const b = f.face === 1 ? p[1] : -p[0];
    c.fillRect(px + a * u - grow, floorY - lift - p[3] * u - grow, (b - a) * u + grow * 2, (p[3] - p[2]) * u + grow * 2);
  };
  c.fillStyle = OUTLINE;
  for (const p of parts) rect(p, u);
  for (const p of parts) {
    c.fillStyle = col[p[4]];
    rect(p, 0);
  }
}

/** Paint a shadow under a fighter (it stays on the floor while the fighter jumps). */
export function paintShadow(c: CanvasRenderingContext2D, f: Fighter, cx: number, floorY: number, u: number): void {
  c.fillStyle = "rgba(0,0,0,.3)";
  const w = Math.max(4, 7 - Math.round(f.y / 2)) * u;
  c.fillRect(Math.round(cx) - Math.round(w / 2), floorY + 2, w, Math.max(4, Math.round(u / 2)));
}

/** The room behind the fight: the inside of a village house (plaster, boards, a window) or a forest hut (logs). */
export function paintRoom(c: CanvasRenderingContext2D, w: number, h: number, forest: boolean, floorY: number): void {
  const wallH = floorY;
  if (forest) {
    for (let y = 0; y < wallH; y += 40) {
      c.fillStyle = (y / 40) % 2 ? "#6b4423" : "#7a4f29";
      c.fillRect(0, y, w, 40);
      c.fillStyle = "#4a2e16";
      c.fillRect(0, y + 36, w, 4);
    }
    // Round window, hanging herbs and a fur rug.
    c.fillStyle = "#0b0b10";
    c.fillRect(420, 70, 124, 124);
    c.fillStyle = "#3f7a3a";
    c.fillRect(428, 78, 108, 108);
    c.fillStyle = "#9fd0ee";
    c.fillRect(436, 86, 92, 92);
    c.fillStyle = "#3f7a3a";
    c.fillRect(436, 150, 92, 28);
    c.fillStyle = "#4a2e16";
    c.fillRect(478, 86, 8, 92);
    c.fillRect(436, 128, 92, 8);
    for (const [x, col] of [[120, "#5a9a4a"], [160, "#c0a040"], [200, "#7aaa5a"]] as [number, string][]) {
      c.fillStyle = "#4a2e16";
      c.fillRect(x, 40, 6, 40);
      c.fillStyle = col;
      c.fillRect(x - 10, 80, 26, 44);
    }
  } else {
    c.fillStyle = "#d9c7a3";
    c.fillRect(0, 0, w, wallH);
    c.fillStyle = "#c4b18a";
    for (let x = 0; x < w; x += 60) c.fillRect(x + ((x / 60) % 2) * 30, 0, 4, wallH);
    c.fillStyle = "#6b4423";
    c.fillRect(0, 0, w, 24);
    c.fillRect(0, wallH - 22, w, 22);
    c.fillRect(0, 150, w, 10);
    // A window with a lit sky, and a shelf of jars.
    c.fillStyle = "#0b0b10";
    c.fillRect(640, 64, 160, 130);
    c.fillStyle = "#8cc3e8";
    c.fillRect(648, 72, 144, 114);
    c.fillStyle = "#f4f9fc";
    c.fillRect(670, 100, 50, 14);
    c.fillStyle = "#6b4423";
    c.fillRect(716, 72, 8, 114);
    c.fillRect(648, 124, 144, 8);
    c.fillStyle = "#6b4423";
    c.fillRect(120, 110, 260, 10);
    for (const [x, col] of [[140, "#a33a2c"], [190, "#e0b63a"], [240, "#5a9a4a"], [290, "#7a5aa0"]] as [number, string][]) {
      c.fillStyle = "#0b0b10";
      c.fillRect(x - 3, 66, 42, 46);
      c.fillStyle = col;
      c.fillRect(x, 70, 36, 40);
    }
  }
  // The floor.
  c.fillStyle = forest ? "#5a3a1c" : "#8a6a3a";
  c.fillRect(0, floorY, w, h - floorY);
  c.fillStyle = forest ? "#4a2e16" : "#74582c";
  for (let y = floorY + 24; y < h; y += 34) c.fillRect(0, y, w, 4);
  for (let x = 0; x < w; x += 120) {
    c.fillRect(x + (((y2(x)) % 2) * 40), floorY, 4, h - floorY);
  }
  if (forest) {
    c.fillStyle = "#b9a98a";
    c.fillRect(300, floorY + 60, 360, 60);
    c.fillStyle = "#a39370";
    c.fillRect(312, floorY + 72, 336, 36);
  }
  c.fillStyle = "rgba(0,0,0,.18)";
  c.fillRect(0, floorY, w, 10);
}
const y2 = (x: number) => Math.floor(x / 120);
