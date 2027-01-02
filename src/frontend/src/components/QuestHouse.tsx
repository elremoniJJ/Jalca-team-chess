import { type MutableRefObject, useEffect, useRef, useState } from "react";
import { paintFolk } from "../lib/quest/draw";
import { type Fighter, newFighter } from "../lib/quest/fight-engine";
import { paintFighter } from "../lib/quest/fighter-art";
import { heroIsFemale } from "../lib/quest/hero-gender";
import {
  BREAK_IN_REPLIES,
  type HouseDef,
  CYCLOPS_ACCUSES,
  CYCLOPS_IMPRESSED,
  OWNER_ACCUSES,
} from "../lib/quest/houses";
import { paintHouseRoom, roomGlows, roomLayout } from "../lib/quest/house-art";
import { paintTone, questTod } from "../lib/quest/tod";
import { LEPRECHAUN } from "../lib/quest/leprechaun-art";
import { SPRITES, type SpriteDef } from "../lib/sprites";
import { HostContext, type PicBox, personBox } from "./CanyonFrame";
import { ComicBubble, ComicChoices } from "./ComicBubble";
import type { PadVector } from "./MovePad";

/** The room is 256 x 256 logical pixels (like the map); the canvas shows it at twice the size. */
const S = 256;
const WALL = 80;
const DOOR_X0 = 112;
const DOOR_X1 = 144;
const DOOR_MID = 128;
const SPEED = 80;
const OWNER_WALK = 44;
/** The owner stops and accuses from about this far (pixels): the distance a fight starts from. */
const ACCUSE_DIST = 44;
/** Wandering further than a fight's distance (44 px) from the nearest point to the door started the fight. */
const LEAVE_LIMIT = 44;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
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
  onTalk: (kind: "teacher" | "leprechaun" | "cyclops") => void;
  /** The cyclops, beaten, is impressed and makes his offering. */
  onImpressed?: () => void;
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
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [, tickView] = useState(0);
  // Keep the bubbles on the people while they walk.
  useEffect(() => {
    if (!ui) return;
    const id = window.setInterval(() => tickView((v) => v + 1), 100);
    return () => window.clearInterval(id);
  }, [ui]);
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
    /** The cyclops has been beaten: he is calm and can be talked to. */
    calm: boolean;
    chase: number;
    /** The closest the player has got to the door since told to leave. */
    leaveBest: number;
  } | null>(null);
  const lastResult = useRef<"win" | "lose" | null>(null);
  const layoutRef = useRef(roomLayout(p.house));
  const todRef = useRef(questTod());

  // The first moments: where everyone stands.
  if (sim.current === null) {
    const lay = roomLayout(p.house);
    const owner = p.house.kind === "owner" || p.house.kind === "cyclops";
    sim.current = {
      phase: owner && !p.downed ? "approach" : "free",
      px: DOOR_MID,
      py: 232,
      ox: lay.occ.x,
      oy: lay.occ.y,
      ofa: 1,
      pfa: 1,
      down: p.house.kind === "owner" && p.downed,
      calm: p.house.kind === "cyclops" && p.downed,
      kickT: 0,
      fade: 0,
      hitT: 0,
      chase: 0,
      leaveBest: 9999,
    };
  }

  // The result of the fight.
  useEffect(() => {
    const s = sim.current;
    if (!s || p.result === null || p.result === lastResult.current) return;
    lastResult.current = p.result;
    if (p.result === "win" && p.house.kind === "cyclops") {
      // He does not fall: he is impressed, and makes his offering.
      s.calm = true;
      s.phase = "free";
      setUi({ speaker: p.house.owner?.name ?? "Cyclops", line: CYCLOPS_IMPRESSED });
      props.current.onDowned();
      window.setTimeout(() => {
        setUi(null);
        props.current.onImpressed?.();
      }, 2200);
    } else if (p.result === "win") {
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
      if (s && (h.kind === "teacher" || h.kind === "leprechaun" || (h.kind === "cyclops" && s.calm)) && !(h.kind === "leprechaun" && props.current.leprechaunGone)) {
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
        line: h.kind === "cyclops" ? CYCLOPS_ACCUSES : OWNER_ACCUSES,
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
                    (sim.current as NonNullable<typeof sim.current>).leaveBest = 9999;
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
        const canMove = s.phase === "free" || s.phase === "leave" || s.phase === "approach";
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
        // The owner comes after the player (a little chase round the furniture) and accuses once close enough.
        if (s.phase === "approach") {
          s.chase += dt;
          const ddx = s.px - s.ox;
          const ddy = s.py - 12 - s.oy;
          const d = Math.hypot(ddx, ddy);
          if (d <= ACCUSE_DIST || s.chase > 14) {
            ask();
          } else {
            const sx = (ddx / d) * OWNER_WALK * dt;
            const sy = (ddy / d) * OWNER_WALK * dt;
            if (!blocked(s.ox + sx, s.oy)) s.ox += sx;
            if (!blocked(s.ox, s.oy + sy)) s.oy += sy;
            if (Math.abs(ddx) > 1) s.ofa = ddx >= 0 ? 1 : -1;
          }
        }
        // Stay inside two squares of the door, or the fight begins.
        // The player is told to leave and may walk out. Only wandering off (further than a fight's distance away from
        // the door, measured from the nearest they have got to it) starts the fight.
        if (s.phase === "leave") {
          const dd = Math.hypot(s.px - DOOR_MID, s.py - 252);
          if (dd < s.leaveBest) s.leaveBest = dd;
        }
        if (s.phase === "leave" && Math.hypot(s.px - DOOR_MID, s.py - 252) > s.leaveBest + LEAVE_LIMIT) {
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
      paintHouseRoom(c, h, t, todRef.current);
      const bob = (Math.floor(walkT * 6) % 2) as 0 | 1;
      const moving = Math.abs(props.current.padRef.current.x) + Math.abs(props.current.padRef.current.y) > 0.2;
      const drawOwner = () => {
        const owner = h.owner;
        if (!owner) return;
        const f: Fighter = newFighter(0, s.ofa);
        const look = { tunic: owner.body, skin: owner.cyclops ? "#c9b87a" : "#e8b98a", hair: owner.hair, cyclops: owner.cyclops };
        c.fillStyle = "rgba(0,0,0,.3)";
        c.fillRect(Math.round(s.ox) - 6, Math.round(s.oy) - 1, 12, 2);
        if (s.down) {
          f.hp = 0;
          paintFighter(c, f, s.ox + 5, s.oy, 1, look, owner.female, 0);
        } else if (s.phase === "kick") {
          f.atk = { kind: "kick", low: false, t: 9, hit: false };
          paintFighter(c, f, s.ox, s.oy, 1, look, owner.female, 0);
        } else if (h.kind === "cyclops") {
          paintDef(c, SPRITES.cyclops, s.ox, s.oy, s.phase === "approach" ? -bob : 0);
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
        [h.kind === "owner" || h.kind === "cyclops" ? s.oy : lay.occ.y, h.kind === "owner" || h.kind === "cyclops" ? drawOwner : drawOccupant],
      ];
      drawables.sort((x, y) => x[0] - y[0]);
      const order = drawables.map((d) => d[1]);
      for (const f of order) f();
      // Indoors the time of day shows softly; fire and candles glow when it is dim outside.
      paintTone(c, todRef.current, t / 140, todRef.current === "midday" ? [] : roomGlows(h), S, 0.6);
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
    if (h.kind === "owner" || (h.kind === "cyclops" && !s.calm)) return;
    if (Math.abs(x - s.ox) < 12 && y > s.oy - 20 && y < s.oy + 3) {
      if (h.kind === "leprechaun" && props.current.leprechaunGone) return;
      if (Math.hypot(s.px - s.ox, s.py - s.oy) <= 36) {
        props.current.onTalk(h.kind);
      } else {
        props.current.onHint(h.kind === "teacher" ? "Walk up next to the witch, then tap her." : h.kind === "cyclops" ? "Walk up next to the cyclops, then tap him." : "Walk up next to the leprechaun, then tap him.");
      }
    }
  };

  return (
    <div ref={setHost} className="absolute inset-0" data-ocid="quest.house">
      <canvas
        ref={cv}
        width={S}
        height={S}
        onClick={onTap}
        aria-label="Inside the house. Walk with the pad. Tap someone next to you to talk, or tap yourself to open the bag. Walk down into the doorway to leave."
        className="block h-full w-full rounded-lg border border-border"
        style={{ imageRendering: "pixelated" }}
      />
      <HostContext.Provider value={host}>
      {ui && sim.current && (() => {
        const sm = sim.current;
        const heroBox: PicBox = personBox((sm.px / S) * 100, (sm.py / S) * 100, 12, 20, S, S);
        const ownerBox: PicBox = personBox((sm.ox / S) * 100, (sm.oy / S) * 100, 12, 20, S, S);
        // The owner's own bubble sits above the owner: the player's bubble keeps off that patch too.
        const ownerTalk: PicBox = { x: ownerBox.x + ownerBox.w / 2 - 24, y: ownerBox.y - 24, w: 48, h: 24 };
        // Not under the player either: a tail there would cross the body.
        const belowHero: PicBox = { x: heroBox.x - 3, y: heroBox.y + heroBox.h, w: heroBox.w + 6, h: 40 };
        const ownerPad: PicBox = { x: ownerBox.x, y: ownerBox.y, w: ownerBox.w, h: ownerBox.h + 2 };
        const opts = ui.choices ? ui.choices.map((ch, i) => ({ label: ch.label, onPick: ch.pick, ocid: `quest.house.reply.${i + 1}` })) : ui.button ? [{ label: ui.button.label, onPick: ui.button.pick, ocid: "quest.house.go" }] : null;
        return (
          <>
            <ComicBubble key={`o${ui.line}`} speaker={ownerBox} avoid={[heroBox]} name={ui.speaker} ocid="quest.house.bubble">
              {ui.line}
            </ComicBubble>
            {ui.you && !opts && (
              <ComicBubble key={`y${ui.you}`} speaker={heroBox} avoid={[ownerPad, ownerTalk, belowHero]} name="You" variant="hero">
                {ui.you}
              </ComicBubble>
            )}
            {opts && <ComicChoices key={`c${ui.line}`} hero={heroBox} avoid={[ownerPad, ownerTalk, belowHero]} options={opts} />}
          </>
        );
      })()}
      </HostContext.Provider>
    </div>
  );
}
