/**
 * Courage from the Orc horn. It lasts a minute by the clock, wherever the hero goes (town, road, wall, floor, plain),
 * so a horn blown on one map is still working on the next.
 */
/** How long one blow of the horn lasts, in seconds. */
export const COURAGE_SECONDS = 60;

let until = 0;
/** Dionysus blows the horn for the whole party, for as long as he is asked to. */
let partyHorn = false;
export function setPartyCourage(on: boolean) {
  partyHorn = on;
}
export const partyCourage = () => partyHorn;
/** While the game is paused (the bag is open), the courage waits too: the time the pause began. */
let pausedAt: number | null = null;

/** Blow the horn: courage for this many seconds from now. */
export function giveCourage(seconds: number) {
  until = (pausedAt ?? Date.now()) + seconds * 1000;
}

/** Seconds of courage left. */
export function courageLeft(): number {
  if (partyHorn) return COURAGE_SECONDS;
  return Math.max(0, (until - (pausedAt ?? Date.now())) / 1000);
}

/** Stop or restart the courage clock together with the game. */
export function setCouragePaused(paused: boolean) {
  if (paused && pausedAt === null) pausedAt = Date.now();
  else if (!paused && pausedAt !== null) {
    until += Date.now() - pausedAt;
    pausedAt = null;
  }
}

/** A golden glow round the hero while he is brave. (x, y) is where his feet are. */
export function drawCourageAura(g: CanvasRenderingContext2D, x: number, y: number, t: number) {
  if (courageLeft() <= 0) return;
  g.save();
  g.globalAlpha = 0.2 + 0.15 * Math.sin(t * 6);
  g.fillStyle = "#ffd978";
  g.beginPath();
  g.ellipse(x, y - 7, 9, 13, 0, 0, 6.28);
  g.fill();
  g.restore();
}
