import { useEffect, useRef, useState } from "react";
import { FLH, FLW, FloorScene, HERO_MAX_HP, WAIFU_AT } from "../lib/quest/forum/floor";
import { VIEW_H, VIEW_W } from "../lib/quest/forum/scene";
import { TS } from "../lib/quest/forum/world";
import { BagButton, useBagScreen, useInventory } from "./InventoryBag";
import { ITEM_INFO } from "../lib/quest/inventory";
import { DeathScene } from "./DeathScene";
import { useDragLook } from "./useDragLook";
import { ComicChoices } from "./ComicBubble";
import { CanyonFrame, FrameBottom, FrameBubble, FrameCard, FrameTop, frameBtn, frameGold, personBox } from "./CanyonFrame";
import { HeartRow } from "./Hearts";

interface CanyonFloorProps {
  /** Leave the floor and wake at the top of the canyon (defeat), or just go back up. */
  onLeave: () => void;
  /** She has been found and she takes the hero home. Called once. */
  onFound: () => void;
  /** The hero died down here: after the death scene, back to the quest boxes. */
  onDied?: () => void;
  /** The hit points he arrives with, from the end of the descent. */
  startHp?: number;
}

interface Line {
  who: "waifu" | "you";
  text: string;
}
interface TalkNode {
  say: string;
  choices: { label: string; to: string }[];
}

/** The talk with the pillow. Henry's Waifu is a pillow with an anime girl printed on it, and she talks. */
const TALK: Record<string, TalkNode> = {
  hello: {
    say: "Hello! Oh, I am so glad you found me. It is so dark in here, and the dripping goes on and on.",
    choices: [
      { label: "Are you Henry's Waifu?", to: "who" },
      { label: "How did you end up down here?", to: "fall" },
      { label: "Are you hurt?", to: "hurt" },
    ],
  },
  who: {
    say: "Yes, I am one of them. He has a great many of us, you see, all stacked up in the workshop. I think that is why he never came down to look for me. He has always got another one.",
    choices: [
      { label: "How did you end up down here?", to: "fall" },
      { label: "Are you hurt?", to: "hurt" },
    ],
  },
  fall: {
    say: "He had me in his arms, out by the edge. He put me down on a rock to straighten that hat of his, and a gust of wind got under me. Over I went. It is a very long way down when you are a pillow.",
    choices: [
      { label: "Are you hurt?", to: "hurt" },
      { label: "Can you get out of here on your own?", to: "canyou" },
    ],
  },
  hurt: {
    say: "I am a little flat on one side, and my print has gone rather pale where the water got in. One corner is coming unstitched, and I lost a tassel. Nothing a good plumping would not mend.",
    choices: [
      { label: "How did you end up down here?", to: "fall" },
      { label: "Can you get out of here on your own?", to: "canyou" },
    ],
  },
  canyou: {
    say: "Climb? I am a pillow. I have no legs at all! But I do have one trick. I can teleport. Whoever I am held by goes wherever I have been, in an instant. I could take you right back to Henry's workshop, this very moment.",
    choices: [{ label: "Then why have you not teleported yourself out?", to: "why" }],
  },
  why: {
    say: "Because I did not want to leave on my own. I wanted to be saved. Anyone can vanish. I wanted somebody to come looking for me. Otherwise, what is the point?",
    choices: [{ label: "Then I will take you home.", to: "home" }],
  },
  home: {
    say: "Oh! Thank you. Hold on tight to me. I will take us back, to the door of Henry's workshop.",
    choices: [],
  },
};

/**
 * The floor of the canyon: dark, with a torch. Tap the ground to walk. Tap a monster beside you to hit it with the hammer.
 * A voice and a faint pink glow lead to the Waifu.
 */
export function CanyonFloor({ onLeave, onFound, onDied, startHp }: CanyonFloorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<FloorScene | null>(null);
  const [hud, setHud] = useState({ hp: startHp ?? HERO_MAX_HP, phase: "play" as "play" | "talk" | "dead", voice: "", killed: 0 });
  const [lines, setLines] = useState<Line[]>([]);
  const inv = useInventory();
  useBagScreen("floor", {});
  const [node, setNode] = useState("hello");
  const foundCb = useRef(onFound);
  foundCb.current = onFound;
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    const scene = new FloorScene();
    if (startHp !== undefined) scene.arriveWith(startHp);
    sceneRef.current = scene;
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (startedRef.current) scene.update(dt);
      scene.draw(g, now / 1000);
      acc += dt;
      if (acc > 0.1) {
        acc = 0;
        setHud((h) => (h.hp === scene.hp && h.phase === scene.phase && h.voice === scene.voice && h.killed === scene.killed ? h : { hp: scene.hp, phase: scene.phase, voice: scene.voice, killed: scene.killed }));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const look = useDragLook({
    viewW: VIEW_W,
    viewH: VIEW_H,
    pan: (dx, dy) => sceneRef.current?.panBy(dx, dy),
    stopLook: () => {
      if (sceneRef.current) sceneRef.current.free = false;
    },
    onTap: (e) => onTap(e),
  });
  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || !startedRef.current) return;
    const rect = cv.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * VIEW_W + Math.round(scene.cam.x);
    const wy = ((e.clientY - rect.top) / rect.height) * VIEW_H + Math.round(scene.cam.y);
    scene.tap(Math.max(0, Math.min(FLW * TS - 1, wx)), Math.max(0, Math.min(FLH * TS - 1, wy)));
  };

  const answer = (label: string, to: string) => {
    setLines((l) => [...l, { who: "you", text: label }, { who: "waifu", text: TALK[to].say }]);
    setNode(to);
  };

  const t = TALK[node];
  const talkLines: Line[] = lines.length ? lines : [{ who: "waifu", text: TALK.hello.say }];

  const chip = "rounded-md border border-white/30 bg-black/50 px-2 py-0.5 text-xs text-white/85";

  return (
    <CanyonFrame ratio={VIEW_W / VIEW_H} z={55} ocid="quest.floor">
      {hud.phase === "dead" && <DeathScene kind="floor" onDone={() => (onDied ?? onLeave)()} />}
      {hud.phase === "talk" && (() => {
        const sc = sceneRef.current;
        const cam = sc ? sc.cam : { x: 0, y: 0 };
        const pct = (v: number, max: number) => Math.max(0, Math.min(100, (v / max) * 100));
        const wx = pct((WAIFU_AT.c + 0.5) * TS - cam.x, VIEW_W);
        const wy = pct((WAIFU_AT.r + 0.5) * TS - cam.y, VIEW_H);
        const hx = sc ? pct(sc.hx * TS - cam.x, VIEW_W) : 50;
        const hfeet = sc ? pct(sc.hy * TS - cam.y + 7, VIEW_H) : 60;
        const said = talkLines.filter((l) => l.who === "waifu").slice(-1)[0];
        const asked = lines.length ? lines[lines.length - 2] : null;
        // The pillow and the hero: no bubble may cover either of them.
        const pillow = personBox(wx, wy + 3, 18, 18, VIEW_W, VIEW_H);
        const hero = personBox(hx, hfeet, 14, 26, VIEW_W, VIEW_H);
        const people = [pillow, hero];
        return (
          <>
            <FrameBubble ax={wx} ay={wy} speaker={pillow} avoid={people} tone="pink" ocid="quest.floor.waifu_bubble">
              {!lines.length && <span className="mb-1 block text-[10px] italic text-pink-200/80">A faded pillow with an anime girl printed on it, glowing softly pink.</span>}
              {said.text}
            </FrameBubble>
            {(t.choices.length > 0 || node === "home") && (
              <ComicChoices
                hero={hero}
                avoid={[pillow]}
                options={[
                  ...t.choices.map((c) => ({ label: c.label, onPick: () => answer(c.label, c.to), ocid: "quest.floor.talk_choice" })),
                  ...(node === "home" ? [{ label: "Hold on to her, and go home", onPick: () => foundCb.current(), ocid: "quest.floor.home" }] : []),
                ]}
                ocid="quest.floor.say"
              />
            )}
            {asked && t.choices.length === 0 && node !== "home" && (
              <FrameBubble ax={hx} ay={hfeet} speaker={hero} prefer="below" avoid={people} tone="hero" ocid="quest.floor.hero_bubble">
                <span className="italic text-white/85">{asked.text}</span>
              </FrameBubble>
            )}
          </>
        );
      })()}
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        {...look}
        data-ocid="quest.floor.canvas"
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        role="img"
        aria-label="A dark cave lit by your torch. Tap the ground to walk. Tap a monster next to you to hit it with the hammer."
      />

      <FrameTop>
        <button type="button" onClick={onLeave} data-ocid="quest.floor.back" className={frameBtn}>
          Back to the canyon edge
        </button>
        <span className="flex items-center gap-0.5 text-base leading-none" data-ocid="quest.floor.hp" aria-label={`${hud.hp} of ${HERO_MAX_HP} hit points`}>
          <HeartRow hp={hud.hp} max={HERO_MAX_HP} />
        </span>
        <span className="flex flex-wrap gap-1" data-ocid="quest.floor.inventory" aria-label="What you carry">
          {(inv ? inv.items : (["hammer", "torch"] as const)).map((id) => (
            <span key={id} className={id === "hammer" || id === "torch" ? `${chip} border-amber-200/70 text-amber-100` : chip}>
              {id === "hammer" ? "Hammer (in hand)" : id === "torch" ? "Torch (lit)" : ITEM_INFO[id].name}
            </span>
          ))}
        </span>
        <BagButton />
      </FrameTop>

      <FrameBottom>
        {hud.phase === "play" && started && hud.voice && (
          <p className="text-center text-sm italic text-pink-200" data-ocid="quest.floor.voice">
            {hud.voice}
          </p>
        )}

        {!started && (
          <FrameCard ocid="quest.floor.intro">
            <p className="text-sm font-medium text-amber-100">The floor of the canyon</p>
            <p className="text-sm leading-relaxed">
              Your boots touch firm ground. It is pitch dark. You relight the torch and take the hammer in your other hand. The bones
              on the floor have not all been there long. Somewhere in the dark, a small voice is calling.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
              <li>Tap the ground to walk. Your torch lights only a small circle.</li>
              <li>Skeletons walk up and surround you (2 hits). Goblins rush in, hit, and run (1 hit). Wraiths come and go, and can only be hit while you can see them (1 hit).</li>
              <li>Tap a monster next to you to swing the hammer. If your hit points run out, you die and wake in the ghost town.</li>
              <li>Follow the voice and the faint pink glow.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                startedRef.current = true;
                setStarted(true);
              }}
              data-ocid="quest.floor.start"
              className={frameGold}
            >
              Walk into the dark
            </button>
          </FrameCard>
        )}

      </FrameBottom>
    </CanyonFrame>
  );
}
