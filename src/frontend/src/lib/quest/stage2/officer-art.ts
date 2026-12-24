import { SPRITES } from "../../sprites";
import { GY, hero } from "./slime-art";

/** Pixel scenes for the traffic officer (level 3.2), on a 480 x 270 canvas. t = frame (~10 a second). */
export const OF_W = 480;
export const OF_H = 270;

/** Draw a pixel-art sprite from the sprite table, feet at (x, feet). */
function sprite(c: CanvasRenderingContext2D, name: string, x: number, feet: number, s: number, flip = false) {
  const d = SPRITES[name];
  if (!d) return;
  const w = d.rows[0].length * s;
  const h = d.rows.length * s;
  c.save();
  c.translate(x, feet - h);
  if (flip) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  d.rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const col = d.pal[row[rx]];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(rx * s, ry * s, s, s);
    }
  });
  c.restore();
}

function background(c: CanvasRenderingContext2D, t: number) {
  const sky = c.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, "#1b1e4a");
  sky.addColorStop(1, "#e08a5a");
  c.fillStyle = sky;
  c.fillRect(0, 0, OF_W, 150);
  c.fillStyle = "#2a2540";
  for (let i = 0; i < 14; i++) c.fillRect(i * 36, 110 - ((i * 37) % 40), 28, 60);
  c.fillStyle = "#ffe9a6";
  for (let i = 0; i < 40; i++) c.fillRect((i * 47) % OF_W, 90 + ((i * 29) % 60), 3, 3);
  c.fillStyle = "#33363b";
  c.fillRect(0, 150, OF_W, 40);
  c.fillStyle = "#c9c9a8";
  for (let x = 10; x < OF_W; x += 50) c.fillRect(x, 168, 26, 4);
  c.fillStyle = "#6c6a66";
  c.fillRect(0, 190, OF_W, OF_H - 190);
  // A patrol bike's flashing lights at the kerb.
  const blue = Math.floor(t / 3) % 2 === 0;
  c.fillStyle = "#222";
  c.fillRect(380, 160, 60, 24);
  c.fillStyle = blue ? "#3a6bff" : "#5a2a2a";
  c.fillRect(384, 150, 20, 10);
  c.fillStyle = blue ? "#5a2a2a" : "#ff3a3a";
  c.fillRect(416, 150, 20, 10);
  const g = c.createRadialGradient(blue ? 394 : 426, 155, 2, blue ? 394 : 426, 155, 90);
  g.addColorStop(0, blue ? "rgba(70,110,255,.45)" : "rgba(255,70,70,.45)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(300, 60, 180, 190);
}

function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, col = "#fff36b", size = 22) {
  c.fillStyle = col;
  c.font = `bold ${size}px sans-serif`;
  c.textAlign = "center";
  c.fillText(s, x, y);
}

function ticket(c: CanvasRenderingContext2D, x: number, y: number, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = "#fffbe0";
  c.fillRect(-14, -9, 28, 18);
  c.strokeStyle = "#333";
  c.lineWidth = 2;
  c.strokeRect(-14, -9, 28, 18);
  c.fillStyle = "#c0392b";
  c.fillRect(-10, -4, 20, 3);
  c.fillRect(-10, 2, 14, 3);
  c.restore();
}

export function drawOfficerScene(c: CanvasRenderingContext2D, scene: string, t: number): void {
  c.imageSmoothingEnabled = false;
  background(c, t);
  const ox = 290;
  const bob = Math.floor(t / 5) % 2 ? 0 : -2;
  const win = scene === "win";
  const mate = scene === "mate";
  const resign = scene === "resign";
  const draw = scene === "draw";
  // The officer (faces the player on the left).
  sprite(c, "traffic-officer", ox, GY + 10 + (win ? -Math.round(Math.abs(Math.sin(t / 3)) * 4) : bob), 8, true);
  // Raised stop hand at the start, whistle blasts.
  if (scene === "start") {
    c.fillStyle = "#f1c9a0";
    c.fillRect(ox - 20, GY - 108 + bob, 18, 22);
    c.fillStyle = "#c0392b";
    c.fillRect(ox - 38, GY - 124 + bob, 24, 24);
    c.fillStyle = "#fff";
    c.font = "bold 9px sans-serif";
    c.textAlign = "center";
    c.fillText("STOP", ox - 26, GY - 108 + bob);
    if (Math.floor(t / 8) % 2 === 0) text(c, "TWEEEET!", ox - 60, 60, "#fff36b", 20);
  }
  // Hero.
  hero(c, 110, GY + 8, 4, win ? "cheer" : mate || resign ? "slump" : "stand", t);
  if (win) {
    // The ticket is torn to pieces and rains down.
    for (let i = 0; i < 14; i++) {
      const px = 150 + ((i * 41) % 120) + Math.sin(t / 4 + i) * 6;
      const py = ((t * 3 + i * 23) % 140) + 40;
      c.fillStyle = i % 2 ? "#fffbe0" : "#e0d8a0";
      c.fillRect(px, py, 5, 4);
    }
    text(c, "NO TICKET!", 240, 36);
  }
  if (mate) {
    const k = Math.min(1, t / 20);
    ticket(c, ox - 30 - k * 120, GY - 70 + Math.sin(t / 3) * 3, Math.sin(t / 4) * 0.3);
    text(c, "TICKET!", 240, 36);
  }
  if (resign) {
    ticket(c, ox - 48, GY - 60, -0.2);
    text(c, "TUT TUT", 240, 36, "#ffffff", 18);
  }
  if (draw) {
    // Both salute; half and half.
    const k = Math.min(1, t / 20);
    c.fillStyle = "#f1c9a0";
    c.fillRect(ox - 30 - k * 20, GY - 96, 14, 10);
    c.fillRect(100 + k * 16, GY - 92, 14, 10);
    text(c, "½ – ½", 240, 36);
  }
}
