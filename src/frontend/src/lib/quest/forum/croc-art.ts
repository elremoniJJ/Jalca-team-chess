/** The big crocodile of the river, seen from the bank (top-down, head to the left). */
type G = CanvasRenderingContext2D;
const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** (x, y) is the left end of the snout; the body is about 60 px long and 20 px wide. */
export function drawCrocRiver(g: G, x: number, y: number, t: number): void {
  const bob = Math.round(Math.sin(t * 1.2) * 1);
  y += bob;
  // Ripples around it.
  g.fillStyle = "rgba(190,215,225,.35)";
  for (let k = 0; k < 4; k++) {
    const ph = (t * 0.5 + k * 0.27) % 1;
    g.fillRect(x - 3 + k * 16, y + 23 + Math.round(ph * 3), 10, 1);
    g.fillRect(x + 4 + k * 14, y - 4 - Math.round(ph * 3), 8, 1);
  }
  // Tail: tapers away to the right, swinging a little.
  for (let i = 0; i < 18; i++) {
    const w = 9 - i * 0.45;
    const sway = Math.round(Math.sin(t * 1.6 - i * 0.35) * 2);
    R(g, x + 44 + i, y + 10 - w / 2 + sway, 1, w, i % 3 === 0 ? "#2c4a22" : "#345a2a");
  }
  // Body.
  R(g, x + 16, y + 3, 30, 14, "#345a2a");
  R(g, x + 18, y + 1, 26, 2, "#345a2a");
  R(g, x + 18, y + 17, 26, 2, "#2c4a22");
  // Back ridges.
  for (let i = 0; i < 8; i++) {
    R(g, x + 20 + i * 3, y + 6, 2, 2, "#1f3818");
    R(g, x + 20 + i * 3, y + 12, 2, 2, "#1f3818");
    R(g, x + 21 + i * 3, y + 9, 1, 2, "#6a9a4a");
  }
  // Legs.
  R(g, x + 22, y - 1, 5, 4, "#2c4a22");
  R(g, x + 22, y + 17, 5, 4, "#2c4a22");
  R(g, x + 38, y - 1, 5, 4, "#2c4a22");
  R(g, x + 38, y + 17, 5, 4, "#2c4a22");
  // Head and snout.
  R(g, x + 4, y + 5, 14, 10, "#3a6a2e");
  R(g, x, y + 7, 6, 6, "#3a6a2e");
  R(g, x, y + 9, 5, 2, "#1a2a14");
  // Teeth along the snout.
  g.fillStyle = "#f2eedc";
  for (let i = 0; i < 5; i++) {
    g.fillRect(x + 1 + i * 2, y + 6, 1, 1);
    g.fillRect(x + 1 + i * 2, y + 13, 1, 1);
  }
  // Eyes (open: it is awake now), nostrils, and the silver hook in the left lip.
  R(g, x + 11, y + 5, 3, 3, "#e8c62a");
  R(g, x + 11, y + 12, 3, 3, "#e8c62a");
  R(g, x + 12, y + 6, 1, 1, "#111");
  R(g, x + 12, y + 13, 1, 1, "#111");
  R(g, x + 1, y + 8, 1, 1, "#111");
  R(g, x + 1, y + 11, 1, 1, "#111");
}
