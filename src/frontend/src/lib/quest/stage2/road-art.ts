import { COLS, GOAL_ROW, LANE_ROWS, MEDIAN_ROW, ROWS, START_ROW, type RoadState, type Vehicle, parcelBox, vehicleX } from "./road";
import { GY, hero, jelly } from "./slime-art";

/** Drawing of the road crossing (level 3.1): a top-down view at dusk. */
export const CELL = 48;
export const RW = COLS * CELL;
export const RH = ROWS * CELL;

/** Canvas y of the top of a row; row 0 is at the bottom. */
const rowTop = (row: number) => (ROWS - 1 - row) * CELL;

const COLOURS: Record<Vehicle["kind"], string[]> = {
  car: ["#d94a3a", "#3a7bd9", "#e8c43a", "#4aa86a"],
  bus: ["#e8892a"],
  bike: ["#8a4ad9"],
  truck: ["#cfd3d6"],
};
const pick = (v: Vehicle) => COLOURS[v.kind][v.id % COLOURS[v.kind].length];

function sign(c: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string) {
  c.fillStyle = "#3a3a3a";
  c.fillRect(x - 1, y + 8, 3, 12);
  c.fillStyle = bg;
  c.fillRect(x - 24, y - 10, 48, 20);
  c.strokeStyle = "#fff";
  c.lineWidth = 2;
  c.strokeRect(x - 22, y - 8, 44, 16);
  c.fillStyle = "#fff";
  c.font = "bold 12px sans-serif";
  c.textAlign = "center";
  c.fillText(text, x, y + 4);
}

function lamp(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const g = c.createRadialGradient(x, y, 2, x, y, 58);
  g.addColorStop(0, "rgba(255,220,120,.55)");
  g.addColorStop(1, "rgba(255,220,120,0)");
  c.fillStyle = g;
  c.fillRect(x - 60, y - 60, 120, 120);
  c.fillStyle = "#444";
  c.fillRect(x - 2, y - 2, 4, 4);
  c.fillStyle = Math.floor(t / 40) % 29 === 0 ? "#ffe9a6" : "#fff2c0";
  c.beginPath();
  c.arc(x, y, 5, 0, Math.PI * 2);
  c.fill();
}

function road(c: CanvasRenderingContext2D, t: number) {
  // Verges: the pavement where the player starts and the far pavement.
  for (const row of [START_ROW, GOAL_ROW]) {
    const y = rowTop(row);
    c.fillStyle = "#6c6a66";
    c.fillRect(0, y, RW, CELL);
    c.fillStyle = "#7b7974";
    for (let i = 0; i < COLS; i++) c.fillRect(i * CELL + 2, y + 2, CELL - 4, CELL - 4);
  }
  // Median: grass, flowers.
  const my = rowTop(MEDIAN_ROW);
  c.fillStyle = "#2f6b3a";
  c.fillRect(0, my, RW, CELL);
  c.fillStyle = "#3d8a49";
  for (let i = 0; i < 40; i++) c.fillRect((i * 53) % RW, my + ((i * 29) % (CELL - 4)), 3, 3);
  c.fillStyle = "#f0e070";
  for (let i = 0; i < 9; i++) c.fillRect(i * CELL + 10 + (i % 3) * 9, my + 10 + (i % 2) * 14, 4, 4);
  // Lanes.
  for (const row of LANE_ROWS) {
    const y = rowTop(row);
    c.fillStyle = "#33363b";
    c.fillRect(0, y, RW, CELL);
  }
}

function markings(c: CanvasRenderingContext2D) {
  c.fillStyle = "#c9c9a8";
  for (const row of [1, 4, 5]) {
    const y = rowTop(row);
    for (let x = 6; x < RW; x += 32) c.fillRect(x, y + CELL - 2, 18, 3);
  }
  c.fillStyle = "#e8e8e8";
  // Zebra crossing on the start and goal edge of the traffic.
  for (const row of [1, 6]) {
    const y = rowTop(row);
    c.globalAlpha = 0.18;
    for (let x = 8; x < RW; x += 18) c.fillRect(x, y, 9, CELL);
    c.globalAlpha = 1;
  }
}

function vehicle(c: CanvasRenderingContext2D, v: Vehicle, x: number, dir: 1 | -1, y: number) {
  const w = v.len * CELL;
  const h = CELL - 14;
  const x0 = x * CELL;
  const y0 = y + 7;
  const col = pick(v);
  c.save();
  // Shadow.
  c.fillStyle = "rgba(0,0,0,.35)";
  c.fillRect(x0 + 2, y0 + 3, w, h);
  c.lineWidth = 2;
  c.strokeStyle = "#111";
  if (v.kind === "bike") {
    c.fillStyle = "#222";
    c.fillRect(x0 + 4, y0 + h / 2 - 3, w - 8, 6);
    c.fillStyle = col;
    c.fillRect(x0 + w * 0.3, y0 + h / 2 - 5, w * 0.4, 10);
    c.fillStyle = "#f1c9a0";
    c.beginPath();
    c.arc(x0 + w / 2, y0 + h / 2, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#222";
    c.beginPath();
    c.arc(x0 + w / 2, y0 + h / 2, 5, Math.PI, 0);
    c.fill();
  } else {
    c.fillStyle = col;
    c.fillRect(x0, y0, w, h);
    c.strokeRect(x0, y0, w, h);
    c.fillStyle = "rgba(160,215,255,.9)";
    if (v.kind === "car") {
      const wx = dir > 0 ? x0 + w * 0.55 : x0 + w * 0.1;
      c.fillRect(wx, y0 + 4, w * 0.35, h - 8);
    } else if (v.kind === "bus") {
      for (let i = 0; i < 5; i++) c.fillRect(x0 + 8 + i * ((w - 16) / 5), y0 + 4, (w - 16) / 5 - 4, h - 8);
    } else {
      // Truck: a cab at the front and a box behind.
      const cab = 0.8 * CELL;
      const cx = dir > 0 ? x0 + w - cab : x0;
      c.fillStyle = "#c0392b";
      c.fillRect(cx, y0, cab, h);
      c.strokeRect(cx, y0, cab, h);
      c.fillStyle = "rgba(160,215,255,.9)";
      c.fillRect(dir > 0 ? cx + cab - 14 : cx + 4, y0 + 4, 10, h - 8);
    }
  }
  c.restore();
}

function headlights(c: CanvasRenderingContext2D, v: Vehicle, x: number, dir: 1 | -1, y: number) {
  const w = v.len * CELL;
  const fx = (dir > 0 ? x * CELL + w : x * CELL);
  const cy = y + CELL / 2;
  const reach = 70;
  const g = c.createLinearGradient(fx, 0, fx + dir * reach, 0);
  g.addColorStop(0, "rgba(255,246,190,.5)");
  g.addColorStop(1, "rgba(255,246,190,0)");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(fx, cy - 6);
  c.lineTo(fx + dir * reach, cy - 22);
  c.lineTo(fx + dir * reach, cy + 22);
  c.lineTo(fx, cy + 6);
  c.closePath();
  c.fill();
}

function parcel(c: CanvasRenderingContext2D, lo: number, hi: number, y: number, dir: 1 | -1, vx: number, t: number) {
  const cx = ((lo + hi) / 2) * CELL;
  const cy = y + CELL / 2 + Math.sin(t / 3) * 2;
  // The tow string.
  c.strokeStyle = "#ddd";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(dir > 0 ? vx * CELL : vx * CELL, y + CELL / 2);
  c.lineTo(cx, cy);
  c.stroke();
  const g = c.createRadialGradient(cx, cy, 1, cx, cy, 22);
  g.addColorStop(0, "rgba(255,246,160,.85)");
  g.addColorStop(1, "rgba(255,246,160,0)");
  c.fillStyle = g;
  c.fillRect(cx - 24, cy - 24, 48, 48);
  c.fillStyle = "#a86a2a";
  c.fillRect(cx - 8, cy - 8, 16, 16);
  c.strokeStyle = "#ffe066";
  c.lineWidth = 2;
  c.strokeRect(cx - 8, cy - 8, 16, 16);
  c.fillStyle = "#ffe066";
  c.fillRect(cx - 1, cy - 8, 3, 16);
  c.fillRect(cx - 8, cy - 1, 16, 3);
  // Sparkles: this parcel holds a spell.
  c.fillStyle = "#fff6a0";
  for (let i = 0; i < 3; i++) {
    const a = t / 4 + i * 2.1;
    c.fillRect(cx + Math.cos(a) * 15, cy + Math.sin(a) * 13 - 1, 3, 3);
  }
}

/** One frame of the crossing. `vx`, `vy` are the player's drawn position (squares). */
export function drawRoad(c: CanvasRenderingContext2D, s: RoadState, vx: number, vy: number, tick: number): void {
  c.imageSmoothingEnabled = false;
  road(c, tick);
  markings(c);
  // Vehicles, lights and parcels.
  for (const l of s.lanes) {
    const y = rowTop(l.row);
    for (const v of l.vehicles) {
      const x = vehicleX(l, v, s.t);
      if (x > COLS + 0.5 || x + v.len < -0.5) {
        if (!(v.parcel && !v.taken)) continue;
      }
      if (v.parcel && !v.taken) {
        const [lo, hi] = parcelBox(l, v, x);
        parcel(c, lo, hi, y, l.dir, l.dir > 0 ? x : x + v.len, tick);
      }
      vehicle(c, v, x, l.dir, y);
    }
  }
  // The player: seen from above, with a little hop.
  const px = (vx + 0.5) * CELL;
  const py = (ROWS - 1 - vy + 0.5) * CELL;
  const lift = Math.sin(Math.min(1, ((s.t - s.hopAt) / 110)) * Math.PI) * 7;
  const hit = s.phase === "hit";
  c.save();
  c.translate(px, py - lift);
  c.scale(1.3, 1.3);
  c.fillStyle = "rgba(0,0,0,.35)";
  c.beginPath();
  c.ellipse(0, lift + 3, 11, 6, 0, 0, Math.PI * 2);
  c.fill();
  if (hit) c.rotate(Math.sin(s.pt / 40) * 0.6);
  // Seen from above: blue shoulders and arms, a head with dark hair, and the toes of his boots.
  c.strokeStyle = "#15161c";
  c.lineWidth = 2;
  c.fillStyle = "#6a4424";
  c.fillRect(-5, -9, 4, 3);
  c.fillRect(1, -9, 4, 3);
  c.fillStyle = "#2b6cc4";
  c.beginPath();
  c.ellipse(0, 1, 9, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#4a8ae0";
  c.fillRect(-6, -1, 12, 2);
  c.fillStyle = "#f1c9a0";
  c.fillRect(-11, 0, 3, 3);
  c.fillRect(8, 0, 3, 3);
  c.beginPath();
  c.arc(0, 1, 5.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#4a2e18";
  c.beginPath();
  c.arc(0, 2, 5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f1c9a0";
  c.beginPath();
  c.arc(0, -1, 3, Math.PI * 0.1, Math.PI * 0.9);
  c.fill();
  c.restore();
  // Signs with traffic words.
  sign(c, 36, rowTop(START_ROW) + 14, "WAIT", "#b3261e");
  sign(c, RW - 36, rowTop(START_ROW) + 14, "CAREFUL", "#d98a1e");
  sign(c, 36, rowTop(MEDIAN_ROW) + 22, "SLOW", "#1e6bb3");
  sign(c, RW - 36, rowTop(GOAL_ROW) + 14, "GO", "#2a8a3a");
  // Dusk: darken, then bring back the light where there is some.
  c.fillStyle = "rgba(14,16,48,.45)";
  c.fillRect(0, 0, RW, RH);
  c.globalCompositeOperation = "lighter";
  for (const l of s.lanes) {
    const y = rowTop(l.row);
    for (const v of l.vehicles) {
      const x = vehicleX(l, v, s.t);
      if (x > COLS + 1.5 || x + v.len < -1.5) continue;
      headlights(c, v, x, l.dir, y);
    }
  }
  c.globalCompositeOperation = "source-over";
  for (const row of [START_ROW, MEDIAN_ROW, GOAL_ROW]) {
    lamp(c, 14, rowTop(row) + 10, tick);
    lamp(c, RW / 2, rowTop(row) + 38, tick);
  }
  // Hit flash.
  if (s.phase === "hit") {
    c.fillStyle = `rgba(220,30,30,${0.35 * (1 - s.pt / 900)})`;
    c.fillRect(0, 0, RW, RH);
  }
}

/** The slime puddle by the roadside, telling the player about the balloon. t = frame. */
export function drawRoadIntro(c: CanvasRenderingContext2D, t: number): void {
  c.imageSmoothingEnabled = false;
  const W = 480;
  const H = 270;
  const sky = c.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, "#1b1e4a");
  sky.addColorStop(1, "#e08a5a");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, 150);
  // City skyline far away.
  c.fillStyle = "#2a2540";
  for (let i = 0; i < 14; i++) c.fillRect(i * 36, 100 - ((i * 37) % 40), 28, 60);
  c.fillStyle = "#ffe9a6";
  for (let i = 0; i < 40; i++) c.fillRect((i * 47) % W, 80 + ((i * 29) % 60), 3, 3);
  // Pavement and the road beyond.
  c.fillStyle = "#6c6a66";
  c.fillRect(0, 150, W, H - 150);
  c.fillStyle = "#33363b";
  c.fillRect(0, 150, W, 50);
  c.fillStyle = "#c9c9a8";
  for (let x = 10; x < W; x += 50) c.fillRect(x, 174, 26, 4);
  // A truck whooshing by.
  const tx = ((t * 14) % (W + 200)) - 140;
  c.fillStyle = "#cfd3d6";
  c.fillRect(tx, 156, 100, 32);
  c.fillStyle = "#c0392b";
  c.fillRect(tx + 100, 160, 30, 28);
  c.fillStyle = "rgba(255,246,190,.5)";
  c.fillRect(tx + 130, 168, 40, 12);
  // Street lamp.
  c.fillStyle = "#444";
  c.fillRect(402, 90, 4, 112);
  const g = c.createRadialGradient(404, 90, 2, 404, 90, 90);
  g.addColorStop(0, "rgba(255,220,120,.6)");
  g.addColorStop(1, "rgba(255,220,120,0)");
  c.fillStyle = g;
  c.fillRect(310, 0, 190, 190);
  // The slime, dried out a bit, on the pavement.
  c.fillStyle = "#58e05a";
  c.beginPath();
  c.ellipse(310, GY + 2, 44, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(310, GY);
  c.scale(-1, 1);
  jelly(c, 0, -30 - Math.abs(Math.sin(t / 4)) * 2, 38, (Math.sin(t / 2.5) + 1) / 3 + 0.3, t, 0.8);
  c.restore();
  hero(c, 110, GY + 8, 4, "stand", t);
  // A thought of a balloon.
  const bx = 400;
  const by = 40 + Math.sin(t / 6) * 3;
  c.fillStyle = "rgba(255,255,255,.2)";
  c.beginPath();
  c.arc(bx, by, 26, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#e8553a";
  c.beginPath();
  c.arc(bx, by - 4, 14, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#a86a2a";
  c.fillRect(bx - 4, by + 12, 8, 6);
}
