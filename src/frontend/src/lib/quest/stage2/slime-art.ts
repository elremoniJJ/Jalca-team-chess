
export const SL_W = 480;
export const SL_H = 270;
export const GY = 205;

type Pose = "stand" | "cheer" | "slump";

/** The Stage 1 player sprite, standing off his bike. */
export function hero(c: CanvasRenderingContext2D, x: number, feet: number, s: number, pose: Pose, t: number): void {
  let dy = 0;
  let rot = 0;
  if (pose === "stand") dy = Math.floor(t / 5) % 2 ? 0 : -1;
  if (pose === "cheer") dy = -Math.round(Math.abs(Math.sin(t / 2)) * 10);
  if (pose === "slump") {
    rot = 0.2;
    dy = s * 2;
  }
  c.save();
  c.translate(x, feet + dy);
  c.rotate(rot);
  const px = (a: number, b: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(-6 * s + a * s, -15 * s + b * s, w * s, h * s);
  };
  c.fillStyle = "rgba(0,0,0,.3)";
  c.fillRect(-6 * s, -s - dy, 12 * s, s);
  px(1, 0, 10, 14, "#ffffff");
  px(3, 1, 6, 5, "#f1c9a0");
  px(3, 0, 6, 2, "#2a2a2a");
  px(4, 3, 1, 1, "#222222");
  px(7, 3, 1, 1, "#222222");
  px(3, 6, 6, 5, "#2b6cc4");
  px(3, 6, 6, 1, "rgba(255,255,255,.35)");
  px(3, 11, 2, 3, "#3a3040");
  px(7, 11, 2, 3, "#3a3040");
  c.restore();
}

function R(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}


/** A wobbling, see-through green jelly with a dripping skirt and a scary face. Faces right. */
export function jelly(c: CanvasRenderingContext2D, x: number, y: number, r: number, mouth: number, t: number, squash: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  const w = (k: number) => Math.sin(t / 3 + k) * 2.5;
  const top = -r * 1.55 + Math.sin(t / 4) * 2;
  const lobes = 7;
  const half = r * 1.25;
  // Body: a dome with a scalloped, dripping lower edge.
  c.beginPath();
  c.moveTo(-half, 0);
  c.bezierCurveTo(-half * 1.05, top * 0.9, -half * 0.4, top, 0, top);
  c.bezierCurveTo(half * 0.4, top, half * 1.05, top * 0.9, half, 0);
  for (let i = 0; i <= lobes; i++) {
    const px = half - (i / lobes) * half * 2;
    const nx = half - ((i + 0.5) / lobes) * half * 2;
    const drop = 10 + ((i * 7) % 5) * 5 + w(i) * 2;
    c.quadraticCurveTo(nx, drop * 1.6, px - (half * 2) / lobes, 0 + (i < lobes ? 4 * Math.sin(i * 2 + t / 5) : 0));
  }
  c.closePath();
  const g = c.createRadialGradient(-r * 0.3, top * 0.6, r * 0.1, 0, top * 0.3, r * 1.9);
  g.addColorStop(0, "rgba(190,255,170,.95)");
  g.addColorStop(0.55, "rgba(70,215,80,.9)");
  g.addColorStop(1, "rgba(30,140,50,.92)");
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = "#1c6b22";
  c.stroke();
  // Long drippy tentacles hanging from the skirt.
  c.strokeStyle = "#3fcf4a";
  c.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const tx = -half * 0.75 + i * half * 0.38;
    const len = 20 + (i % 3) * 9 + Math.sin(t / 3 + i * 1.7) * 5;
    c.lineWidth = 7 - (i % 2) * 2;
    c.beginPath();
    c.moveTo(tx, 4);
    c.quadraticCurveTo(tx + Math.sin(t / 4 + i) * 6, len * 0.5, tx + Math.sin(t / 3 + i) * 4, len);
    c.stroke();
    c.fillStyle = "#3fcf4a";
    c.beginPath();
    c.arc(tx + Math.sin(t / 3 + i) * 4, len + 2, 4, 0, Math.PI * 2);
    c.fill();
  }
  // Insides: bubbles and a darker core.
  c.fillStyle = "rgba(20,110,40,.35)";
  c.beginPath();
  c.ellipse(-r * 0.2, top * 0.35, r * 0.7, r * 0.45, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(220,255,220,.7)";
  c.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const bx = -r * 0.9 + ((i * 37) % 100) * 0.018 * r + Math.sin(t / 6 + i) * 2;
    const by = top * (0.25 + ((i * 29) % 60) / 100) - ((t * 0.6 + i * 9) % 14);
    c.beginPath();
    c.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
    c.stroke();
  }
  // Glossy highlight.
  c.fillStyle = "rgba(255,255,255,.65)";
  c.beginPath();
  c.ellipse(-r * 0.55, top * 0.78, r * 0.28, r * 0.12, -0.6, 0, Math.PI * 2);
  c.fill();
  // Scary face on the front of the dome.
  const fy = top * 0.42;
  c.fillStyle = "#fff36b";
  c.strokeStyle = "#1c1c1c";
  c.lineWidth = 2;
  for (const dx of [0.1, 0.62]) {
    c.beginPath();
    c.ellipse(r * dx, fy, r * 0.2, r * 0.27, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#1c1c1c";
    c.fillRect(r * dx - 1.5, fy - r * 0.2, 3, r * 0.4);
    c.fillStyle = "#fff36b";
  }
  c.strokeStyle = "#14320f";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-r * 0.15, fy - r * 0.38);
  c.lineTo(r * 0.38, fy - r * 0.2);
  c.moveTo(r * 0.9, fy - r * 0.38);
  c.lineTo(r * 0.42, fy - r * 0.2);
  c.stroke();
  const my = fy + r * 0.62;
  const open = r * (0.12 + 0.34 * mouth);
  c.fillStyle = "#14320f";
  c.beginPath();
  c.ellipse(r * 0.38, my, r * 0.62, open, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#e9f7d8";
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(r * 0.38 + i * r * 0.17 - 3, my - open + 1);
    c.lineTo(r * 0.38 + i * r * 0.17 + 3, my - open + 1);
    c.lineTo(r * 0.38 + i * r * 0.17, my - open + 8);
    c.fill();
    if (open > r * 0.25) {
      c.beginPath();
      c.moveTo(r * 0.38 + i * r * 0.17 - 3, my + open - 1);
      c.lineTo(r * 0.38 + i * r * 0.17 + 3, my + open - 1);
      c.lineTo(r * 0.38 + i * r * 0.17, my + open - 7);
      c.fill();
    }
  }
  c.restore();
}

function background(c: CanvasRenderingContext2D, t: number) {
  // Dusk sky above the outfall, with a far bank.
  const g = c.createLinearGradient(0, 0, 0, 70);
  g.addColorStop(0, "#27324a");
  g.addColorStop(1, "#8a6a5a");
  c.fillStyle = g;
  c.fillRect(0, 0, SL_W, 70);
  R(c, 0, 58, SL_W, 12, "#2c3a35");
  for (let i = 0; i < 12; i++) R(c, i * 42 + 6, 50 + (i % 3) * 3, 3, 10, "#1f2b27");
  // The concrete headwall.
  R(c, 0, 70, SL_W, GY - 70, "#6d716d");
  for (let y = 70; y < GY; y += 26) R(c, 0, y, SL_W, 2, "#555955");
  for (let x = 0; x < SL_W; x += 60) for (let y = 70; y < GY; y += 26) R(c, x + (((y - 70) / 26) % 2 ? 30 : 0), y, 2, 26, "#555955");
  R(c, 0, 66, SL_W, 6, "#8b8f8a");
  // Stains running down from the top.
  for (const sx of [40, 150, 330, 440]) {
    c.fillStyle = "rgba(40,60,40,.35)";
    c.fillRect(sx, 72, 10, 70 + (sx % 50));
  }
  // The big round outfall pipe and the water pouring out of it.
  c.fillStyle = "#171a19";
  c.beginPath();
  c.ellipse(300, 120, 56, 44, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#9a9e99";
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = "#555955";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(300, 120, 63, 51, 0, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "#5d8f6c";
  c.fillRect(280, 150, 40, GY - 150);
  c.fillStyle = "rgba(210,240,220,.5)";
  for (let i = 0; i < 6; i++) c.fillRect(284 + i * 7, 150 + ((t * 5 + i * 17) % 55), 2, 10);
  // Grate, ladder rungs and a stencil.
  for (let i = 0; i < 4; i++) R(c, 40 + i * 8, 90, 3, 30, "#2a2d2b");
  R(c, 36, 90, 30, 3, "#2a2d2b");
  R(c, 36, 118, 30, 3, "#2a2d2b");
  for (let y = 80; y < GY - 10; y += 14) R(c, 120, y, 22, 3, "#8a8f8a");
  R(c, 120, 80, 3, GY - 90, "#8a8f8a");
  R(c, 139, 80, 3, GY - 90, "#8a8f8a");
  c.fillStyle = "#e8e2c8";
  c.font = "bold 13px sans-serif";
  c.textAlign = "left";
  c.fillText("OUTFALL 7", 190, 92);
  for (let i = 0; i < 5; i++) R(c, 190 + i * 8, 98, 6, 4, i % 2 ? "#111" : "#f2c200");
  // Walkway and the stream of storm water in front.
  R(c, 0, GY, SL_W, 30, "#8a8e89");
  R(c, 0, GY, SL_W, 3, "#aaaeaa");
  for (let x = 0; x < SL_W; x += 48) R(c, x, GY + 3, 2, 27, "#6d716d");
  R(c, 0, GY + 30, SL_W, 40, "#3f6f5a");
  c.fillStyle = "rgba(220,255,230,.35)";
  for (let i = 0; i < 12; i++) c.fillRect(((i * 61 + t * 3) % (SL_W + 30)) - 20, GY + 38 + (i % 4) * 8, 22, 2);
  // Weeds and rubbish.
  for (const wx of [8, 70, 205, 410, 455]) {
    R(c, wx, GY - 6, 2, 6, "#3f7a3a");
    R(c, wx + 3, GY - 9, 2, 9, "#4f8f3f");
  }
  R(c, 160, GY - 5, 8, 5, "#b83a2e");
  R(c, 440, GY - 4, 10, 4, "#c9c9c9");
}

function truck(c: CanvasRenderingContext2D, t: number, wrecked: boolean) {
  const x = 322;
  const y = GY;
  c.save();
  c.translate(x, y);
  c.lineWidth = 2;
  c.strokeStyle = "#101418";
  // Cargo box.
  R(c, 4, -78, 92, 62, "#9a5a32");
  c.strokeRect(4, -78, 92, 62);
  for (let i = 1; i < 6; i++) R(c, 4 + i * 15, -78, 2, 62, "#6b3a1c");
  R(c, 4, -50, 92, 3, "#6b3a1c");
  c.fillStyle = "#e0d8c0";
  c.font = "bold 11px sans-serif";
  c.textAlign = "left";
  c.fillText("SLIME CO.", 14, -58);
  // Chassis.
  R(c, 0, -16, 150, 10, "#2a2d30");
  // Cab, nose crumpled against the wall.
  R(c, 96, -62, 44, 46, "#26466e");
  c.strokeRect(96, -62, 44, 46);
  R(c, 140, -40, 8, 24, "#1d3556");
  R(c, 104, -56, 26, 20, "#a9d4f0");
  R(c, 104, -56, 26, 4, "#d9eef9");
  c.beginPath();
  c.moveTo(106, -42);
  c.lineTo(114, -50);
  c.moveTo(118, -38);
  c.lineTo(128, -52);
  c.strokeStyle = "#fff";
  c.stroke();
  c.strokeStyle = "#101418";
  R(c, 140, -34, 6, 6, wrecked ? "#333" : "#fff6a0");
  // Bumper and wheels.
  R(c, 140, -14, 12, 5, "#c9c9c9");
  for (const wx of [24, 76, 118]) {
    c.fillStyle = "#0e0e0e";
    c.beginPath();
    c.arc(wx, -6, 13, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#8a8e89";
    c.beginPath();
    c.arc(wx, -6, 5, 0, Math.PI * 2);
    c.fill();
  }
  // Steam from the crumpled front.
  c.fillStyle = "rgba(230,230,230,.5)";
  for (let i = 0; i < 4; i++) c.fillRect(132 + Math.sin(t / 3 + i) * 5, -66 - ((t * 2 + i * 10) % 40), 9, 9);
  // Dripping goo.
  c.fillStyle = "#58e05a";
  for (let i = 0; i < 3; i++) c.fillRect(20 + i * 30, -16 + ((t + i * 5) % 14), 3, 5);
  c.restore();
}

/** Resignation: the hero lays his king down under a white flag; the slime hops and laughs. */
function resignExtras(c: CanvasRenderingContext2D, t: number): void {
  // The white flag on a pole beside the hero.
  R(c, 126, GY - 62, 3, 70, "#d8d2c0");
  c.beginPath();
  c.moveTo(129, GY - 60);
  for (let i = 0; i <= 6; i++) c.lineTo(129 + i * 6, GY - 60 + Math.sin(t / 3 + i) * 2.5);
  for (let i = 6; i >= 0; i--) c.lineTo(129 + i * 6, GY - 40 + Math.sin(t / 3 + i) * 2.5);
  c.closePath();
  c.fillStyle = "#ffffff";
  c.fill();
  c.strokeStyle = "#8a8a8a";
  c.lineWidth = 1;
  c.stroke();
  // His king, laid on its side on the walkway.
  R(c, 150, GY + 1, 18, 7, "#f4f1ea");
  R(c, 168, GY + 2, 5, 5, "#f4f1ea");
  R(c, 173, GY + 4, 5, 1, "#222");
  R(c, 175, GY + 2, 1, 5, "#222");
  c.strokeStyle = "#222";
  c.strokeRect(150.5, GY + 1.5, 17, 6);
  // The slime laughs.
  c.fillStyle = "#fff36b";
  c.font = "bold 18px sans-serif";
  c.textAlign = "center";
  c.fillText("HA HA!", 250 + Math.sin(t / 3) * 4, 52 - Math.abs(Math.sin(t / 4)) * 6);
}

/** Draw: the two reach out and shake on it. */
function drawExtras(c: CanvasRenderingContext2D, t: number): void {
  const p = Math.min(1, t / 24);
  const shake = t >= 24 ? Math.sin((t - 24) / 2) * 3 : 0;
  const mx = 148;
  const my = 181 + shake;
  // The hero's arm, a white sleeve and a hand.
  const ax = 112 + (mx - 112) * p;
  R(c, 112, 177, ax - 112, 8, "#f1c9a0");
  R(c, 112, 177, 12, 8, "#ffffff");
  // The slime's tentacle reaches across.
  const sx = 178;
  const sy = 165;
  const ex = sx + (mx - sx) * p;
  const ey = sy + (my - sy) * p;
  c.lineCap = "round";
  c.strokeStyle = "#3fbf48";
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(sx, sy);
  c.quadraticCurveTo((sx + ex) / 2 + 6, Math.max(sy, ey) + 18, ex, ey);
  c.stroke();
  c.strokeStyle = "#bff7c0";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(sx, sy - 3);
  c.quadraticCurveTo((sx + ex) / 2 + 6, Math.max(sy, ey) + 14, ex, ey - 3);
  c.stroke();
  c.lineCap = "butt";
  if (t >= 24) {
    // Sparkles over the handshake and the result above.
    c.fillStyle = "#fff36b";
    for (let i = 0; i < 4; i++) {
      const a = t / 4 + i * 1.6;
      R(c, mx + Math.cos(a) * 18 - 1, my - 16 + Math.sin(a) * 10 - 1, 3, 3, i % 2 ? "#fff36b" : "#ffffff");
    }
    c.font = "bold 22px sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#fff36b";
    c.fillText("\u00bd \u2013 \u00bd", 240, 40);
  }
}

/** The slime beside its crashed truck at the outfall. t = frame number. */
export function drawSlimeScene(ctx: CanvasRenderingContext2D, scene: string, t: number): void {
  ctx.imageSmoothingEnabled = false;
  background(ctx, t);
  truck(ctx, t, true);
  const win = scene === "win";
  const squash = win ? Math.max(0.2, 1 - t / 45) : 1;
  const widen = win ? Math.min(50, t) : 0;
  // Puddle and blob; mirrored so that it faces the player on the left.
  ctx.fillStyle = "#58e05a";
  ctx.beginPath();
  ctx.ellipse(240, GY + 2, 54 + widen, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(240, GY);
  ctx.scale(-1, 1);
  const talk = win ? 0.2 : scene === "start" ? (Math.sin(t / 2) + 1) / 2 : (Math.sin(t / 2.5) + 1) / 3 + 0.3;
  const bounce = win ? 0 : Math.abs(Math.sin(t / 4)) * (scene === "resign" ? 9 : 2);
  jelly(ctx, 0, -40 - bounce, 50, talk, t, squash);
  ctx.restore();
  hero(ctx, 90, GY + 8, 4, win ? "cheer" : scene === "mate" || scene === "resign" ? "slump" : "stand", t);
  if (scene === "mate") {
    ctx.fillStyle = "#fff36b";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SQUELCH!", 240, 40);
  }
  if (scene === "resign") resignExtras(ctx, t);
  if (scene === "draw") drawExtras(ctx, t);
}
