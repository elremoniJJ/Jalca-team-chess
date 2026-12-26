import { carriedPickup } from "../lib/quest/distractions";
import { useEffect, useRef, useState } from "react";
import { JH, JW, JunctionScene, type JunctionHud } from "../lib/quest/forum/junction";
import { errandStep } from "../lib/quest/forum/errands";
import type { TimeOfDay } from "../lib/quest/forum/scene";
import { CanyonFrame, FrameTop, frameBtn, personBox, type PicBox } from "./CanyonFrame";
import { ComicBubble, ComicChoices } from "./ComicBubble";
import { STORY_PAGES } from "../lib/quest/forum/gatekeepers";
import { DISTRACTION_INFO, DISTRACTION_ORDER, type DistractionId } from "../lib/quest/distractions";

interface QuestJunctionProps {
  tod: TimeOfDay;
  owned: string[];
  /** Where the hero comes from, so she or he appears at the right end of the road. */
  from: "town" | "hills" | "armillaria";
  /** The gatekeepers let the hero through (step 2 of WebTree's errand). */
  onStep: (npc: string, n: number) => void;
  onTown: () => void;
  onHills: () => void;
  onArmillaria: () => void;
  /** The Bear Hills can be entered (Jerry is not home yet). */
  hillsOpen: boolean;
  /** The mazes beyond the gate exist (they are built in later updates). */
  mazesReady: boolean;
}

type Page = { who: "x" | "s"; text: string; next?: string };

/** What the gatekeepers say, page by page. The ids are the "to" of the buttons. */
const RULES: Page[] = [
  { who: "s", text: "There are five mazes, one after the other. Each hides a distraction: Money, Lust, Dopamine, Sloth and Rage." },
  { who: "s", text: "You can carry only one distraction at a time, so choose well. Whichever you carry, you can still read and write on the Armillaria." },
  { who: "x", text: "Watch your step. Pits hide under the leaves, with spikes at the bottom. Trampolines can lift you over walls, but never land on a wall: the walls have spikes on top." },
  { who: "s", text: "A ball rolls around each maze. If it rolls over you, you lose everything you carry. And there is no way back. After the first maze, only the zipline at the end takes you home." },
];

/**
 * The junction on the road north. The way to the Armillaria is guarded by XanderBrendon and Smugandcomfy: only someone
 * whom WebTree sent (step 1 of his errand) may say so and go on.
 */
export function QuestJunction({ tod, owned, from, onStep, onTown, onHills, onArmillaria, hillsOpen, mazesReady }: QuestJunctionProps) {
  const ownedRef = useRef(owned);
  ownedRef.current = owned;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<JunctionScene | null>(null);
  const cbs = useRef({ onTown, onHills, onArmillaria });
  cbs.current = { onTown, onHills, onArmillaria };
  const doneRef = useRef(false);
  const openRef = useRef({ hillsOpen, mazesReady });
  openRef.current = { hillsOpen, mazesReady };
  const webtree = errandStep(owned, "webtree");
  const [hud, setHud] = useState<JunctionHud | null>(null);
  // null: not talking. "ask": the gatekeepers stop the hero. "hello": WebTree's name has been said. "rule0".."rule3": the rules.
  const [talk, setTalk] = useState<string | null>(null);
  const talkRef = useRef<string | null>(null);
  talkRef.current = talk;
  const [, bump] = useState(0);

  useEffect(() => {
    const scene = new JunctionScene(tod, errandStep(owned, "webtree") >= 2, from);
    sceneRef.current = scene;
    bump((n) => n + 1);
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.paused = talkRef.current !== null;
      scene.robotOn = carriedPickup(ownedRef.current)?.id === "sloth";
      scene.update(dt);
      scene.draw(g);
      if (scene.talkRequest) {
        scene.talkRequest = false;
        if (talkRef.current === null) setTalk(scene.gateOpen ? `menu${scene.talkWho}` : "ask");
      }
      if (scene.exit === "hills" && !openRef.current.hillsOpen) {
        scene.exit = "";
        scene.hy = 24;
        scene.setBanner("Jerry is home and safe. There is nothing more to find in the hills.");
      } else if (scene.exit === "armillaria" && !openRef.current.mazesReady) {
        scene.exit = "";
        scene.hx = JW - 36;
        scene.setBanner("The mazes beyond are still being built. Come back after the next update.");
      }
      if (scene.exit && !doneRef.current) {
        doneRef.current = true;
        if (scene.exit === "town") cbs.current.onTown();
        else if (scene.exit === "hills") cbs.current.onHills();
        else cbs.current.onArmillaria();
        return;
      }
      acc += dt;
      if (acc > 0.1) {
        acc = 0;
        const next = scene.hud();
        setHud((h) => (h && (Object.keys(next) as (keyof JunctionHud)[]).every((k) => h[k] === next[k]) ? h : next));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // biome-ignore lint/correctness/useExhaustiveDependencies: one scene per visit
  }, []);

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || scene.paused) return;
    const rect = cv.getBoundingClientRect();
    scene.tap(((e.clientX - rect.left) / rect.width) * JW, ((e.clientY - rect.top) / rect.height) * JH);
  };

  const sc = sceneRef.current;
  const pc = (v: number, max: number) => (v / max) * 100;
  const people = (): PicBox[] => {
    if (!sc) return [];
    const out: PicBox[] = [personBox(pc(sc.hx, JW), pc(sc.hy, JH), 22, 36, JW, JH)];
    for (const k of sc.gatekeepers()) out.push(personBox(pc(k.x, JW), pc(k.y, JH), 22, 36, JW, JH));
    return out;
  };

  /** What is said now: one gatekeeper at a time, with the buttons for the player. */
  const view = (): { who: "x" | "s"; text: string; next?: string; buttons: { label: string; to: string | "close" | "open"; gold?: boolean }[] } | null => {
    if (talk === null) return null;
    if (talk === "ask") return { who: "x", text: "Halt. The mazes beyond this point are not for everyone.", next: "ask2", buttons: [] };
    if (talk === "ask2") {
      return {
        who: "s",
        text: "Turn back, traveller. Go home.",
        buttons: [
          ...(webtree >= 1 ? [{ label: "WebTree told me to find the Armillaria.", to: "hello", gold: true }] : []),
          { label: "Back off", to: "close" },
        ],
      };
    }
    if (talk === "hello") return { who: "x", text: "Oh, you know WebTree?", next: "hello2", buttons: [] };
    if (talk === "hello2") return { who: "s", text: "Well, in that case, there are some things you should know about these mazes...", next: "rule0", buttons: [] };
    // After the gate is open: ask the gatekeeper about the distractions. "menu0"/"menu1" is the list, "st0-money-0" a story page.
    const mm = /^menu([01])$/.exec(talk);
    if (mm) {
      const who = mm[1] === "1" ? "s" : "x";
      return {
        who,
        text: who === "x" ? "You want to know about the distractions? Ask. I have carried every one of them." : "Distractions? Oh, I could talk about them all day. Which one?",
        buttons: [...DISTRACTION_ORDER.map((id) => ({ label: DISTRACTION_INFO[id].name, to: `st${mm[1]}-${id}-0` })), { label: "Another time", to: "close" }],
      };
    }
    const st = /^st([01])-(money|lust|dopamine|sloth|rage)-([01])$/.exec(talk);
    if (st) {
      const who = st[1] === "1" ? "s" : "x";
      const id = st[2] as DistractionId;
      const n = Number(st[3]);
      return {
        who,
        text: STORY_PAGES[who][id][n],
        next: n === 0 ? `st${st[1]}-${id}-1` : undefined,
        buttons: n === 0 ? [] : [{ label: "Ask about another one", to: `menu${st[1]}` }, { label: "That's enough", to: "close" }],
      };
    }
    const m = /^rule(\d)$/.exec(talk);
    if (m) {
      const i = Number(m[1]);
      const page = RULES[i];
      return {
        who: page.who,
        text: page.text,
        next: i < RULES.length - 1 ? `rule${i + 1}` : undefined,
        buttons: i < RULES.length - 1 ? [] : [{ label: "I understand. Let me through.", to: "open", gold: true }, { label: "I need to think", to: "close" }],
      };
    }
    return null;
  };

  const v = view();
  const speaker = sc ? sc.gatekeepers()[v?.who === "s" ? 1 : 0] : null;
  const press = (to: string) => {
    if (to === "close") setTalk(null);
    else if (to === "open") {
      onStep("webtree", 2);
      if (sc) {
        sc.gateOpen = true;
        sc.setBanner("The gatekeepers step aside. The way east is open. Tap either of them to hear about the distractions.");
      }
      setTalk(null);
    } else setTalk(to);
  };

  return (
    <CanyonFrame ratio={JW / JH} ocid="quest.junction">
      <canvas
        ref={canvasRef}
        width={JW}
        height={JH}
        onPointerDown={onTap}
        data-ocid="quest.junction.canvas"
        className="block h-auto w-full touch-pan-y"
        style={{ aspectRatio: `${JW} / ${JH}` }}
        role="img"
        aria-label="The road north of the ghost town splits in two: one way up to the Bear Hills, one east towards the Armillaria, guarded by two gatekeepers."
      />
      <FrameTop>
        <button type="button" onClick={() => cbs.current.onTown()} data-ocid="quest.junction.leave" className={frameBtn}>
          Back to town
        </button>
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs">Up: Bear Hills · East: Armillaria</span>
      </FrameTop>
      {hud?.banner && (
        <div className="pointer-events-none absolute inset-x-0 top-[13%] flex justify-center px-3" data-ocid="quest.junction.banner">
          <p className="max-w-[85%] rounded-lg border border-amber-200/50 bg-stone-950/85 px-3 py-1.5 text-center text-xs text-amber-50 shadow-lg">{hud.banner}</p>
        </div>
      )}
      {v && sc && speaker && (
        <ComicBubble
          speaker={personBox(pc(speaker.x, JW), pc(speaker.y, JH), 22, 36, JW, JH)}
          name={speaker.name}
          avoid={people().filter((b, i) => i !== (v.who === "s" ? 2 : 1))}
          onNext={v.next ? () => press(v.next as string) : undefined}
          nextLabel={v.next === "ask2" || v.next === "hello2" || v.next?.startsWith("menu") ? "Next" : "Go on"}
          ocid="quest.junction.talk"
        >
          <p>{v.text}</p>
        </ComicBubble>
      )}
      {v && sc && v.buttons.length > 0 && (
        <ComicChoices
          hero={personBox(pc(sc.hx, JW), pc(sc.hy, JH), 22, 36, JW, JH)}
          avoid={people().slice(1)}
          options={v.buttons.map((b) => ({ label: b.label, onPick: () => press(b.to), ocid: "quest.junction.choice" }))}
          ocid="quest.junction.say"
        />
      )}
    </CanyonFrame>
  );
}
