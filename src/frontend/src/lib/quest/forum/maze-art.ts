/** The art of the mazes: the five distractions lying in them, and the five balls that roll about. */
import type { DistractionId } from "../distractions";

type Ctx = CanvasRenderingContext2D;

/** While true, the dark ground shadows under the pickups are left out (used when they hang in the air). */
export const airborne = { on: false };
const ell = (g: Ctx, x: number, y: number, rx: number, ry: number, col: string, rot = 0) => {
  if (airborne.on && col === "rgba(0,0,0,0.32)") return;
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fill();
};
const box = (g: Ctx, col: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

// ---------------------------------------------------------------- the distractions lying in the mazes

/** Draw a distraction where it lies; (x, y) is where it stands on the ground. */
export function drawPickup(g: Ctx, id: DistractionId, x: number, y: number, clock: number) {
  switch (id) {
    case "money":
      return drawSack(g, x, y, clock);
    case "lust":
      return drawDancer(g, x, y, clock);
    case "dopamine":
      return drawShots(g, x, y, clock);
    case "sloth":
      return drawSlothBot(g, x, y, clock);
    case "rage":
      return drawWhirl(g, x, y, clock);
  }
}

/** The 200 Yoxa coins: a small sack tied at the neck, with coins that have spilled out beside it. */
function drawSack(g: Ctx, x: number, y: number, clock: number) {
  const coin = (cx: number, cy: number, flat = 1) => {
    ell(g, cx, cy + 1, 3.6, 2 * flat, "#8a6414");
    ell(g, cx, cy, 3.6, 2 * flat, "#f0c040");
    box(g, "#ffe890", cx - 2, cy - 1, 2, 1);
  };
  ell(g, x + 3, y + 2, 14, 4.5, "rgba(0,0,0,0.32)");
  coin(x + 9, y - 0.5);
  coin(x + 14, y + 1);
  coin(x + 11, y + 2);
  coin(x + 11, y + 0.2);
  coin(x + 16, y - 1.5);
  coin(x + 6, y + 3);
  box(g, "#c89a20", x + 17, y - 5, 2, 6);
  box(g, "#ffe890", x + 17, y - 5, 1, 6);
  g.fillStyle = "#6a4a28";
  g.beginPath();
  g.moveTo(x - 3, y - 12);
  g.quadraticCurveTo(x - 10, y - 4, x - 7, y + 2);
  g.quadraticCurveTo(x - 1, y + 5, x + 5, y + 2);
  g.quadraticCurveTo(x + 8, y - 4, x + 1, y - 12);
  g.closePath();
  g.fill();
  g.fillStyle = "#8a6638";
  g.beginPath();
  g.moveTo(x - 3, y - 11);
  g.quadraticCurveTo(x - 8, y - 4, x - 6, y + 1);
  g.quadraticCurveTo(x - 4, y - 5, x - 1, y - 11);
  g.fill();
  box(g, "#7a5830", x - 5, y - 15, 9, 4);
  box(g, "#4a3018", x - 4, y - 15, 1, 3);
  box(g, "#4a3018", x - 1, y - 15, 1, 3);
  box(g, "#4a3018", x + 2, y - 15, 1, 3);
  box(g, "#d8c07a", x - 4, y - 11, 7, 1);
  box(g, "#e8c860", x - 3, y - 6, 4, 1);
  box(g, "#e8c860", x - 3, y - 3, 4, 1);
  box(g, "#e8c860", x - 3, y - 5, 1, 2);
  box(g, "#e8c860", x, y - 5, 1, 2);
  coin(x - 1, y - 16, 0.8);
  if (Math.sin(clock * 5) > 0.7) {
    box(g, "#fff", x + 12, y - 8, 1, 4);
    box(g, "#fff", x + 10.5, y - 6.5, 4, 1);
  }
}

/** A go-go dancer on a little lit stage: hip out, one hand on the hip, the other up in her hair, swaying to the music. */
function drawDancer(g: Ctx, x: number, y: number, clock: number) {
  const sw = Math.sin(clock * 4.2);
  const glow = 0.25 + Math.sin(clock * 4) * 0.1;
  ell(g, x, y + 1, 12, 4, "rgba(0,0,0,0.32)");
  ell(g, x, y, 11, 3.6, `rgba(255,90,170,${0.35 + glow})`);
  ell(g, x, y, 8, 2.6, `rgba(255,200,230,${0.3 + glow})`);
  const hip = sw * 2; // hips swing one way, shoulders the other
  const sh = -sw * 1.5;
  // Legs: one straight, one crossed in front, white go-go boots, long.
  box(g, "#e8b890", x - 2 + hip, y - 11, 2, 7);
  box(g, "#e8b890", x + 1 + hip * 0.4, y - 11, 2, 7);
  box(g, "#f6f6fa", x - 2.5 + hip, y - 6, 3, 6);
  box(g, "#f6f6fa", x + 0.5 + hip * 0.4, y - 6, 3, 6);
  box(g, "#bcc0cc", x - 2.5 + hip, y - 1, 3, 1);
  box(g, "#bcc0cc", x + 0.5 + hip * 0.4, y - 1, 3, 1);
  box(g, "#d8dce8", x - 2.5 + hip, y - 6, 3, 1);
  box(g, "#d8dce8", x + 0.5 + hip * 0.4, y - 6, 3, 1);
  // Short shorts in neon pink with a gold belt.
  box(g, "#ff2e9a", x - 4 + hip, y - 14, 8, 4);
  box(g, "#ffd04a", x - 4 + hip, y - 14, 8, 1);
  box(g, "#c01870", x - 4 + hip, y - 11, 8, 1);
  // Waist and a cropped sparkling top.
  box(g, "#e8b890", x - 3 + (hip + sh) / 2, y - 17, 6, 3);
  box(g, "#7a2ae0", x - 4 + sh, y - 22, 8, 5);
  box(g, "#b070ff", x - 3 + sh, y - 22, 3, 1);
  box(g, "#ffffff", x + 1 + sh, y - 20, 1, 1);
  // Arms: left hand on the hip, right arm up behind the head.
  box(g, "#e8b890", x - 7 + sh, y - 21, 2, 3);
  box(g, "#e8b890", x - 6 + (hip + sh) / 2, y - 18, 2, 3);
  box(g, "#e8b890", x + 4 + sh, y - 24, 2, 4);
  box(g, "#e8b890", x + 3 + sh, y - 28, 2, 4);
  // Head, tilted, with long wavy hair that follows the swing.
  const hx = x + sh * 1.2;
  box(g, "#e8b890", hx - 2, y - 28, 4, 5);
  box(g, "#e8b890", hx - 1, y - 23, 2, 1);
  box(g, "#5a1a14", hx - 3, y - 31, 7, 4);
  box(g, "#5a1a14", hx - 4, y - 28, 2, 7);
  box(g, "#5a1a14", hx + 2, y - 28, 2, 4);
  box(g, "#8a2a1e", hx - 3, y - 31, 3, 1);
  const flow = Math.round(sw * 2);
  box(g, "#5a1a14", hx - 5 + flow, y - 22, 2, 5);
  box(g, "#5a1a14", hx - 4 + flow, y - 18, 2, 3);
  // Face: lashes, eyes, red lips.
  box(g, "#2a0a14", hx - 1, y - 27, 1, 1);
  box(g, "#2a0a14", hx + 1, y - 27, 1, 1);
  box(g, "#ff2a4a", hx - 1, y - 24.5, 2, 1);
  // Sparkles drifting up.
  for (let i = 0; i < 5; i++) {
    const k = (clock * 0.7 + i * 0.2) % 1;
    box(g, i % 2 ? "#fff" : "#ffd0ec", x - 11 + i * 5 + Math.sin(clock * 3 + i) * 2, y - 6 - k * 26, 1, 1);
  }
}

/** Three shots of dopamine: shot glasses of glowing liquid, in three colours. */
function drawShots(g: Ctx, x: number, y: number, clock: number) {
  const pulse = 0.35 + Math.sin(clock * 4) * 0.12;
  ell(g, x, y - 5, 17, 11, `rgba(120,255,240,${pulse * 0.35})`);
  ell(g, x, y + 2, 15, 4.5, "rgba(0,0,0,0.32)");
  const cols = [
    ["#33ffe0", "#0a8a80"],
    ["#ff44d0", "#8a1a78"],
    ["#ffe040", "#8a7010"],
  ];
  for (let i = 0; i < 3; i++) {
    const gx = x - 10 + i * 10;
    const [hi, lo] = cols[i];
    // Glass, tapering to the base.
    g.fillStyle = "rgba(220,240,255,0.45)";
    g.beginPath();
    g.moveTo(gx - 3.5, y - 10);
    g.lineTo(gx + 3.5, y - 10);
    g.lineTo(gx + 2.5, y);
    g.lineTo(gx - 2.5, y);
    g.fill();
    g.fillStyle = lo;
    g.beginPath();
    g.moveTo(gx - 3, y - 7);
    g.lineTo(gx + 3, y - 7);
    g.lineTo(gx + 2.2, y - 1);
    g.lineTo(gx - 2.2, y - 1);
    g.fill();
    box(g, hi, gx - 3, y - 7, 6, 1.5);
    box(g, "#ffffff", gx - 2.5, y - 9.5, 1, 6);
    box(g, "rgba(255,255,255,0.7)", gx - 3.5, y - 10, 7, 1);
    // Bubbles rising from the liquid.
    const k = (clock * 0.9 + i * 0.33) % 1;
    box(g, hi, gx + Math.sin(clock * 5 + i) * 1.5, y - 8 - k * 12, 1, 1);
  }
  for (let i = 0; i < 5; i++) {
    const k = (clock * 0.6 + i * 0.2) % 1;
    box(g, "#fff", x - 14 + i * 7 + Math.sin(clock * 2 + i) * 2, y - 12 - k * 14, 1, 1);
  }
}

/** A sloth-bot: a little grey robot with a sloth's sleepy face, claws, and a snooze. */
function drawSlothBot(g: Ctx, x: number, y: number, clock: number) {
  const breathe = Math.round(Math.sin(clock * 1.5));
  ell(g, x, y + 1, 11, 3.5, "rgba(0,0,0,0.32)");
  // Treads.
  box(g, "#3a3e46", x - 8, y - 3, 6, 4);
  box(g, "#3a3e46", x + 2, y - 3, 6, 4);
  box(g, "#5a606c", x - 7, y - 2, 4, 1);
  box(g, "#5a606c", x + 3, y - 2, 4, 1);
  // Body.
  box(g, "#8a909c", x - 7, y - 12 + breathe, 14, 10);
  box(g, "#a8aebc", x - 7, y - 12 + breathe, 14, 2);
  box(g, "#5a606c", x - 7, y - 4 + breathe, 14, 2);
  box(g, "#e0a030", x - 3, y - 8 + breathe, 6, 2);
  // Long arms hanging, with claws.
  box(g, "#6a707c", x - 10, y - 11 + breathe, 3, 9);
  box(g, "#6a707c", x + 7, y - 11 + breathe, 3, 9);
  for (const cx of [x - 10, x + 7]) {
    box(g, "#d8d0b0", cx, y - 3, 1, 3);
    box(g, "#d8d0b0", cx + 1, y - 3, 1, 3);
    box(g, "#d8d0b0", cx + 2, y - 3, 1, 3);
  }
  // The head: a round sloth face with dark eye patches, dozing.
  ell(g, x, y - 17 + breathe, 7, 6, "#9a8a70");
  ell(g, x, y - 16 + breathe, 5.4, 4.6, "#d8c8a0");
  ell(g, x - 2.6, y - 17 + breathe, 2, 1.6, "#4a3a28", -0.4);
  ell(g, x + 2.6, y - 17 + breathe, 2, 1.6, "#4a3a28", 0.4);
  box(g, "#e8dcc0", x - 3.5, y - 17.5 + breathe, 2, 1);
  box(g, "#e8dcc0", x + 1.5, y - 17.5 + breathe, 2, 1);
  box(g, "#2a1a10", x - 1, y - 14.5 + breathe, 2, 1);
  box(g, "#8a909c", x, y - 24 + breathe, 1, 3);
  box(g, Math.sin(clock * 2) > 0 ? "#ff4040" : "#802020", x - 1, y - 25 + breathe, 3, 2);
  // Zzz.
  g.fillStyle = "#e8f0ff";
  g.font = "bold 6px sans-serif";
  const k = (clock * 0.5) % 1;
  g.fillText("z", x + 8, y - 22 - k * 7);
  g.fillText("z", x + 11, y - 27 - k * 7);
}

/** A grey tornado with white swirls and a furious face, its point on the ground: the spin of the tasmanian devil. */
function drawWhirl(g: Ctx, x: number, y: number, clock: number) {
  ell(g, x, y + 1, 9, 3, "rgba(0,0,0,0.32)");
  const N = 9;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1); // 0 at the point on the ground, 1 at the top
    const w = 1.5 + k * 11;
    const cy = y - 1 - k * 26;
    const off = Math.sin(clock * 8 + i * 0.8) * (0.6 + k * 2.2);
    ell(g, x + off, cy, w, 2.3, i % 2 ? "#6f7480" : "#8b909c");
    ell(g, x + off, cy - 0.7, w * 0.8, 1.2, i % 2 ? "#a4a9b4" : "#c0c4ce");
    // A white swirl streak running round the funnel.
    const ph = (clock * 5 + i * 1.3) % (Math.PI * 2);
    box(g, "#ffffff", x + off + Math.cos(ph) * w * 0.8, cy + Math.sin(ph) * 1.3, 3, 1);
  }
  // The face in the upper funnel.
  const fy = y - 20;
  box(g, "#f4f4f8", x - 5, fy, 4, 3);
  box(g, "#f4f4f8", x + 1, fy, 4, 3);
  box(g, "#e01808", x - 3, fy + 1, 2, 2);
  box(g, "#e01808", x + 1, fy + 1, 2, 2);
  g.strokeStyle = "#20242c";
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x - 6, fy - 1.5);
  g.lineTo(x - 1.5, fy + 1);
  g.moveTo(x + 6, fy - 1.5);
  g.lineTo(x + 1.5, fy + 1);
  g.stroke();
  box(g, "#20242c", x - 3, fy + 5, 7, 2);
  box(g, "#f4f4f8", x - 2, fy + 5, 1, 1);
  box(g, "#f4f4f8", x + 1, fy + 5, 1, 1);
  box(g, "#f4f4f8", x + 3, fy + 5, 1, 1);
  // Dust and bits thrown out round the point, and a whirl of dust at the top.
  for (let i = 0; i < 6; i++) {
    const a = clock * 6 + i * 1.05;
    box(g, i % 2 ? "#9a9ea8" : "#d8dbe2", x + Math.cos(a) * (5 + i), y - 1 + Math.sin(a) * 2, 2, 1);
  }
}

// ---------------------------------------------------------------- the balls

/** Which look the Lust "ball" has (0..4). */
export let LUST_VARIANT = 3;
export const setLustVariant = (v: number) => {
  LUST_VARIANT = v;
};

/**
 * The Lust "ball": a cartoon bust in a neon orange bra that hops along instead of rolling. Two soft masses meet at the
 * sternum (that makes the cleavage), shaded like skin, with the bra drawn over them. They squash on landing and
 * jiggle a beat behind the hop.
 */
function drawBounce(g: Ctx, x: number, y: number, R: number, roll: number) {
  const ph = Math.abs(Math.sin(roll / 6));
  const hop = ph * R * 0.9;
  const sq = 1 - 0.2 * Math.pow(1 - ph, 6);
  ell(g, x, y + 3, R * (1.1 - ph * 0.35), 3 * (1 - ph * 0.3), `rgba(0,0,0,${0.35 - ph * 0.15})`);
  const cy = y - R * 0.95 - hop;
  g.fillStyle = "rgba(255,140,30,0.16)";
  g.beginPath();
  g.ellipse(x, cy, R * 1.7, R * 1.0, 0, 0, Math.PI * 2);
  g.fill();
  // The motion: a beat behind the hop, the left and right a hair out of step with each other.
  const sway = Math.sin(roll / 6 + 1.1);
  bust(g, LUST_VARIANT, x, cy, R, sq, sway);
}

const NEON = { hi: "#ffb347", mid: "#ff7a00", lo: "#d94a00", edge: "#8a2a00" };

function bust(g: Ctx, variant: number, x: number, cy: number, R: number, sq: number, sway: number) {
  const W = R * 1.25;
  const H = R * 1.05;
  for (const s of [-1, 1]) {
    const j = sway * R * 0.14 * (s > 0 ? 1 : 0.7); // jiggle: vertical lag
    const dx = sway * R * 0.05 * s; // and a little sideways slosh
    const P = (u: number, v: number): [number, number] => [x + dx + s * u * W, cy + j + v * H * sq];
    const path = () => {
      g.beginPath();
      g.moveTo(...P(0, -0.5));
      g.bezierCurveTo(...P(0.3, -0.64), ...P(0.76, -0.62), ...P(0.98, -0.22));
      g.bezierCurveTo(...P(1.1, 0.0), ...P(1.08, 0.55), ...P(0.68, 0.74));
      g.bezierCurveTo(...P(0.4, 0.86), ...P(0.08, 0.7), ...P(0.0, 0.4));
      g.bezierCurveTo(...P(0.05, 0.2), ...P(0.04, -0.3), ...P(0, -0.5));
      g.closePath();
    };
    // Skin, lit from the upper outer side, darker at the rim and underneath.
    const [gx, gy] = P(0.5, -0.25);
    const grd = g.createRadialGradient(gx, gy, 1, gx, gy, W * 1.0);
    grd.addColorStop(0, "#ffe2c8");
    grd.addColorStop(0.55, "#f0b48c");
    grd.addColorStop(1, "#b4694a");
    g.fillStyle = grd;
    path();
    g.fill();
    g.save();
    path();
    g.clip();
    bra(g, variant, s, P, R);
    // The shadow in the underside and the inner curve of the cleavage.
    g.strokeStyle = "rgba(110,50,30,0.5)";
    g.lineWidth = Math.max(1, R * 0.16);
    g.beginPath();
    g.moveTo(...P(0.98, 0.35));
    g.bezierCurveTo(...P(0.9, 0.7), ...P(0.45, 0.85), ...P(0.05, 0.5));
    g.stroke();
    // The soft shadow where the two meet.
    const [ix0] = P(0, 0);
    const [ix1] = P(0.3, 0);
    const sg = g.createLinearGradient(ix0, 0, ix1, 0);
    sg.addColorStop(0, "rgba(110,50,30,0.55)");
    sg.addColorStop(1, "rgba(110,50,30,0)");
    g.fillStyle = sg;
    g.fillRect(Math.min(ix0, ix1) - 1, cy - H * 1.2, Math.abs(ix1 - ix0) + 2, H * 2.6);
    g.restore();
    g.strokeStyle = "rgba(100,40,20,0.55)";
    g.lineWidth = 1;
    path();
    g.stroke();
  }
  // Straps/ties that run over both sides, drawn last so they sit on the skin.
  g.strokeStyle = NEON.mid;
  g.lineCap = "round";
  g.lineWidth = Math.max(1.2, R * 0.16);
  const bx = (u: number, v: number, s: number) => [x + s * u * W, cy + v * H * sq] as const;
  if (variant === 0 || variant === 2) for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(...bx(0.8, 0.0, s));
    g.lineTo(...bx(0.62, -0.95, s));
    g.stroke();
  }
  if (variant === 4) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(...bx(0.9, -0.15, s));
      g.quadraticCurveTo(...bx(1.1, -0.6, s), ...bx(0.5, -1.0, s));
      g.stroke();
      g.beginPath();
      g.moveTo(...bx(0.98, 0.15, s));
      g.lineTo(...bx(1.25, 0.2, s));
      g.stroke();
    }
  }
  g.lineCap = "butt";
  // Little details at the centre.
  if (variant === 0 || variant === 2) {
    const [bx0, by0] = bx(0, variant === 0 ? 0.28 : 0.0, 1);
    box(g, NEON.hi, bx0 - R * 0.22, by0 - 1, R * 0.16, 2);
    box(g, NEON.hi, bx0 + R * 0.08, by0 - 1, R * 0.16, 2);
    box(g, NEON.lo, bx0 - 1, by0 - 1, 2, 3);
  }
  if (variant === 3) {
    const [rx, ry] = bx(0, 0.36, 1);
    g.strokeStyle = "#ffd24a";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(rx, ry, R * 0.14, 0, Math.PI * 2);
    g.stroke();
  }
}

/** The neon orange bra, drawn over one side (already clipped to the shape). P maps (u across, v down) to the picture. */
function bra(g: Ctx, variant: number, s: number, P: (u: number, v: number) => [number, number], R: number) {
  const fabric = (x0: number, y0: number, x1: number, y1: number) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, NEON.hi);
    gr.addColorStop(0.45, NEON.mid);
    gr.addColorStop(1, NEON.lo);
    return gr;
  };
  const shine = (u: number, v: number) => {
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.beginPath();
    const [cx, cy] = P(u, v);
    g.ellipse(cx, cy, R * 0.32, R * 0.13, -0.7 * s, 0, Math.PI * 2);
    g.fill();
  };
  g.lineWidth = 1;
  g.strokeStyle = NEON.edge;
  if (variant === 0) {
    // Classic moulded cup: smooth curved top edge, underband.
    g.beginPath();
    g.moveTo(...P(0.02, 0.0));
    g.bezierCurveTo(...P(0.3, -0.12), ...P(0.75, -0.2), ...P(1.12, -0.02));
    g.lineTo(...P(1.12, 0.95));
    g.lineTo(...P(0.02, 0.95));
    g.closePath();
    g.fillStyle = fabric(...P(0.2, -0.2), ...P(0.9, 0.8));
    g.fill();
    g.stroke();
    g.strokeStyle = NEON.lo;
    g.lineWidth = Math.max(1, R * 0.12);
    g.beginPath();
    g.moveTo(...P(0.02, 0.52));
    g.bezierCurveTo(...P(0.4, 0.62), ...P(0.8, 0.6), ...P(1.12, 0.45));
    g.stroke();
    shine(0.55, 0.12);
  } else if (variant === 1) {
    // Sports bra: a high round neckline, white trim, wide band.
    g.beginPath();
    g.moveTo(...P(0.02, -0.45));
    g.bezierCurveTo(...P(0.3, -0.3), ...P(0.7, -0.4), ...P(1.12, -0.55));
    g.lineTo(...P(1.12, 0.95));
    g.lineTo(...P(0.02, 0.95));
    g.closePath();
    g.fillStyle = fabric(...P(0.1, -0.4), ...P(0.9, 0.9));
    g.fill();
    g.stroke();
    g.strokeStyle = "#fff";
    g.lineWidth = Math.max(1, R * 0.1);
    g.beginPath();
    g.moveTo(...P(0.02, -0.4));
    g.bezierCurveTo(...P(0.3, -0.25), ...P(0.7, -0.35), ...P(1.12, -0.5));
    g.stroke();
    g.beginPath();
    g.moveTo(...P(0.02, 0.5));
    g.bezierCurveTo(...P(0.4, 0.6), ...P(0.8, 0.58), ...P(1.12, 0.45));
    g.stroke();
    shine(0.6, -0.05);
  } else if (variant === 2) {
    // Balconette: a low, straight-ish top edge with a scalloped lace trim.
    g.beginPath();
    g.moveTo(...P(0.02, 0.12));
    g.lineTo(...P(1.12, -0.18));
    g.lineTo(...P(1.12, 0.95));
    g.lineTo(...P(0.02, 0.95));
    g.closePath();
    g.fillStyle = fabric(...P(0.2, 0.0), ...P(0.9, 0.9));
    g.fill();
    g.stroke();
    g.fillStyle = "#fff0d8";
    for (let i = 0; i < 6; i++) {
      const u = 0.1 + i * 0.17;
      const [cx, cy] = P(u, 0.1 - (u * 0.27));
      g.beginPath();
      g.arc(cx, cy + R * 0.06, R * 0.11, 0, Math.PI);
      g.fill();
    }
    shine(0.55, 0.3);
  } else if (variant === 3) {
    // Plunge push-up: a diagonal top edge, deep V between, glossy.
    g.beginPath();
    g.moveTo(...P(0.02, 0.36));
    g.lineTo(...P(1.12, -0.35));
    g.lineTo(...P(1.12, 0.95));
    g.lineTo(...P(0.02, 0.95));
    g.closePath();
    g.fillStyle = fabric(...P(0.1, 0.0), ...P(1.0, 0.9));
    g.fill();
    g.stroke();
    shine(0.65, 0.18);
    g.fillStyle = "rgba(255,255,255,0.35)";
    const [cx, cy] = P(0.3, 0.55);
    g.fillRect(cx, cy, R * 0.25, 1);
  } else {
    // Halter triangle: a small triangle on each side, the rest bare.
    g.beginPath();
    g.moveTo(...P(0.05, 0.08));
    g.lineTo(...P(1.0, -0.2));
    g.lineTo(...P(0.5, 0.52));
    g.closePath();
    g.fillStyle = fabric(...P(0.1, -0.1), ...P(0.8, 0.5));
    g.fill();
    g.stroke();
    shine(0.55, 0.08);
  }
}

/** Draw a ball of this kind, standing on the ground at (x, y), with radius R, turned by `roll` pixels. */
export function drawBallOf(g: Ctx, kind: DistractionId, x: number, y: number, R: number, roll: number, clock: number) {
  if (kind === "lust") return drawBounce(g, x, y, R, roll);
  const bx = x;
  const by = y - R + 2;
  ell(g, x, y + 3, R * 0.9, 3, "rgba(0,0,0,0.35)");
  if (kind === "rage") drawFlames(g, bx, by, R, clock);
  g.save();
  g.beginPath();
  g.arc(bx, by, R, 0, Math.PI * 2);
  g.clip();
  const grad = g.createRadialGradient(bx - R * 0.33, by - R * 0.33, 1, bx, by, R);
  const stops: Record<DistractionId, [string, string, string]> = {
    money: ["#fff2a0", "#e0b030", "#7a5410"],
    lust: ["#ffd0e8", "#ff5aa8", "#7a1850"],
    dopamine: ["#ffffff", "#c0a0ff", "#402a80"],
    sloth: ["#c8d8a8", "#7a9060", "#2e3e22"],
    rage: ["#ffe080", "#e05020", "#401008"],
  };
  const [a, b, c] = stops[kind];
  grad.addColorStop(0, a);
  grad.addColorStop(0.5, b);
  grad.addColorStop(1, c);
  g.fillStyle = grad;
  g.fillRect(bx - R, by - R, R * 2, R * 2);
  if (kind === "money") bitcoin(g, bx, by, R, roll);
  else if (kind === "dopamine") swirl(g, bx, by, R, roll, clock);
  else if (kind === "rage") cracks(g, bx, by, R, roll);
  g.restore();
  if (kind === "sloth") slothWrap(g, bx, by, R, roll, clock);
  g.strokeStyle = "rgba(0,0,0,0.5)";
  g.lineWidth = 1;
  g.beginPath();
  g.arc(bx, by, R, 0, Math.PI * 2);
  g.stroke();
  if (kind === "dopamine") sparkles(g, bx, by, R, clock);
}

/** A gold coin with a bitcoin sign, set in the ball and turning edge-on and back as it rolls. */
function bitcoin(g: Ctx, bx: number, by: number, R: number, roll: number) {
  const spin = Math.cos(roll / 7);
  const tilt = Math.sin(roll / 11) * 0.35;
  g.save();
  g.translate(bx, by + 0.5);
  g.rotate(tilt);
  g.scale(Math.max(0.18, Math.abs(spin)), 1);
  const back = spin < 0;
  ell(g, 0, 0, R * 0.74, R * 0.74, "#6a4a08");
  ell(g, 0, 0, R * 0.66, R * 0.66, back ? "#d8a028" : "#f6cc48");
  g.strokeStyle = "#a87818";
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(0, 0, R * 0.54, 0, Math.PI * 2);
  g.stroke();
  const s2 = R / 9;
  g.strokeStyle = "#6a4a08";
  g.lineWidth = Math.max(1, 1.5 * s2);
  g.lineJoin = "round";
  if (back) g.scale(-1, 1);
  g.beginPath();
  g.moveTo(-2.4 * s2, -4 * s2);
  g.lineTo(-2.4 * s2, 4 * s2);
  g.moveTo(-2.4 * s2, -4 * s2);
  g.lineTo(1.4 * s2, -4 * s2);
  g.quadraticCurveTo(4 * s2, -3.8 * s2, 3.6 * s2, -1.8 * s2);
  g.quadraticCurveTo(3.2 * s2, -0.2 * s2, 1.2 * s2, -0.2 * s2);
  g.lineTo(-2.4 * s2, -0.2 * s2);
  g.moveTo(1.2 * s2, -0.2 * s2);
  g.quadraticCurveTo(4.6 * s2, 0, 4.2 * s2, 2.2 * s2);
  g.quadraticCurveTo(3.8 * s2, 4 * s2, 1.2 * s2, 4 * s2);
  g.lineTo(-2.4 * s2, 4 * s2);
  g.moveTo(-0.6 * s2, -5.8 * s2);
  g.lineTo(-0.6 * s2, -4 * s2);
  g.moveTo(1.4 * s2, -5.8 * s2);
  g.lineTo(1.4 * s2, -4 * s2);
  g.moveTo(-0.6 * s2, 4 * s2);
  g.lineTo(-0.6 * s2, 5.8 * s2);
  g.moveTo(1.4 * s2, 4 * s2);
  g.lineTo(1.4 * s2, 5.8 * s2);
  g.stroke();
  g.restore();
}

/** A shiny ball of swirling colours. */
function swirl(g: Ctx, bx: number, by: number, R: number, roll: number, clock: number) {
  const cols = ["#ff3a6a", "#ffb02a", "#ffee3a", "#3aee8a", "#3ab4ff", "#a45aff"];
  for (let i = 0; i < 6; i++) {
    const a = roll / 10 + (i / 6) * Math.PI * 2;
    g.strokeStyle = cols[(i + Math.floor(clock * 3)) % 6];
    g.lineWidth = R * 0.34;
    g.beginPath();
    g.arc(bx, by, R * (0.25 + (i % 3) * 0.25), a, a + 1.5);
    g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.7)";
  g.beginPath();
  g.ellipse(bx - R * 0.38, by - R * 0.42, R * 0.3, R * 0.17, -0.6, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(bx + R * 0.2, by + R * 0.45, 2, 2);
}

function sparkles(g: Ctx, bx: number, by: number, R: number, clock: number) {
  for (let i = 0; i < 4; i++) {
    const a = clock * 2.2 + i * 1.57;
    const sx = bx + Math.cos(a) * (R + 3);
    const sy = by + Math.sin(a) * (R + 2) * 0.8;
    const k = Math.sin(clock * 9 + i * 2) > 0;
    g.fillStyle = "#ffffff";
    g.fillRect(Math.round(sx), Math.round(sy) - (k ? 2 : 1), 1, k ? 5 : 3);
    g.fillRect(Math.round(sx) - (k ? 2 : 1), Math.round(sy), k ? 5 : 3, 1);
  }
}

/** A ball with a sloth wrapped round it: sleepy face on top, long arms and claws hugging it. */
function slothWrap(g: Ctx, bx: number, by: number, R: number, roll: number, clock: number) {
  const bob = Math.round(Math.sin(clock * 1.7));
  // Arms hugging round the sides.
  g.strokeStyle = "#8a7a60";
  g.lineWidth = 2.6;
  g.lineCap = "round";
  g.beginPath();
  g.arc(bx, by + 1, R * 0.92, Math.PI * 0.95, Math.PI * 0.2, true);
  g.stroke();
  g.beginPath();
  g.arc(bx, by + 1, R * 0.92, Math.PI * 0.05, Math.PI * 0.75);
  g.stroke();
  g.lineCap = "butt";
  // Claws.
  g.fillStyle = "#e8dcc0";
  for (const [cx, cy] of [[bx - R * 0.95, by + 4], [bx + R * 0.95, by + 3], [bx - R * 0.55, by + R * 0.8], [bx + R * 0.6, by + R * 0.78]]) g.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 2);
  // The body, curled over the top, and the face.
  ell(g, bx, by - R * 0.55 + bob, R * 0.78, R * 0.5, "#8a7a60");
  ell(g, bx, by - R * 0.45 + bob, R * 0.5, R * 0.36, "#d8c8a0");
  ell(g, bx - R * 0.22, by - R * 0.5 + bob, 2.2, 1.6, "#4a3a28", -0.4);
  ell(g, bx + R * 0.22, by - R * 0.5 + bob, 2.2, 1.6, "#4a3a28", 0.4);
  box(g, "#2a1a10", bx - 3, by - R * 0.5 + bob, 2, 1);
  box(g, "#2a1a10", bx + 1, by - R * 0.5 + bob, 2, 1);
  box(g, "#2a1a10", bx - 1, by - R * 0.32 + bob, 2, 1);
  // A fur streak, turning with the ball.
  g.strokeStyle = "rgba(60,48,30,0.6)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(bx - R * 0.6 + Math.sin(roll / 9) * 2, by - R * 0.15);
  g.lineTo(bx - R * 0.3 + Math.sin(roll / 9) * 2, by - R * 0.05);
  g.stroke();
}

/** Glowing cracks in a dark ball. */
function cracks(g: Ctx, bx: number, by: number, R: number, roll: number) {
  g.strokeStyle = "#ffd060";
  g.lineWidth = 1.2;
  const o = (roll / 9) % (Math.PI * 2);
  for (let i = 0; i < 4; i++) {
    const a = o + i * 1.6;
    g.beginPath();
    g.moveTo(bx + Math.cos(a) * R * 0.2, by + Math.sin(a) * R * 0.2);
    g.lineTo(bx + Math.cos(a + 0.3) * R * 0.55, by + Math.sin(a + 0.3) * R * 0.55);
    g.lineTo(bx + Math.cos(a - 0.1) * R * 0.95, by + Math.sin(a - 0.1) * R * 0.95);
    g.stroke();
  }
}

/** The flames that wrap a ball on fire, flickering upward and trailing a little. */
function drawFlames(g: Ctx, bx: number, by: number, R: number, clock: number) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + (i / 8) * Math.PI * 0.9;
    const fl = 0.7 + Math.sin(clock * 14 + i * 1.7) * 0.3;
    const len = R * (0.9 + 0.6 * fl);
    const sx = bx + Math.cos(a) * R * 0.85;
    const sy = by + Math.sin(a) * R * 0.85;
    g.fillStyle = "rgba(255,80,10,0.85)";
    g.beginPath();
    g.moveTo(sx - 2.5, sy);
    g.quadraticCurveTo(sx + Math.sin(clock * 9 + i) * 2, sy - len * 0.6, sx + Math.cos(a) * 1.5, sy - len);
    g.quadraticCurveTo(sx + Math.sin(clock * 9 + i) * 2 + 1, sy - len * 0.5, sx + 2.5, sy);
    g.fill();
    g.fillStyle = "rgba(255,210,70,0.9)";
    g.beginPath();
    g.moveTo(sx - 1.2, sy);
    g.quadraticCurveTo(sx, sy - len * 0.35, sx + 0.2, sy - len * 0.6);
    g.quadraticCurveTo(sx + 0.8, sy - len * 0.3, sx + 1.2, sy);
    g.fill();
  }
  for (let i = 0; i < 5; i++) {
    const k = (clock * 1.3 + i * 0.2) % 1;
    box(g, "#ffb040", bx + (i - 2) * 4 + Math.sin(clock * 6 + i) * 2, by - R - k * 14, 1, 1);
  }
}
