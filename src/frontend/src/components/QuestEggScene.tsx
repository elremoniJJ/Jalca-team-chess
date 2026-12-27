import { useEffect, useMemo, useRef, useState } from "react";
import { LOOKS, drawPerson } from "../lib/quest/forum/art";
import { EGG_CROWD } from "../lib/quest/forum/egg";
import { EH, EW, FACADE, GROUND_Y, type Splat, drawAgent, drawBackdrop, drawEgg, drawGhostMayor, drawMatrix, drawSplat } from "../lib/quest/forum/egg-art";

interface Props {
  /** The people who joined the hero (their ids), in the order they follow him. */
  party: string[];
  /** The thing the hero was holding, if any (Henn puts it in the bag). */
  heldName?: string | null;
  /** Called when Henn takes the held thing: the town should stop showing it in his hands. */
  onStash: () => void;
  /** The scene is over. `done` is true when the egging happened; false when the hero walked away. */
  onDone: (done: boolean) => void;
}

type Phase = "march" | "hand" | "choose" | "throw" | "ghost" | "clean" | "end";
type Mode = 0 | 1 | 2 | 3;
type Team = "hero" | "henn" | "party" | "crowd";
interface Person {
  id: string;
  team: Team;
  x: number;
  y: number;
  tx: number;
  ty: number;
  face: number;
  eggs: number;
  waiting: boolean;
  fled: boolean;
}
interface Egg {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t0: number;
  dur: number;
}
interface Agent {
  x: number;
  y: number;
  tx: number;
  ty: number;
  scrub: number;
  state: "in" | "work" | "out";
  face: number;
}
interface Line {
  who: string;
  text: string;
  /** Moves on by itself after this many seconds (when set). */
  auto?: number;
  choices?: { label: string; id: string }[];
}

const NAMES: Record<string, string> = {
  hero: "You", henn: "Henn", dionysus: "Dionysus", webtree: "WebTree", lorimer: "Lorimer", zackds: "ZackDS", cow: "cowlevel", spoon: "Spoon",
  roboklop: "Roboklop", tmin: "Tmin", jaxopaxo: "Jaxopaxo", henrysuso: "Henry_Suso", georgia: "ICP_Georgia", charm: "charm", agnostic: "Agnostic", mechanisus: "MechanisusAF",
};

const btn = "rounded-lg border border-white/50 bg-black/60 px-3 py-1.5 text-sm text-white hover:bg-white/15";
const btnGold = "rounded-lg border border-amber-200/70 bg-black/60 px-3 py-1.5 text-sm text-amber-100 hover:bg-white/15";

/**
 * Henn's egging, the second half of his quest: the march to the mansion, five eggs each, the hero's choice, the throwing,
 * the ghost of the mayor ("That's not very nice..."), then green 1s and 0s and small agents who scrub the mansion clean
 * while the crowd runs home.
 */
export function QuestEggScene({ party, heldName, onStash, onDone }: Props) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const stashRef = useRef(onStash);
  stashRef.current = onStash;

  // Everyone in the scene: Henn, the hero, the party and the crowd, each with a place in the arc in front of the mansion.
  const people = useRef<Person[]>([]);
  if (people.current.length === 0) {
    const slots: [number, number][] = [];
    for (const y of [176, 196, 216, 236]) for (const x of [34, 72, 110, 148]) slots.push([x, y]);
    const ids: [string, Team][] = [
      ...party.map((id): [string, Team] => [id, "party"]),
      ...EGG_CROWD.map((id): [string, Team] => [id, "crowd"]),
    ];
    const list: Person[] = [];
    const mk = (id: string, team: Team, tx: number, ty: number, i: number): Person => ({
      id, team, x: -30 - i * 24, y: ty, tx, ty, face: 1, eggs: 0, waiting: team === "party", fled: false,
    });
    list.push(mk("henn", "henn", 196, 212, 0));
    list.push(mk("hero", "hero", 160, 238, 1));
    // The party stands nearest the hero, the crowd behind and further away.
    const near = slots.filter(([x, y]) => x >= 110 && y >= 196 && !(x === 148 && y === 236) && !(x === 148 && y === 216)).concat(slots.filter(([x]) => x >= 110));
    const used = new Set<string>(["148,236", "148,216"]);
    const take = (): [number, number] => {
      for (const s of near.concat(slots)) if (!used.has(s.join())) { used.add(s.join()); return s; }
      return [20, 250];
    };
    ids.forEach(([id, team], i) => {
      const [x, y] = take();
      list.push(mk(id, team, x, y, i + 2));
    });
    people.current = list;
  }

  const S = useRef({
    phase: "march" as Phase,
    pt: 0,
    T: 0,
    mode: 0 as Mode,
    splats: [] as Splat[],
    eggs: [] as Egg[],
    queue: [] as string[],
    nextThrow: 0,
    partyStarted: false,
    restFast: false,
    agents: [] as Agent[],
    ghostA: 0,
    matrixK: 0,
    ghostLine: false,
    fledAt: -1,
    walking: true,
    seed: 1,
  });
  const [ui, setUi] = useState<{ phase: Phase; line: Line | null; heroEggs: number; pending: boolean; mode: Mode; canWalk: boolean }>({
    phase: "march", line: null, heroEggs: 0, pending: false, mode: 0, canWalk: false,
  });
  const lineQueue = useRef<Line[]>([]);
  const afterLines = useRef<(() => void) | null>(null);
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const patch = (p: Partial<typeof ui>) => {
    uiRef.current = { ...uiRef.current, ...p };
    setUi(uiRef.current);
  };

  const say = (lines: Line[], then?: () => void) => {
    lineQueue.current = lines.slice(1);
    afterLines.current = then ?? null;
    patch({ line: lines[0] });
  };
  const nextLine = () => {
    const n = lineQueue.current.shift();
    if (n) return patch({ line: n });
    patch({ line: null });
    const f = afterLines.current;
    afterLines.current = null;
    f?.();
  };
  const by = (id: string) => people.current.find((p) => p.id === id) as Person;
  const heroEggs = () => by("hero").eggs;
  const sync = () => patch({ heroEggs: heroEggs() });

  const throwFrom = (p: Person, tx?: number, ty?: number) => {
    const s = S.current;
    if (p.eggs <= 0) return false;
    p.eggs -= 1;
    const x1 = tx ?? FACADE.x + 10 + Math.random() * (FACADE.w - 20);
    const y1 = ty ?? FACADE.y + 8 + Math.random() * (FACADE.h - 24);
    s.eggs.push({ x0: p.x + 5, y0: p.y - 12, x1, y1, t0: s.T, dur: 0.55 + Math.random() * 0.15 });
    return true;
  };
  const startGroup = (ids: string[]) => {
    const s = S.current;
    for (const id of ids) if (!s.queue.includes(id)) s.queue.push(id);
  };
  const crowdIds = () => people.current.filter((p) => p.team === "crowd").map((p) => p.id);
  const partyIds = () => people.current.filter((p) => p.team === "party").map((p) => p.id);

  // ---- The story, line by line ----
  const startHand = () => {
    const s = S.current;
    s.phase = "hand";
    s.pt = 0;
    patch({ phase: "hand" });
    const lines: Line[] = [
      { who: "Henn", text: "There it is. The mayor's mansion. All those fine white walls, and not one of them has ever been touched by an honest hand." },
      { who: "Henn", text: "Eggs for everyone! Five each. Take them." },
    ];
    if (heldName) lines.push({ who: "", text: `Henn takes your ${heldName} and puts it in your bag, then puts five eggs in your hands.` });
    else lines.push({ who: "", text: "Henn puts five eggs in your hands, and in everyone else's." });
    say(lines, () => {
      if (heldName) stashRef.current();
      for (const p of people.current) p.eggs = 5;
      sync();
      patch({ phase: "choose" });
      S.current.phase = "choose";
      say([
        {
          who: "Henn",
          text: "You throw first, friend. This is your quest, after all.",
          choices: [
            { label: "Throw eggs", id: "1" },
            { label: "I'm not throwing first. You throw first.", id: "2" },
            { label: "I change my mind", id: "3" },
          ],
        },
      ]);
    });
  };

  const choose = (id: string) => {
    const s = S.current;
    patch({ line: null });
    lineQueue.current = [];
    afterLines.current = null;
    s.phase = "throw";
    patch({ phase: "throw" });
    if (id === "1") {
      s.mode = 1;
      patch({ mode: 1, canWalk: false });
      say([{ who: "Henn", text: "That's the spirit! Tap the mansion to throw. Aim wherever you like.", auto: 3.2 }]);
      return;
    }
    if (id === "2") {
      s.mode = 2;
      patch({ mode: 2, canWalk: false });
      say([{ who: "Henn", text: "Cluck, cluck, cluck! Look at the chicken! All right, I will show you how it is done.", auto: 3.2 }], () => startGroup(["henn", ...crowdIds()]));
      return;
    }
    s.mode = 3;
    patch({ mode: 3, canWalk: true });
    // Henn takes the eggs back, from the hero and from the hero's party.
    const henn = by("henn");
    for (const p of people.current) {
      if (p.team === "hero" || p.team === "party") {
        henn.eggs += p.eggs;
        p.eggs = 0;
      }
    }
    sync();
    say(
      [{ who: "Henn", text: "Chicken! Give me those. I will throw them myself, and so will everyone who isn't a coward.", auto: 3.2 }],
      () => startGroup(["henn", ...crowdIds()]),
    );
  };

  const changeMindAgain = () => {
    const s = S.current;
    if (s.mode !== 3) return;
    const henn = by("henn");
    for (const p of people.current) {
      if (p.team === "hero" || p.team === "party") {
        const back = Math.min(5, henn.eggs);
        // If Henn has already thrown them, the hero's side still gets five: Henn finds more.
        p.eggs = 5;
        henn.eggs -= back;
      }
    }
    s.mode = 2;
    patch({ mode: 2, canWalk: false });
    sync();
    say([{ who: "Henn", text: "That's right, get on the right side of history!", auto: 2.6 }]);
  };

  const tap = (x: number, y: number) => {
    const s = S.current;
    if (s.phase !== "throw" || uiRef.current.line?.choices) return;
    const hero = by("hero");
    if (hero.eggs <= 0) return;
    const tx = Math.max(FACADE.x + 6, Math.min(FACADE.x + FACADE.w - 6, x));
    const ty = Math.max(FACADE.y + 6, Math.min(FACADE.y + FACADE.h - 10, y));
    if (s.mode === 1 && !s.partyStarted) {
      s.partyStarted = true;
      startGroup(["henn", ...partyIds(), ...crowdIds()]);
    }
    if (s.mode === 2 && !s.partyStarted) {
      s.partyStarted = true;
      startGroup(partyIds());
    }
    throwFrom(hero, tx, ty);
    sync();
  };

  const throwRest = () => {
    const s = S.current;
    const hero = by("hero");
    if (s.mode === 1 && !s.partyStarted) {
      s.partyStarted = true;
      startGroup(["henn", ...partyIds(), ...crowdIds()]);
    }
    if (s.mode === 2 && !s.partyStarted) {
      s.partyStarted = true;
      startGroup(partyIds());
    }
    s.restFast = true;
    if (hero.eggs > 0 && !s.queue.includes("hero")) s.queue.unshift("hero");
    patch({ pending: false });
  };

  const beginGhost = () => {
    const s = S.current;
    s.phase = "ghost";
    s.pt = 0;
    s.ghostLine = false;
    patch({ phase: "ghost", pending: false, canWalk: false, line: null });
  };
  const beginClean = () => {
    const s = S.current;
    s.phase = "clean";
    s.pt = 0;
    patch({ phase: "clean", line: null });
    // Henn and the crowd run for the town centre; the hero and the party stay.
    s.fledAt = s.T;
    for (const p of people.current) {
      if (p.team === "henn" || p.team === "crowd") {
        p.fled = true;
        p.tx = -60;
        p.face = -1;
      }
    }
    // Six agents arrive from the right.
    s.agents = Array.from({ length: 6 }, (_, i) => ({ x: EW + 12 + i * 16, y: GROUND_Y + 14 + (i % 3) * 6, tx: 0, ty: 0, scrub: 0, state: "in" as const, face: -1 }));
    say([{ who: "Henn", text: "Run! Agents! Back to the town centre, everybody!", auto: 2.4 }]);
  };

  // ---- The picture ----
  useEffect(() => {
    const cv = cvRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = S.current;
      s.T += dt;
      s.pt += dt;
      const T = s.T;

      // Movement.
      let moving = false;
      for (const p of people.current) {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const d = Math.hypot(dx, dy);
        const sp = p.fled ? 150 : 62;
        if (d > 1) {
          const k = Math.min(1, (sp * dt) / d);
          p.x += dx * k;
          p.y += dy * k;
          moving = true;
        }
      }
      s.walking = moving;
      if (s.phase === "march" && !moving) startHand();

      // Eggs in flight, and where they land.
      for (let i = s.eggs.length - 1; i >= 0; i--) {
        const e = s.eggs[i];
        if (T - e.t0 >= e.dur) {
          s.splats.push({ x: e.x1, y: e.y1, r: 5 + Math.floor(Math.random() * 4), born: T, seed: Math.random() * 6, gone: 0 });
          if (s.splats.length > 160) s.splats.shift();
          s.eggs.splice(i, 1);
        }
      }

      // The throwing queue: one person at a time, until each has no eggs left.
      if (s.phase === "throw" && s.queue.length && T >= s.nextThrow) {
        const p = by(s.queue[0]);
        if (p && p.eggs > 0) {
          throwFrom(p);
          s.nextThrow = T + (s.restFast ? 0.09 : p.team === "hero" ? 0.14 : 0.2);
          if (p.team === "hero") sync();
        } else s.queue.shift();
      }
      if (s.phase === "throw" && !uiRef.current.line?.choices) {
        const crowdLeft = people.current.some((p) => p.eggs > 0 && !(p.waiting && !s.partyStarted) && p.team !== "hero");
        const busy = s.queue.length > 0 || s.eggs.length > 0 || crowdLeft;
        const heroLeft = heroEggs() > 0;
        const waitingParty = (s.mode === 1 || s.mode === 2) && !s.partyStarted && people.current.some((p) => p.team === "party" && p.eggs > 0);
        if (!busy && !heroLeft && !waitingParty) beginGhost();
        else if (!busy && (heroLeft || waitingParty) && !uiRef.current.pending && s.mode !== 3) patch({ pending: true });
        else if (!busy && s.mode === 3 && !uiRef.current.line) beginGhost();
      }

      // The ghost, the digital rain and the agents.
      if (s.phase === "ghost") {
        s.ghostA = Math.min(0.92, s.pt / 2.5);
        if (s.pt > 2.6 && !s.ghostLine) {
          s.ghostLine = true;
          say([{ who: "Mayor DOM", text: "That's not very nice...", auto: 2.6 }], () => beginClean());
        }
      }
      if (s.phase === "clean") {
        s.matrixK = Math.min(1, s.pt / 1.5);
        s.ghostA = Math.max(0, 0.92 - s.pt / 6);
        const open = s.splats.filter((sp) => sp.gone < 1);
        for (const a of s.agents) {
          if (a.state === "in") {
            if (a.tx === 0 || Math.hypot(a.x - a.tx, a.y - a.ty) < 2) {
              const sp = open[Math.floor(Math.random() * open.length)];
              if (!sp) {
                a.state = "out";
                continue;
              }
              a.tx = sp.x + 8;
              a.ty = Math.min(sp.y + 14, GROUND_Y + 20);
              a.scrub = 0;
            }
            const dx = a.tx - a.x;
            const dy = a.ty - a.y;
            const d = Math.hypot(dx, dy);
            if (d > 2) {
              a.x += (dx / d) * 120 * dt;
              a.y += (dy / d) * 120 * dt;
              a.face = dx < 0 ? -1 : 1;
            } else a.state = "work";
          } else if (a.state === "work") {
            a.scrub += dt;
            // Scrub everything near the sponge.
            for (const sp of s.splats) if (sp.gone < 1 && Math.hypot(sp.x + 8 - a.x, sp.y + 14 - a.y) < 46) sp.gone = Math.min(1, sp.gone + dt * 3);
            if (a.scrub > 0.5) {
              a.state = "in";
              a.tx = 0;
            }
          } else {
            a.x += 70 * dt;
            a.face = 1;
          }
        }
        const allClean = s.splats.every((sp) => sp.gone >= 1);
        if (allClean && s.agents.every((a) => a.state !== "work")) {
          for (const a of s.agents) a.state = "out";
        }
        if (allClean && s.pt > 3 && !uiRef.current.line && s.agents.every((a) => a.x > EW + 10)) {
          s.phase = "end";
          patch({ phase: "end" });
          say([{ who: "", text: "The mansion is spotless again, as if nothing had happened. Henn and the others have gone back to the town centre." }]);
        }
      }

      // Draw.
      drawBackdrop(g, T);
      for (const sp of s.splats) drawSplat(g, sp, T);
      // The ghost, above the mansion, covering a little more than its top half.
      if (s.ghostA > 0) drawGhostMayor(g, FACADE.x + FACADE.w / 2, 0, s.ghostA, T);
      drawMatrix(g, T, s.matrixK);
      const order = [...people.current].filter((p) => p.x > -20 && p.x < EW).sort((a, b) => a.y - b.y);
      for (const p of order) {
        const look = p.id === "hero" ? LOOKS.hero : LOOKS[p.id];
        if (!look) continue;
        const walking = Math.hypot(p.tx - p.x, p.ty - p.y) > 1;
        const step = walking ? (Math.floor(T * 8 + p.y) % 2 === 0 ? 1 : 2) : 0;
        const throwing = s.eggs.some((e) => Math.abs(e.x0 - 5 - p.x) < 1 && Math.abs(e.y0 + 12 - p.y) < 1 && T - e.t0 < 0.2);
        drawPerson(g, look, Math.round(p.x), Math.round(p.y), p.face, step, throwing ? -2 : walking && step === 1 ? -1 : 0);
      }
      for (const a of s.agents) drawAgent(g, Math.round(a.x), Math.round(a.y), a.face, a.state === "work" ? Math.sin(T * 24) : 0, T);
      for (const e of s.eggs) {
        const k = Math.min(1, (T - e.t0) / e.dur);
        drawEgg(g, e.x0 + (e.x1 - e.x0) * k, e.y0 + (e.y1 - e.y0) * k - Math.sin(k * Math.PI) * 46);
      }
      // Auto-advancing lines.
      const ln = uiRef.current.line;
      if (ln?.auto) {
        const key = `${ln.who}|${ln.text}`;
        const st = autoRef.current;
        if (st.key !== key) {
          st.key = key;
          st.at = T + ln.auto;
        } else if (T >= st.at) {
          st.key = "";
          nextLine();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const autoRef = useRef({ key: "", at: 0 });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    tap(((e.clientX - r.left) / r.width) * EW, ((e.clientY - r.top) / r.height) * EH);
  };

  const line = ui.line;
  const showEggs = ui.phase === "throw" || ui.phase === "choose";
  const skip = useMemo(() => ui.phase === "march", [ui.phase]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black" data-ocid="quest.egg_scene">
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100vh * 16 / 9))", aspectRatio: `${EW} / ${EH}` }}>
        <canvas
          ref={cvRef}
          width={EW}
          height={EH}
          className="h-full w-full touch-none"
          style={{ imageRendering: "pixelated" }}
          onPointerDown={onPointer}
          aria-label="The mansion, and the crowd throwing eggs at it"
          data-ocid="quest.egg_scene.canvas"
        />
        {showEggs && (
          <p className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/60 px-3 py-1 text-xs text-amber-100" data-ocid="quest.egg_scene.eggs">
            Your eggs: {ui.heroEggs}
          </p>
        )}
        <div className="absolute right-2 top-2 flex gap-2">
          {skip && (
            <button type="button" className={btn} onClick={() => { for (const p of people.current) { p.x = p.tx; p.y = p.ty; } }} data-ocid="quest.egg_scene.skip">
              Skip the walk
            </button>
          )}
          {ui.canWalk && (
            <button type="button" className={btn} onClick={() => doneRef.current(false)} data-ocid="quest.egg_scene.walk_away">
              Walk away
            </button>
          )}
        </div>
        {ui.phase === "throw" && !line && ui.mode !== 0 && (
          <div className="absolute inset-x-0 bottom-2 flex flex-wrap items-center justify-center gap-2 px-2">
            {ui.mode === 3 && (
              <button type="button" className={btnGold} onClick={changeMindAgain} data-ocid="quest.egg_scene.change_again">
                Talk to Henn
              </button>
            )}
            {ui.pending && (
              <button type="button" className={btnGold} onClick={throwRest} data-ocid="quest.egg_scene.throw_rest">
                Throw the rest
              </button>
            )}
            {ui.mode !== 3 && ui.heroEggs > 0 && !ui.pending && (
              <p className="rounded-full bg-black/60 px-3 py-1 text-xs text-white/80">Tap the mansion to throw an egg.</p>
            )}
          </div>
        )}
        {line && (
          <div className="absolute inset-x-2 bottom-2 rounded-lg border border-white/40 bg-black/80 px-3 py-2 text-white" data-ocid="quest.egg_scene.line">
            {line.who && <p className="text-xs font-medium text-amber-100">{line.who}</p>}
            <p className="text-sm leading-relaxed">{line.text}</p>
            <div className="flex flex-wrap gap-2 pt-1.5">
              {line.choices ? (
                line.choices.map((c) => (
                  <button key={c.id} type="button" className={btnGold} onClick={() => choose(c.id)} data-ocid={`quest.egg_scene.choice.${c.id}`}>
                    {c.label}
                  </button>
                ))
              ) : ui.phase === "end" && lineQueue.current.length === 0 ? (
                <button type="button" className={btnGold} onClick={() => doneRef.current(true)} data-ocid="quest.egg_scene.finish">
                  Back to the town
                </button>
              ) : !line.auto ? (
                <button type="button" className={btn} onClick={nextLine} data-ocid="quest.egg_scene.next">
                  Next
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
