import { drawCrabMan } from "./crabman";
import { GY, hero } from "./slime-art";

/** Pixel scenes for the Crab-man (level 4.2), on a 480 x 270 canvas. t = frame (~10 a second). */
export const CR_W = 480;
export const CR_H = 270;

function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, col = "#fff36b", size = 22) {
  c.fillStyle = "#15161c";
  c.font = `bold ${size}px sans-serif`;
  c.textAlign = "center";
  c.fillText(s, x + 2, y + 2);
  c.fillStyle = col;
  c.fillText(s, x, y);
}

/** The beach where the balloon came down: sea, sand, a wrecked basket and, far off, Jalca Unchained's collapsed balloon. */
export function beach(c: CanvasRenderingContext2D, t: number) {
  const sky = c.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, "#6ab4ea");
  sky.addColorStop(1, "#d6ecf8");
  c.fillStyle = sky;
  c.fillRect(0, 0, CR_W, 120);
  c.fillStyle = "rgba(255,255,255,0.85)";
  for (const [x, y, w] of [[40, 30, 70], [230, 50, 90], [380, 24, 60]] as [number, number, number][]) {
    const dx = (x + t * 0.15) % (CR_W + 100) - 50;
    c.fillRect(dx, y, w, 10);
    c.fillRect(dx + 12, y - 8, w - 28, 10);
  }
  // Sea.
  c.fillStyle = "#2f86c0";
  c.fillRect(0, 120, CR_W, 50);
  c.fillStyle = "#5fb0e0";
  for (let i = 0; i < 14; i++) c.fillRect(((i * 53 + t * (1 + (i % 3) * 0.4)) % (CR_W + 40)) - 20, 126 + (i % 5) * 9, 26, 2);
  // Sand.
  c.fillStyle = "#e6cf98";
  c.fillRect(0, 170, CR_W, CR_H - 170);
  c.fillStyle = "#d4bb82";
  for (let i = 0; i < 30; i++) c.fillRect((i * 67) % CR_W, 178 + ((i * 31) % 80), 10, 2);
  // The foam line.
  c.fillStyle = "#ffffff";
  for (let x = 0; x < CR_W; x += 8) c.fillRect(x, 168 + Math.sin(x * 0.1 + t * 0.2) * 2, 8, 3);
  // Jalca Unchained's balloon, a heap of purple and gold cloth far down the beach.
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? "#e8c050" : "#3a1a6a";
    const h = 8 + Math.sin(i * 1.3) * 3 + Math.sin(i * 0.5) * 4;
    c.fillRect(60 + i * 5, 176 - h, 5, h);
  }
  // Your basket, tipped over, behind you.
  c.fillStyle = "#15161c";
  c.fillRect(18, GY - 36, 56, 34);
  c.fillStyle = "#8a5e32";
  c.fillRect(20, GY - 34, 52, 30);
  c.fillStyle = "#6a4624";
  for (let i = 0; i < 4; i++) c.fillRect(20, GY - 30 + i * 7, 52, 2);
}

export function drawCrabScene(c: CanvasRenderingContext2D, scene: string, t: number): void {
  c.imageSmoothingEnabled = false;
  beach(c, t);
  const sec = t / 10;
  const win = scene === "win";
  const mate = scene === "mate";
  const resign = scene === "resign";
  const draw = scene === "draw";
  const cx = 340;
  // The Crab-man. When beaten he sinks into the sand.
  c.save();
  const sink = win ? Math.min(1, t / 40) * 120 : 0;
  c.beginPath();
  c.rect(0, 0, CR_W, GY + 14);
  c.clip();
  const big = mate ? 5 : 4;
  drawCrabMan(c, cx + (resign ? Math.sin(t / 2) * 6 : 0), GY + 14 + sink - (mate ? Math.abs(Math.sin(t / 3)) * 8 : 0), big, sec);
  c.restore();
  // Hero.
  hero(c, 120, GY + 8, 4, win ? "cheer" : mate || resign ? "slump" : "stand", t);
  if (scene === "start") {
    if (Math.floor(t / 8) % 2 === 0) text(c, "SNIP SNIP!", 340, 38);
  }
  if (win) {
    // Sand sprays where he burrows; Jalca Unchained's footprints lead off.
    for (let i = 0; i < 10; i++) {
      c.fillStyle = "#d4bb82";
      c.fillRect(cx - 40 + ((i * 17) % 80), GY + 6 - ((t * 2 + i * 9) % 30), 4, 4);
    }
    text(c, "YOU WIN!", 240, 36);
  }
  if (mate) text(c, "SNAP!", 240, 36, "#ff8a6a");
  if (resign) text(c, "TUT TUT", 240, 36, "#ffffff", 18);
  if (draw) text(c, "½ – ½", 240, 36);
}
