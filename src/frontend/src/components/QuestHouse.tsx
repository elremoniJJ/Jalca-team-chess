import { type MutableRefObject, useEffect, useRef, useState } from "react";
import { paintFolk } from "../lib/quest/draw";
import { type Fighter, newFighter } from "../lib/quest/fight-engine";
import { paintFighter } from "../lib/quest/fighter-art";
import { heroIsFemale } from "../lib/quest/hero-gender";
import {
  BREAK_IN_REPLIES,
  type HouseDef,
  OWNER_ACCUSES,
} from "../lib/quest/houses";
import { LEPRECHAUN } from "../lib/quest/leprechaun-art";
import { SPRITES, type SpriteDef } from "../lib/sprites";
import type { PadVector } from "./MovePad";

/** The room is 256 x 256 logical pixels (like the map); the canvas shows it at twice the size. */
const S = 256;
const WALL = 80;
const DOOR_X0 = 112;
const DOOR_X1 = 144;
const DOOR_MID = 128;
const SPEED = 80;
const OWNER_WALK = 34;
/** "More than 2 squares from the door" is 32 logical pixels. */
const LEAVE_LIMIT = 32;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** What stands in a room, by kind: the solid furniture and where the person of the house stands. */
function layout(h: HouseDef): { solid: Box[]; occ: { x: number; y: number } } {
  if (h.kind === "teacher") {
    return {
      solid: [
        { x0: 176, y0: 96, x1: 212, y1: 126 },
        { x0: 20, y0: 150, x1: 60, y1: 176 },
      ],
      occ: { x: 128, y: 124 },
    };
  }
  if (h.kind === "leprechaun") {
    return {
      solid: [
        { x0: 28, y0: 104, x1: 62, y1: 132 },
        { x0: 186, y0: 150, x1: 226, y1: 174 },
      ],
      occ: { x: 128, y: 122 },
    };
  }
  return {
    solid: [
      { x0: 18, y0: 88, x1: 78, y1: 132 },
      { x0: 168, y0: 148, x1: 224, y1: 174 },
    ],
    occ: { x: 146, y: 116 },
  };
}

const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

/** Paint one of the arena's sprite definitions with a dark outline, feet at (x, y). */
function paintDef(c: CanvasRenderingContext2D, def: SpriteDef, x: number, y: number, bob: number): void {
  const rows = def.rows;
  const w = Math.max(...rows.map((r) => r.length));
  const ox = Math.round(x - w / 2);
  const oy = Math.round(y - rows.length + bob);
  const at = (i: number, j: number) => {
    const ch = rows[j]?.[i];
    return ch && ch !== "." ? def.pal[ch] : undefined;
  };
  c.fillStyle = "#0b0b10";
  for (let j = -1; j <= rows.length; j++) {
    for (let i = -1; i <= w; i++) {
      if (at(i, j)) continue;
      if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) c.fillRect(ox + i, oy + j, 1, 1);
    }
  }
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < w; i++) {
      const col = at(i, j);
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(ox + i, oy + j, 1, 1);
    }
  }
}

/** The walls, floor and furniture. */
function paintRoomScene(c: CanvasRenderingContext2D, h: HouseDef, t: number): void {
  const forest = h.forest;
  // Back wall.
  if (forest) {
    for (let y = 0; y < WALL; y += 10) {
      rect(c, 0, y, S, 10, (y / 10) % 2 ? "#6b4423" : "#7a4f29");
      rect(c, 0, y + 8, S, 2, "#4a2e16");
    }
  } else {
    rect(c, 0, 0, S, WALL, "#d9c7a3");
    for (let x = 0; x < S; x += 24) rect(c, x + ((x / 24) % 2) * 12, 0, 1, WALL, "#c4b18a");
    rect(c, 0, 0, S, 6, "#6b4423");
    rect(c, 0, WALL - 6, S, 6, "#6b4423");
  }
  // Floor.
  rect(c, 0, WALL, S, S - WALL, forest ? "#5a3a1c" : "#8a6a3a");
  for (let y = WALL + 8; y < S; y += 14) rect(c, 0, y, S, 1, forest ? "#4a2e16" : "#74582c");
  for (let x = 0; x < S; x += 40) rect(c, x + (((x / 40) | 0) % 2) * 20, WALL, 1, S - WALL, forest ? "#4a2e16" : "#74582c");
  rect(c, 0, WALL, S, 3, "rgba(0,0,0,.2)");
  // Front wall with the doorway.
  rect(c, 0, 248, DOOR_X0, 8, "#2a1c10");
  rect(c, DOOR_X1, 248, S - DOOR_X1, 8, "#2a1c10");
  rect(c, DOOR_X0, 248, DOOR_X1 - DOOR_X0, 8, "#78b858");
  rect(c, DOOR_X0 - 2, 244, 2, 12, "#4a2e16");
  rect(c, DOOR_X1, 244, 2, 12, "#4a2e16");
  rect(c, DOOR_X0 + 2, 242, 28, 3, "#b08a4a");
  // A window.
  const wx = 190;
  rect(c, wx - 1, 17, 34, 40, "#0b0b10");
  rect(c, wx + 1, 19, 30, 36, forest ? "#7fc0a0" : "#8cc3e8");
  rect(c, wx + 15, 19, 2, 36, "#6b4423");
  rect(c, wx + 1, 36, 30, 2, "#6b4423");

  if (h.kind === "teacher") {
    // Bookshelf on the wall, a cauldron, a rug and a broom.
    rect(c, 22, 12, 70, 62, "#0b0b10");
    rect(c, 24, 14, 66, 58, "#5a3a1c");
    for (let row = 0; row < 3; row++) {
      rect(c, 24, 14 + row * 19 + 17, 66, 2, "#3a2410");
      for (let i = 0; i < 9; i++) rect(c, 26 + i * 7, 16 + row * 19 + (i % 3), 5, 15 - (i % 3), ["#a33a2c", "#3a6ab0", "#7a4bb8", "#e0b63a", "#3f8a4a"][(i + row) % 5]);
    }
    rect(c, 176, 106, 36, 20, "#0b0b10");
    rect(c, 178, 108, 32, 16, "#2c2c34");
    rect(c, 180, 104, 28, 6, "#4a4a54");
    const b = Math.floor(t / 300) % 3;
    rect(c, 184 + b * 6, 100 - (b % 2) * 2, 4, 4, "#7fc46a");
    rect(c, 196 - b * 4, 97, 3, 3, "#a6e08a");
    rect(c, 176, 124, 4, 3, "#8a8a94");
    rect(c, 208, 124, 4, 3, "#8a8a94");
    rect(c, 20, 150, 40, 26, "#0b0b10");
    rect(c, 22, 152, 36, 22, "#7a4bb8");
    rect(c, 26, 156, 28, 14, "#5a3590");
    rect(c, 36, 160, 8, 6, "#e0b63a");
    rect(c, 224, 160, 3, 40, "#0b0b10");
    rect(c, 225, 160, 1, 40, "#8a5a2a");
    rect(c, 220, 198, 10, 6, "#c79a44");
  } else if (h.kind === "leprechaun") {
    // A pot of gold, a clover rug, mushrooms and a small rainbow.
    rect(c, 28, 104, 34, 28, "#0b0b10");
    rect(c, 30, 110, 30, 20, "#2c2c34");
    rect(c, 28, 106, 34, 8, "#3a3a44");
    for (let i = 0; i < 5; i++) rect(c, 32 + i * 5, 100 + ((i * 3) % 4), 5, 5, i % 2 ? "#f4c430" : "#b98a14");
    rect(c, 186, 150, 40, 24, "#0b0b10");
    rect(c, 188, 152, 36, 20, "#2e8b3a");
    rect(c, 192, 156, 28, 12, "#1b5e25");
    rect(c, 204, 160, 4, 4, "#f4c430");
    for (const [x, y] of [[96, 190], [160, 200], [70, 220]] as [number, number][]) {
      rect(c, x, y, 8, 3, "#a33a2c");
      rect(c, x + 2, y + 3, 4, 5, "#f4f4f0");
      rect(c, x + 2, y, 1, 1, "#ffffff");
      rect(c, x + 5, y + 1, 1, 1, "#ffffff");
    }
    const bands = ["#d23a3a", "#e8892c", "#f4c430", "#3f9a4a", "#3a6ab0", "#7a4bb8"];
    bands.forEach((b, i) => rect(c, 100 + i, 24 - i, 1, 1, b));
    for (let i = 0; i < 6; i++) rect(c, 24 + i * 4, 40 - Math.abs(i - 2) * 3 + 6, 4, 3, bands[i]);
  } else {
    // A bed, a table with stools, and the hearth.
    rect(c, 18, 88, 60, 44, "#0b0b10");
    rect(c, 20, 90, 56, 40, forest ? "#8a6a4a" : "#c9a06a");
    rect(c, 20, 90, 14, 40, "#e8e0d0");
    rect(c, 36, 96, 38, 34, forest ? "#6a4a3a" : "#a04a4a");
    rect(c, 36, 96, 38, 4, "#c06a6a");
    rect(c, 168, 148, 56, 26, "#0b0b10");
    rect(c, 170, 150, 52, 22, "#9a6a34");
    rect(c, 170, 150, 52, 3, "#b88a4a");
    rect(c, 176, 162, 8, 7, "#e8e0d0");
    rect(c, 206, 158, 8, 6, "#a33a2c");
    rect(c, 158, 160, 8, 10, "#6b4423");
    rect(c, 226, 160, 8, 10, "#6b4423");
    rect(c, 120, 30, 42, 42, "#0b0b10");
    rect(c, 122, 32, 38, 40, "#6a6a72");
    rect(c, 128, 44, 26, 28, "#1c120a");
    const f = Math.floor(t / 180) % 3;
    rect(c, 134, 58 - f, 14, 10 + f, "#e8892c");
    rect(c, 138, 54 - f, 6, 10 + f, "#ffe27a");
    rect(c, 238, 40, 12, 26, "#8a5a2a");
    rect(c, 240, 42, 8, 6, "#e0b63a");
  }
}

interface Ui {
  speaker: string;
  /** What the player just said, shown first. */
  you?: string;
  line: string;
  choices?: { label: string; pick: () => void }[];
  button?: { label: string; pick: () => void };
}

export interface QuestHouseProps {
  house: HouseDef;
  padRef: MutableRefObject<PadVector>;
  nudgeRef: MutableRefObject<{ x: number; y: number; until: number }>;
  /** A talk, the bag, or the fight is open: the room stands still. */
  paused: boolean;
  /** The owner was already beaten on this visit. */
  downed: boolean;
  /** "win" or "lose" once the fight is over (null before and after). */
  result: "win" | "lose" | null;
  onTalk: (kind: "teacher" | "leprechaun") => void;
  onBag: () => void;
  onHint: (text: string) => void;
  onFight: () => void;
  onDowned: () => void;
  onExit: () => void;
  teacherId: string;
  /** The leprechaun has left: his house is empty. */
  leprechaunGone?: boolean;
}

type Phase = "approach" | "accuse" | "answer" | "leave" | "fightwarn" | "fight" | "kick" | "free" | "exit";

/**
 * Inside a house. The player walks about with the pad and leaves by walking down into the doorway. The witch and the
 * leprechaun are at home and are talked to by tapping them when close. In any other house the owner walks up to the
 * player and accuses them of breaking in; unless the player leaves at once, there is a fight.
 */
export function QuestHouse(p: QuestHouseProps) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const [ui, setUi] = useState<Ui | null>(null);
  const props = useRef(p);
  props.current = p;
  const sim = useRef<{
    phase: Phase;
    px: number;
    py: number;
    ox: number;
    oy: number;
    ofa: 1 | -1;
    pfa: 1 | -1;
    down: boolean;
    kickT: number;
    fade: number;
    hitT: number;
  } | null>(null);
  const lastResult = useRef<"win" | "lose" | null>(null);
  const layoutRef = useRef(layout(p.house));

  // The first moments: where everyone stands.
  if (sim.current === null) {
    const lay = layout(p.house);
    const owner = p.house.kind === "owner";
    sim.current = {
      phase: owner && !p.downed ? "approach" : "free",
      px: DOOR_MID,
      py: 232,
      ox: lay.occ.x,
      oy: lay.occ.y,
      ofa: 1,
      pfa: 1,
      down: owner && p.downed,
      kickT: 0,
      fade: 0,
      hitT: 0,
    };
  }

  // The result of the fight.
  useEffect(() => {
    const s = sim.current;
    if (!s || p.result === null || p.result === lastResult.current) return;
    lastResult.current = p.result;
    if (p.result === "win") {
      s.down = true;
      s.phase = "free";
      setUi(null);
      props.current.onDowned();
    } else {
      s.phase = "kick";
      s.kickT = 0;
      setUi(null);
    }
  }, [p.result]);

  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const female = heroIsFemale();
    const looks = { tunic: "#2b6cc4", skin: "#f1c9a0", hair: female ? "#2a1a14" : "#3a2416" };
    let raf = 0;
    let last = performance.now();
    let walkT = 0;
    const lay = layoutRef.current;
    const blocked = (x: number, y: number): boolean => {
      const h = props.current.house;
      const b = { x0: x - 5, x1: x + 5, y0: y - 4, y1: y };
      if (y < WALL + 14 || x < 12 || x > S - 12) return true;
      if (y > 246 && !(x > DOOR_X0 + 6 && x < DOOR_X1 - 6)) return true;
      if (y > 258) return false;
      for (const f of lay.solid) if (b.x1 > f.x0 && b.x0 < f.x1 && b.y1 > f.y0 && b.y0 < f.y1) return true;
      const s = sim.current;
      if (s && h.kind !== "owner" && !(h.kind === "leprechaun" && props.current.leprechaunGone)) {
        if (b.x1 > s.ox - 6 && b.x0 < s.ox + 6 && b.y1 > s.oy - 4 && b.y0 < s.oy) return true;
      }
      return false;
    };

    const ask = () => {
      const s = sim.current as NonNullable<typeof sim.current>;
      const h = props.current.house;
      const name = h.owner?.name ?? "Owner";
      s.phase = "accuse";
      setUi({
        speaker: name,
        line: OWNER_ACCUSES,
        choices: BREAK_IN_REPLIES.map((r) => ({
          label: r.say,
          pick: () => {
            const z = sim.current as NonNullable<typeof sim.current>;
            z.phase = "answer";
            setUi({
              speaker: name,
              you: r.say,
              line: r.answer,
              button: r.fightNow
                ? {
                    label: "Fight!",
                    pick: () => startFight(),
                  }
                : {
                    label: "Go",
                    pick: () => {
                      (sim.current as NonNullable<typeof sim.current>).phase = "leave";
                      setUi({ speaker: name, you: r.say, line: r.answer });
                    },
                  },
            });
          },
        })),
      });
    };
    const startFight = () => {
      const s = sim.current as NonNullable<typeof sim.current>;
      s.phase = "fight";
      setUi(null);
      props.current.onFight();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = sim.current as NonNullable<typeof sim.current>;
      const h = props.current.house;
      const halted = props.current.paused || s.phase === "fight";
      if (!halted) {
        walkT += dt;
        // The player.
        const nud = props.current.nudgeRef.current;
        const pv = props.current.padRef.current;
        let vx = Math.abs(pv.x) > 0.15 || Math.abs(pv.y) > 0.15 ? pv.x : 0;
        let vy = Math.abs(pv.x) > 0.15 || Math.abs(pv.y) > 0.15 ? pv.y : 0;
        if (vx === 0 && vy === 0 && nud.until > now) {
          vx = nud.x;
          vy = nud.y;
        }
        const canMove = s.phase === "free" || s.phase === "leave";
        if (canMove && (vx !== 0 || vy !== 0)) {
          const len = Math.hypot(vx, vy);
          const k = Math.min(1, len);
          const dx = (vx / len) * k * SPEED * dt;
          const dy = (vy / len) * k * SPEED * dt;
          if (!blocked(s.px + dx, s.py)) s.px += dx;
          if (!blocked(s.px, s.py + dy)) s.py += dy;
          if (Math.abs(dx) > 0.01) s.pfa = dx > 0 ? 1 : -1;
          // Walking down into the doorway leaves.
          if (s.py >= 246 && vy > 0.3 && s.px > DOOR_X0 + 6 && s.px < DOOR_X1 - 6 && s.phase !== "exit") {
            s.phase = "exit";
            s.fade = 0;
          }
        }
        // The owner comes over and accuses.
        if (s.phase === "approach") {
          const tx = s.px;
          const ty = s.py - 26;
          const ddx = tx - s.ox;
          const ddy = ty - s.oy;
          const d = Math.hypot(ddx, ddy);
          if (d > 3) {
            s.ox += (ddx / d) * OWNER_WALK * dt;
            s.oy += (ddy / d) * OWNER_WALK * dt;
            s.ofa = ddx >= 0 ? 1 : -1;
          } else {
            ask();
          }
        }
        // Stay inside two squares of the door, or the fight begins.
        if (s.phase === "leave" && Math.hypot(s.px - DOOR_MID, s.py - 252) > LEAVE_LIMIT) {
          s.phase = "fightwarn";
          s.hitT = 0;
          setUi({ speaker: h.owner?.name ?? "Owner", line: "No you won't! Time to fight!" });
        }
        if (s.phase === "fightwarn") {
          s.hitT += dt;
          if (s.hitT > 1.1) startFight();
        }
        if (s.phase === "kick") {
          s.kickT += dt;
          if (s.kickT > 2.4) {
            s.phase = "exit";
            s.fade = 1;
          }
        }
        if (s.phase === "exit") {
          s.fade += dt * 2.4;
          if (s.fade >= 1.6) {
            s.phase = "free";
            props.current.onExit();
            return;
          }
        }
      }

      // ---- drawing ----
      const t = now;
      paintRoomScene(c, h, t);
      const bob = (Math.floor(walkT * 6) % 2) as 0 | 1;
      const moving = Math.abs(props.current.padRef.current.x) + Math.abs(props.current.padRef.current.y) > 0.2;
      const drawOwner = () => {
        const owner = h.owner;
        if (!owner) return;
        const f: Fighter = newFighter(0, s.ofa);
        const look = { tunic: owner.body, skin: "#e8b98a", hair: owner.hair };
        c.fillStyle = "rgba(0,0,0,.3)";
        c.fillRect(Math.round(s.ox) - 6, Math.round(s.oy) - 1, 12, 2);
        if (s.down) {
          f.hp = 0;
          paintFighter(c, f, s.ox + 5, s.oy, 1, look, owner.female, 0);
        } else if (s.phase === "kick") {
          f.atk = { kind: "kick", low: false, t: 9, hit: false };
          paintFighter(c, f, s.ox, s.oy, 1, look, owner.female, 0);
        } else {
          paintFolk(c, Math.round(s.ox) - 7, Math.round(s.oy) - 16 - (s.phase === "approach" ? bob : 0), 1, owner.body, "#e8b98a", owner.hair, owner.female ? "female" : "male");
        }
      };
      const drawPlayer = () => {
        c.fillStyle = "rgba(0,0,0,.3)";
        if (s.phase === "kick") {
          const u = Math.min(1, Math.max(0, (s.kickT - 0.7) / 1.0));
          const sx = s.px;
          const sy = s.py;
          const x = sx + (DOOR_MID - sx) * u;
          const y = sy + (256 - sy) * u;
          const arc = Math.sin(u * Math.PI) * 26;
          const pf: Fighter = newFighter(0, s.pfa);
          pf.stun = 5;
          c.fillRect(Math.round(x) - 6, Math.round(y) - 1, 12, 2);
          if (s.kickT > 0.5) paintFighter(c, pf, x, y - arc, 1, looks, female, 0);
          else paintFolk(c, Math.round(x) - 7, Math.round(y) - 16, 1, looks.tunic, looks.skin, looks.hair, female ? "female" : "male");
          return;
        }
        c.fillRect(Math.round(s.px) - 6, Math.round(s.py) - 1, 12, 2);
        paintFolk(c, Math.round(s.px) - 7, Math.round(s.py) - 16 - (moving ? bob : 0), 1, looks.tunic, looks.skin, looks.hair, female ? "female" : "male");
      };
      const drawOccupant = () => {
        if (h.kind === "teacher") paintDef(c, SPRITES[props.current.teacherId] ?? SPRITES.witch, lay.occ.x, lay.occ.y, (Math.floor(t / 400) % 2) * -1);
        else if (h.kind === "leprechaun" && !props.current.leprechaunGone) paintDef(c, LEPRECHAUN, lay.occ.x, lay.occ.y, (Math.floor(t / 400) % 2) * -1);
      };
      if (s.phase === "kick") {
        // The owner runs to the player and kicks.
        const f0 = Math.min(1, s.kickT / 0.5);
        if (s.kickT < 0.5) {
          s.ox += ((s.px + (s.px > s.ox ? -13 : 13)) - s.ox) * 0.2 * f0;
          s.oy += (s.py - s.oy) * 0.2 * f0;
          s.ofa = s.px >= s.ox ? 1 : -1;
        }
      }
      // Whoever is lower on the screen is in front.
      const drawables: [number, () => void][] = [
        [s.py, drawPlayer],
        [h.kind === "owner" ? s.oy : lay.occ.y, h.kind === "owner" ? drawOwner : drawOccupant],
      ];
      drawables.sort((x, y) => x[0] - y[0]);
      const order = drawables.map((d) => d[1]);
      for (const f of order) f();
      if (s.phase === "exit" || s.fade > 0) {
        c.fillStyle = `rgba(0,0,0,${Math.min(1, s.fade)})`;
        c.fillRect(0, 0, S, S);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (!s || props.current.paused) return;
    const rc = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rc.left) / rc.width) * S;
    const y = ((e.clientY - rc.top) / rc.height) * S;
    const h = props.current.house;
    if (Math.abs(x - s.px) < 12 && y > s.py - 20 && y < s.py + 3) {
      props.current.onBag();
      return;
    }
    if (h.kind === "owner") return;
    const lay = layoutRef.current;
    if (Math.abs(x - lay.occ.x) < 12 && y > lay.occ.y - 20 && y < lay.occ.y + 3) {
      if (h.kind === "leprechaun" && props.current.leprechaunGone) return;
      if (Math.hypot(s.px - lay.occ.x, s.py - lay.occ.y) <= 36) {
        props.current.onTalk(h.kind);
      } else {
        props.current.onHint(h.kind === "teacher" ? "Walk up next to the witch, then tap her." : "Walk up next to the leprechaun, then tap him.");
      }
    }
  };

  const btn = "w-full rounded-md border border-white/40 bg-black/60 px-3 py-1.5 text-left text-sm text-white hover:bg-black/80";
  return (
    <div className="absolute inset-0" data-ocid="quest.house">
      <canvas
        ref={cv}
        width={S}
        height={S}
        onClick={onTap}
        aria-label="Inside the house. Walk with the pad. Tap someone next to you to talk, or tap yourself to open the bag. Walk down into the doorway to leave."
        className="block h-full w-full rounded-lg border border-border"
        style={{ imageRendering: "pixelated" }}
      />
      {ui && (
        <div className="pointer-events-none absolute left-2 right-2 top-2 space-y-1" data-ocid="quest.house.bubble">
          <div className="pointer-events-auto rounded-lg border border-white/30 bg-black/75 px-3 py-2 text-sm text-white">
            {ui.you && (
              <p>
                <span className="font-semibold">You:</span> “{ui.you}”
              </p>
            )}
            <p>
              <span className="font-semibold">{ui.speaker}:</span> “{ui.line}”
            </p>
          </div>
          {ui.choices && (
            <div className="pointer-events-auto space-y-1">
              {ui.choices.map((ch, i) => (
                <button key={ch.label} type="button" onClick={ch.pick} data-ocid={`quest.house.reply.${i + 1}`} className={btn}>
                  {ch.label}
                </button>
              ))}
            </div>
          )}
          {ui.button && (
            <div className="pointer-events-auto">
              <button type="button" onClick={ui.button.pick} data-ocid="quest.house.go" className={btn}>
                {ui.button.label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
