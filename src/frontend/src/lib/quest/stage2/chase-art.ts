import {
  CHANNEL_HALF,
  D_TOTAL,
  RUN_MS,
  TRUCK_CRASH_AT,
  type ChaseState,
  type Debris,
  halfWidth,
  truckD,
} from "./chase";

/** Drawing of the motorbike chase (level 2.1) on a 480 x 270 canvas. */
export const W = 480;
export const H = 270;
export const CY = 150;
const PPM = 12; // pixels per metre along the channel
export const PPU = 70; // pixels per lateral unit
const BX = 150; // the bike's fixed column

function wallColor(x: number, d: number): string {
  return (Math.floor((d + (x - BX) / PPM) / 6) & 1) === 0 ? "#5d625f" : "#555a57";
}

let tickGlobal = 0;

/** A popped fish flopping on the concrete, with a puddle and sparkles. */
function drawFish(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  if (x < -30 || x > W + 30) return;
  const flop = Math.sin(t / 2 + x) * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.4, 1.4);
  ctx.fillStyle = "rgba(90,160,220,.45)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(flop - 0.15);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#0c2a48";
  ctx.fillStyle = "#4fb0e8";
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(-22, -9);
  ctx.lineTo(-22, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c8ecff";
  ctx.beginPath();
  ctx.ellipse(1, 3, 10, 3.5, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#ffe066";
  ctx.beginPath();
  ctx.moveTo(-3, -7);
  ctx.lineTo(3, -13);
  ctx.lineTo(6, -6);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(8, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.fillRect(8, -3, 2, 3);
  ctx.restore();
  // Magic sparkles: this fish holds a spell.
  ctx.fillStyle = "#fff6a0";
  for (let i = 0; i < 3; i++) {
    const a = t / 4 + i * 2.1;
    ctx.fillRect(x + Math.cos(a) * 20 - 1, y - 14 + Math.sin(a) * 8 - 1, 3, 3);
  }
}

function drawDebris(ctx: CanvasRenderingContext2D, o: Debris, d: number) {
  if (o.kind === "fish") {
    if (o.hit) return;
    drawFish(ctx, BX + (o.d - d) * PPM, CY + o.y * PPU, tickGlobal);
    return;
  }
  const x = BX + (o.d - d) * PPM;
  const y = CY + o.y * PPU;
  const w = o.w * PPU;
  const l = o.len * PPM;
  if (x < -40 || x > W + 40) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#1a1612";
  if (o.kind === "crate") {
    ctx.fillStyle = "#a9753a";
    ctx.fillRect(-l / 2, -w / 2, l, w);
    ctx.strokeRect(-l / 2, -w / 2, l, w);
    ctx.beginPath();
    ctx.moveTo(-l / 2, -w / 2);
    ctx.lineTo(l / 2, w / 2);
    ctx.moveTo(l / 2, -w / 2);
    ctx.lineTo(-l / 2, w / 2);
    ctx.stroke();
  } else if (o.kind === "barrel") {
    ctx.fillStyle = "#b83a2e";
    ctx.beginPath();
    ctx.ellipse(0, 0, l / 2, w / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#5a1812";
    ctx.beginPath();
    ctx.ellipse(0, 0, l / 4, w / 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (o.kind === "tyre") {
    ctx.fillStyle = "#1c1c1c";
    ctx.beginPath();
    ctx.ellipse(0, 0, l / 2, w / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a4a4a";
    ctx.beginPath();
    ctx.ellipse(0, 0, l / 5, w / 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.kind === "pipe") {
    ctx.fillStyle = "#8b8f90";
    ctx.fillRect(-l / 2, -w / 2, l, w);
    ctx.strokeRect(-l / 2, -w / 2, l, w);
    ctx.fillStyle = "#6a6e6f";
    ctx.fillRect(-l / 2, -w / 2, l, w * 0.3);
    ctx.fillStyle = "#3a3d3e";
    ctx.fillRect(l / 2 - 5, -w / 2, 5, w);
  } else {
    ctx.strokeStyle = "#9aa0a3";
    ctx.strokeRect(-l / 2, -w / 2, l, w);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-l / 2 + (i * l) / 4, -w / 2);
      ctx.lineTo(-l / 2 + (i * l) / 4, w / 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-l / 2, 0);
    ctx.lineTo(l / 2, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSlime(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, mouth: number, t: number) {
  ctx.fillStyle = "#58e05a";
  ctx.strokeStyle = "#1c6b22";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.15, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Glossy highlight.
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.4, y - r * 0.5, r * 0.3, r * 0.15, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Angry yellow slit eyes.
  ctx.fillStyle = "#fff36b";
  ctx.strokeStyle = "#1c1c1c";
  ctx.lineWidth = 2;
  for (const dx of [0.25, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(x + r * dx, y - r * 0.2, r * 0.2, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1c1c1c";
    ctx.fillRect(x + r * dx - 1, y - r * 0.38, 2, r * 0.36);
    ctx.fillStyle = "#fff36b";
  }
  ctx.strokeStyle = "#1c6b22";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.0, y - r * 0.55);
  ctx.lineTo(x + r * 0.45, y - r * 0.38);
  ctx.moveTo(x + r * 0.95, y - r * 0.55);
  ctx.lineTo(x + r * 0.5, y - r * 0.38);
  ctx.stroke();
  // A wide, jagged mouth that opens as the truck closes in.
  const open = r * (0.12 + 0.3 * mouth) + Math.sin(t / 3) * 1.5;
  ctx.fillStyle = "#14320f";
  ctx.beginPath();
  ctx.ellipse(x + r * 0.45, y + r * 0.4, r * 0.55, Math.max(2, open), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9f7d8";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + r * 0.45 + i * r * 0.2 - 3, y + r * 0.4 - open + 1);
    ctx.lineTo(x + r * 0.45 + i * r * 0.2 + 3, y + r * 0.4 - open + 1);
    ctx.lineTo(x + r * 0.45 + i * r * 0.2, y + r * 0.4 - open + 7);
    ctx.fill();
  }
}

function drawTruck(ctx: CanvasRenderingContext2D, s: ChaseState, ty: number, t: number) {
  const x = BX + (truckD(s) - s.d) * PPM;
  const y = CY + ty * PPU;
  if (x < -140 || x > W + 40) {
    // Off screen behind: only the glow of its headlights.
    return;
  }
  const crashed = s.phase === "crash" || s.phase === "won";
  const shake = crashed && s.t < 500 ? Math.sin(s.t) * 2 : 0;
  ctx.save();
  ctx.translate(x + shake, y);
  // Headlight beams.
  ctx.fillStyle = "rgba(255,240,150,0.25)";
  ctx.beginPath();
  ctx.moveTo(38, -18);
  ctx.lineTo(150, -48);
  ctx.lineTo(150, 48);
  ctx.lineTo(38, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#101418";
  // Cargo bed.
  ctx.fillStyle = "#8a4a2a";
  ctx.fillRect(-82, -34, 78, 68);
  ctx.strokeRect(-82, -34, 78, 68);
  ctx.strokeStyle = "#5a2e18";
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-82 + i * 15.6, -34);
    ctx.lineTo(-82 + i * 15.6, 34);
    ctx.stroke();
  }
  // Cab.
  ctx.strokeStyle = "#101418";
  ctx.fillStyle = "#26466e";
  ctx.fillRect(-4, -32, 46, 64);
  ctx.strokeRect(-4, -32, 46, 64);
  ctx.fillStyle = "#a9d4f0";
  ctx.fillRect(28, -26, 10, 52);
  ctx.fillStyle = "#fff6a0";
  ctx.fillRect(40, -30, 4, 8);
  ctx.fillRect(40, 22, 4, 8);
  // Wheels.
  ctx.fillStyle = "#0e0e0e";
  for (const wx of [-66, 8, 24]) {
    ctx.fillRect(wx - 9, -38, 18, 6);
    ctx.fillRect(wx - 9, 32, 18, 6);
  }
  // The slime in the cab: a big green blob with a scary face, and a tentacle on the wheel.
  const close = Math.max(0, Math.min(1, 1 - (s.gap - 2) / 14));
  ctx.strokeStyle = "#2fbf37";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, 10);
  ctx.quadraticCurveTo(26 + Math.sin(t / 4) * 4, 24, 34, 6);
  ctx.stroke();
  drawSlime(ctx, 12, 0, 22, close, t);
  // Dripping goo.
  ctx.fillStyle = "#58e05a";
  for (let i = 0; i < 3; i++) {
    const dy = ((t * 1.5 + i * 9) % 20);
    ctx.fillRect(-20 - i * 18, 34 + dy, 3, 5);
  }
  ctx.restore();
}

export function drawChase(ctx: CanvasRenderingContext2D, s: ChaseState, ty: number, tick: number) {
  tickGlobal = tick;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#171a19";
  ctx.fillRect(0, 0, W, H);
  // Concrete walls, floor, water streaks.
  const shake = s.phase === "crash" && s.t < 700 ? Math.round(Math.sin(s.t / 20) * 3) : 0;
  ctx.save();
  ctx.translate(shake, 0);
  for (let x = 0; x < W; x += 4) {
    const dw = s.d + (x - BX) / PPM;
    const hw = halfWidth(dw);
    const top = CY - hw * PPU;
    const bot = CY + hw * PPU;
    ctx.fillStyle = dw > TUNNEL_START_DRAW ? "#3a3d3c" : wallColor(x, s.d);
    ctx.fillRect(x, 0, 4, top);
    ctx.fillRect(x, bot, 4, H - bot);
    ctx.fillStyle = "#6a6f6b";
    ctx.fillRect(x, top - 4, 4, 4);
    ctx.fillRect(x, bot, 4, 4);
    ctx.fillStyle = dw > D_TOTAL - 4 ? "#fff6c8" : (Math.floor(dw / 6) & 1) === 0 ? "#454a47" : "#41463f";
    ctx.fillRect(x, top, 4, bot - top);
  }
  // Water streaks sliding by.
  ctx.fillStyle = "rgba(120,160,120,0.35)";
  for (let i = 0; i < 18; i++) {
    const wx = (((i * 97 - s.d * PPM * 1.0) % (W + 60)) + W + 60) % (W + 60) - 30;
    const wy = CY + (((i * 37) % 120) - 60);
    if (Math.abs(wy - CY) < halfWidth(s.d + (wx - BX) / PPM) * PPU - 4) ctx.fillRect(wx, wy, 26, 2);
  }
  // Hazard stripes where the tunnel begins to narrow.
  {
    const x0 = BX + (TUNNEL_START_DRAW - s.d) * PPM;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#111" : "#f2c200";
      ctx.fillRect(x0 + i * 6, CY - CHANNEL_HALF * PPU, 6, 6);
      ctx.fillRect(x0 + i * 6, CY + CHANNEL_HALF * PPU - 6, 6, 6);
    }
  }
  for (const o of s.debris) drawDebris(ctx, o, s.d);
  drawTruck(ctx, s, ty, tick);
  // The bike and rider (seen from above), or the player running to it.
  const by = CY + s.y * PPU;
  if (s.phase === "run") {
    const k = Math.min(1, s.t / RUN_MS);
    const px = 20 + (BX - 20) * k;
    const bob = Math.floor(tick / 2) % 2 ? 0 : -2;
    const u = 2;
    const ox = px - 6 * u;
    const oy = CY - 15 * u + 40 + bob;
    const rect = (a: number, b: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(ox + a * u, oy + b * u, w * u, h * u);
    };
    rect(1, 0, 10, 14, "#ffffff");
    rect(3, 1, 6, 5, "#f1c9a0");
    rect(3, 0, 6, 2, "#2a2a2a");
    rect(4, 3, 1, 1, "#222");
    rect(7, 3, 1, 1, "#222");
    rect(3, 6, 6, 5, "#2b6cc4");
    rect(3, 11, 2, 3, "#3a3040");
    rect(7, 11, 2, 3, "#3a3040");
    drawBike(ctx, BX, CY + 40 + 14, false, tick);
  } else {
    drawBike(ctx, BX, by, s.slowT > 0, tick);
  }
  // Slime splash on the tunnel mouth when the truck crashes.
  if (s.phase === "crash" || s.phase === "won") {
    const x = BX + (TRUCK_CRASH_AT - s.d) * PPM + 40;
    ctx.fillStyle = "#58e05a";
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = Math.min(70, s.t / 14) * (0.5 + ((i * 7) % 5) / 5);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r, CY + Math.sin(a) * r * 0.8, 5 - (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff36b";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    if (s.t < 1500) ctx.fillText("CRASH!", x - 40, CY - 60);
  }
  ctx.restore();
  // The headlights of the truck glow at the left edge while it is still far back.
  if (s.phase !== "crash" && s.phase !== "won") {
    const near = Math.max(0, 1 - (s.gap - 4) / 12);
    const g = ctx.createLinearGradient(0, 0, 80, 0);
    g.addColorStop(0, `rgba(255,240,150,${0.15 + 0.5 * near})`);
    g.addColorStop(1, "rgba(255,240,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, CY - 60, 80, 120);
  }
  // Heads-up display.
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(8, 8, 150, 12);
  ctx.fillStyle = "#59d36a";
  ctx.fillRect(9, 9, 148 * Math.min(1, s.d / D_TOTAL), 10);
  ctx.fillStyle = "#fff";
  ctx.font = "10px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Outfall", 164, 18);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(W - 158, 8, 150, 12);
  ctx.fillStyle = s.gap < 5 ? "#ff5a4a" : "#f2c200";
  ctx.fillRect(W - 157, 9, 148 * Math.max(0, Math.min(1, 1 - s.gap / 26)), 10);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "right";
  ctx.fillText("Truck behind you", W - 164, 18);
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fdcff";
  ctx.fillText(`Fish: ${s.fish}`, 10, 34);
}

const TUNNEL_START_DRAW = 360;

export function drawBike(ctx: CanvasRenderingContext2D, x: number, y: number, slowed: boolean, tick: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#0b0b0b";
  // Wheels.
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(-16, -3, 9, 6);
  ctx.fillRect(8, -3, 9, 6);
  // Frame and tank.
  ctx.fillStyle = slowed && Math.floor(tick / 2) % 2 ? "#ff5a4a" : "#c0392b";
  ctx.fillRect(-9, -4, 20, 8);
  ctx.strokeRect(-9, -4, 20, 8);
  // Rider: the player seen from above (blue robe, dark hair).
  ctx.fillStyle = "#2b6cc4";
  ctx.fillRect(-7, -8, 9, 16);
  ctx.strokeRect(-7, -8, 9, 16);
  ctx.fillStyle = "#f1c9a0";
  ctx.beginPath();
  ctx.arc(1, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2a2a";
  ctx.beginPath();
  ctx.arc(-1, 0, 4.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fill();
  // Handlebar.
  ctx.fillStyle = "#cfcfcf";
  ctx.fillRect(10, -9, 2, 18);
  if (slowed) {
    ctx.fillStyle = "rgba(200,200,200,0.6)";
    for (let i = 0; i < 3; i++) ctx.fillRect(-26 - i * 6, -4 + ((tick + i) % 3) * 3, 5, 4);
  }
  ctx.restore();
}

