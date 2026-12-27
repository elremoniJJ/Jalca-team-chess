/**
 * Pictures for the Crab-man's two spells, as SVG text so the board can show them and a test page can too.
 *  - pincerSvg(level): two crabs clamp a piece. level 3 = the first turn (they hold it high, by the head),
 *    2 = the middle turn (the waist), 1 = the last turn (the very bottom, about to let go).
 *  - tidalWaveSvg(): a wall of seawater with a curling, foaming crest.
 */

// The same dark chitin as the Crab-man himself: no bright cartoon red, no googly eyes.
const SHELL = "#6e1e18";
const SHELL_HI = "#a83a26";
const SHELL_DK = "#3c1212";
const LINE = "#07030a";
const BONE = "#d6c6a4";
const EYE = "#ffa818";

/** Where the clamp is on the piece for each turn left: the height of the claw (0 top, 100 bottom of the square). */
const CLAMP_Y: Record<1 | 2 | 3, number> = { 3: 38, 2: 56, 1: 74 };
/** The side of a piece is about here, so the jaws close just past it. */
const EDGE = 34;

function oneCrab(level: 1 | 2 | 3): string {
  const Y = CLAMP_Y[level];
  const ax = EDGE + 4; // the tips of the claw
  const bx = 7;
  const by = Math.min(Y + 18, 88);
  const px = ax - 21; // the palm
  const ln = `stroke="${LINE}" stroke-width="1.7" stroke-linejoin="miter"`;
  // One jaw: a long armoured blade with a sawtooth inner edge, curving in to a bone-tipped point.
  // sign -1 is the upper jaw, +1 the lower.
  const jaw = (k: 1 | -1) => `
    <path d="M${px - 4},${Y + k * 5} L${px + 1},${Y + k * 13} Q${ax - 8},${Y + k * 25} ${ax + 2.5},${Y + k * 3.4} L${ax - 3},${Y + k * 3.9} L${ax - 6},${Y + k * 7.4} L${ax - 9},${Y + k * 4.8} L${ax - 12},${Y + k * 8.6} L${ax - 15},${Y + k * 5.6} L${px + 4},${Y + k * 3} Z" fill="${SHELL}" ${ln}/>
    <path d="M${px + 3},${Y + k * 14} Q${ax - 9},${Y + k * 22} ${ax - 2},${Y + k * 8}" fill="none" stroke="${SHELL_HI}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M${ax - 4.6},${Y + k * 4} L${ax + 2.7},${Y + k * 3.2} L${ax - 0.4},${Y + k * 9.4} Z" fill="${BONE}" stroke="${LINE}" stroke-width="0.9"/>`;
  const claw = `${jaw(-1)}${jaw(1)}
    <path d="M${px - 8},${Y - 5} L${px - 4},${Y - 9} L${px + 3},${Y - 9} L${px + 6},${Y - 4} L${px + 6},${Y + 4} L${px + 3},${Y + 9} L${px - 4},${Y + 9} L${px - 8},${Y + 5} Z" fill="${SHELL}" ${ln}/>
    <path d="M${px - 5},${Y - 6} L${px - 3},${Y - 8} L${px + 2},${Y - 8} L${px + 4},${Y - 4} L${px - 4},${Y - 3.5} Z" fill="${SHELL_HI}" opacity="0.8"/>
    <path d="M${px - 3},${Y - 9} L${px - 1},${Y - 15} L${px + 2},${Y - 9} Z M${px - 3},${Y + 9} L${px - 1},${Y + 15} L${px + 2},${Y + 9} Z" fill="${BONE}" stroke="${LINE}" stroke-width="0.8"/>
    <circle cx="${px + 2}" cy="${Y}" r="1.3" fill="${BONE}"/><circle cx="${px - 4}" cy="${Y - 3}" r="1" fill="${BONE}"/><circle cx="${px - 4}" cy="${Y + 3}" r="1" fill="${BONE}"/>`;
  // The arm from the body up to the palm, with a spike at the elbow.
  const ex = (bx + 7 + px - 9) / 2 - 2;
  const ey = by - 8;
  const arm = `
    <path d="M${bx + 6},${by - 3} L${ex},${ey} L${px - 6},${Y + 7}" fill="none" stroke="${LINE}" stroke-width="7.6" stroke-linejoin="miter" stroke-linecap="square"/>
    <path d="M${bx + 6},${by - 3} L${ex},${ey} L${px - 6},${Y + 7}" fill="none" stroke="${SHELL_DK}" stroke-width="5" stroke-linejoin="miter" stroke-linecap="square"/>
    <path d="M${ex - 2},${ey - 2} L${ex},${ey - 8} L${ex + 3},${ey - 2} Z" fill="${BONE}" stroke="${LINE}" stroke-width="0.8"/>`;
  // Jointed legs: out, up to a knee, down to a bone-tipped foot.
  const legs = [-9, -4, 4, 9]
    .map((o) => {
      const d = o < 0 ? -1 : 1;
      const kx = bx + o + d * 6;
      const ky = by + 5;
      const fx = bx + o + d * 9;
      const fy = by + 14;
      return `<path d="M${bx + o},${by + 5} L${kx},${ky + 1} L${fx},${fy}" fill="none" stroke="${LINE}" stroke-width="4" stroke-linejoin="miter" stroke-linecap="square"/><path d="M${bx + o},${by + 5} L${kx},${ky + 1} L${fx},${fy}" fill="none" stroke="${SHELL_DK}" stroke-width="2" stroke-linejoin="miter" stroke-linecap="square"/><path d="M${fx - 1},${fy} l1,2.8 l1,-2.8 Z" fill="${BONE}"/>`;
    })
    .join("");
  // The shell: an angular carapace with a ridge and spikes; two eyes burning on short stalks.
  const body = `
    <path d="M${bx - 14},${by + 1} L${bx - 10},${by - 6} L${bx - 3},${by - 9} L${bx + 6},${by - 8.5} L${bx + 12},${by - 3} L${bx + 14},${by + 3} L${bx + 9},${by + 8} L${bx - 9},${by + 8} Z" fill="${SHELL}" ${ln}/>
    <path d="M${bx - 9},${by - 5} L${bx - 2},${by - 8} L${bx + 6},${by - 7.5} L${bx + 1},${by - 3} Z" fill="${SHELL_HI}" opacity="0.8"/>
    <path d="M${bx - 11},${by + 2} L${bx + 12},${by + 2.5} M${bx - 8},${by + 5.4} L${bx + 8},${by + 5.6}" stroke="${LINE}" stroke-width="1.1"/>
    <path d="M${bx - 6},${by - 8.4} L${bx - 5},${by - 13.5} L${bx - 3.4},${by - 8.8} Z M${bx + 3},${by - 8.8} L${bx + 4.4},${by - 14} L${bx + 6},${by - 8.4} Z" fill="${SHELL_DK}" stroke="${LINE}" stroke-width="0.8"/>
    <circle cx="${bx - 4.6}" cy="${by - 15}" r="6.5" fill="${EYE}" opacity="0.3"/><circle cx="${bx + 4.8}" cy="${by - 15}" r="6.5" fill="${EYE}" opacity="0.3"/>
    <circle cx="${bx - 4.6}" cy="${by - 15}" r="3.3" fill="${EYE}" stroke="${LINE}" stroke-width="1"/><circle cx="${bx + 4.8}" cy="${by - 15}" r="3.3" fill="${EYE}" stroke="${LINE}" stroke-width="1"/>
    <path d="M${bx - 4.6},${by - 17.4} L${bx - 4.6},${by - 12.6} M${bx + 4.8},${by - 17.4} L${bx + 4.8},${by - 12.6}" stroke="${LINE}" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M${bx - 9},${by - 19.5} L${bx - 1.4},${by - 16.8} M${bx + 9.2},${by - 19.5} L${bx + 1.6},${by - 16.8}" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>`;
  // Cracks run out from the jaws across the piece.
  const cracks = `<path d="M${ax + 1},${Y - 2} l5,-2 l2.5,-5 M${ax + 2},${Y + 2} l5.5,1.5 l2,5.5 M${ax + 3},${Y} l7,0.5" stroke="${LINE}" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.9"/>`;
  return legs + arm + body + claw + cracks;
}

/** One crab, at the piece's left, clamping it. `level` is the number of turns left (3, 2 or 1). */
export function pincerSvg(level: 1 | 2 | 3): string {
  const crab = oneCrab(level);
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" overflow="visible" aria-hidden="true">
    <g class="crab-l"><g transform="translate(15,0)">${crab}</g></g>
  </svg>`;
}

/** A tiny seeded random, so the wave is ragged but always the same ragged. */
function seeded(seed: number): () => number {
  let t = seed;
  return () => {
    t = (t * 1664525 + 1013904223) >>> 0;
    return t / 4294967296;
  };
}

/** The big wave: choppy water with a ragged, breaking crest on its right-hand (leading) edge, drawn on a 300 x 100 sheet. */
export function tidalWaveSvg(): string {
  const rnd = seeded(7);
  const r1 = (a: number, b: number) => a + (b - a) * rnd();
  const f = (n: number) => n.toFixed(1);
  // The surface: rolling swells with choppy noise on top, rising toward the crest.
  const top: [number, number][] = [];
  for (let x = 0; x <= 226; x += 7) {
    const rise = x > 150 ? ((x - 150) / 76) ** 2 * 16 : 0;
    top.push([x, 34 + Math.sin(x / 19) * 4 + Math.sin(x / 7.3) * 1.8 + r1(-2.2, 2.2) - rise]);
  }
  // The breaking lip: a hump that pitches forward, with ragged fingers of water thrown off its edge.
  const lip: [number, number][] = [
    [232, 14], [238, 8], [245, 5], [252, 6], [257, 2.5], [262, 7], [268, 4], [274, 9], [281, 7], [284, 13],
    [290, 14], [287, 20], [292, 24], [285, 27], [288, 33], [280, 32], [276, 37], [272, 31],
  ];
  // The hollow face under the lip, running back down to the water.
  const face: [number, number][] = [
    [266, 32], [258, 30], [250, 36], [246, 48], [247, 62], [251, 78], [256, 92], [262, 100],
  ];
  const pts = (a: [number, number][]) => a.map(([x, y]) => `L${f(x)},${f(y)}`).join(" ");
  const body = `M0,100 L0,${f(top[0][1])} ${pts(top)} ${pts(lip)} ${pts(face)} L262,100 Z`;
  // Foam: irregular clumps along the surface, a thick ragged rim on the lip, and loose flecks.
  const clump = (cx: number, cy: number, size: number) => {
    const n = 7;
    let d = "";
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rad = size * r1(0.55, 1.15);
      d += `${i ? "L" : "M"}${f(cx + Math.cos(ang) * rad * 1.5)},${f(cy + Math.sin(ang) * rad * 0.8)} `;
    }
    return `<path d="${d}Z" fill="#f4fcff" opacity="${f(r1(0.7, 0.95))}"/>`;
  };
  let foam = "";
  for (const [x, y] of top) if (rnd() < 0.55) foam += clump(x, y + 1, r1(1.6, 3.4));
  for (const [x, y] of lip) foam += clump(x, y + 2, r1(2, 4.2));
  for (let i = 0; i < 9; i++) foam += clump(r1(236, 262), r1(10, 30), r1(1, 2.4));
  let flecks = "";
  for (let i = 0; i < 16; i++) flecks += `<circle cx="${f(r1(236, 299))}" cy="${f(r1(0, 38))}" r="${f(r1(0.7, 2.1))}"/>`;
  // Streaks of foam sliding down the face and trailing across the body.
  let streaks = "";
  for (let i = 0; i < 6; i++) {
    const x0 = r1(250, 258);
    const y0 = r1(36, 50) + i * 7;
    streaks += `<path d="M${f(x0)},${f(y0)} q${f(r1(-6, 2))},${f(r1(6, 12))} ${f(r1(-3, 5))},${f(r1(14, 24))}" fill="none" stroke="#bfeaff" stroke-width="${f(r1(1, 2))}" stroke-linecap="round" opacity="0.7"/>`;
  }
  for (let i = 0; i < 5; i++) {
    const x0 = r1(40, 200);
    const y0 = r1(50, 90);
    streaks += `<path d="M${f(x0)},${f(y0)} q9,${f(r1(-5, 0))} ${f(r1(16, 28))},${f(r1(-2, 2))}" fill="none" stroke="#9edcf6" stroke-width="1.3" stroke-linecap="round" opacity="0.5"/>`;
  }
  return `<svg viewBox="0 0 300 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="tw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58bde8"/><stop offset="0.4" stop-color="#1c78bc"/><stop offset="1" stop-color="#082f66"/></linearGradient>
      <linearGradient id="twf" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#0a3a78" stop-opacity="0"/><stop offset="1" stop-color="#062a58" stop-opacity="0.55"/></linearGradient>
    </defs>
    <path d="${body}" fill="url(#tw)"/>
    <path d="M252,36 C246,50 247,70 262,100 L238,100 C240,70 238,50 244,38 Z" fill="url(#twf)"/>
    ${streaks}${foam}<g fill="#f4fcff" opacity="0.9">${flecks}</g>
  </svg>`;
}
