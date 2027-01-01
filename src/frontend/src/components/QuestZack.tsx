import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { carried } from "../lib/quest/distractions";
import { spendSpells } from "../lib/quest/forum/spend";
import { PERSONAS, ownedPlayerSpells } from "../lib/quest/forum/duel";
import { CROC_TEXT, ZACK_TEXT } from "../lib/quest/forum/zack";
import { bagItems } from "../lib/quest/inventory";
import { emitLimbo } from "../lib/quest/limbo";
import { ZH, ZW } from "../lib/quest/zack/zack-art";
import { CH, CROC_CPS, CROC_LINE, CW, T_BUTTONS, T_CROC_TALK, T_ZACK, T_ZACK_OFF, ZACK_CPS, ZACK_LINE, EAT_SECS, WIN_BUTTON_AT, WIN_CPS, WIN_CROC_1, WIN_CROC_1_AT, WIN_CROC_2, WIN_CROC_2_AT, WIN_ZACK_AT, WIN_ZACK_LINE, drawChallenge, drawChallengeEat, drawChallengeWin, type ChallengeTime } from "../lib/quest/zack/challenge-art";
import { heroIsFemale } from "../lib/quest/hero-gender";
import { Limbo } from "./Limbo";
import { QuestBoss } from "./QuestBoss";
import type { BossSceneButton } from "./QuestBossScene";
import { QuestDive, type DiveResult } from "./QuestDive";
import type { BossSceneId } from "../lib/quest/boss-art";

/** The time of day for the still pictures behind the text scenes. */
let sceneTod: ChallengeTime = "midday";
const serif = '"IM Fell English","Iowan Old Style",Georgia,serif';
const btnMain = "rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90";
const btnSide = "rounded-full border border-white/40 px-5 py-2 text-sm text-white hover:bg-white/10";

/** A full-screen pixel picture that plays for a while (or stays still when `secs` is 0). */
function Picture({ draw, secs, still, onEnd, children, ocid, w = ZW, h = ZH }: { draw: (g: CanvasRenderingContext2D, t: number) => void; secs: number; still?: number; onEnd?: () => void; children?: React.ReactNode; ocid: string; w?: number; h?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    let ended = false;
    const tick = (now: number) => {
      clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw(g, still !== undefined ? still : Math.min(secs, clock));
      if (secs > 0 && clock >= secs + 0.3 && !ended) {
        ended = true;
        endRef.current?.();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black" data-ocid={ocid}>
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100dvh * 16 / 9))", aspectRatio: `${w} / ${h}` }}>
        <canvas ref={ref} width={w} height={h} className="h-full w-full" style={{ imageRendering: "pixelated" }} />
        {children}
      </div>
    </div>
  );
}

/** The crocodile chops them both, then the bus stop of Limbo. */
function ChopThenLimbo({ onDone, test, tod }: { onDone: () => void; test?: boolean; tod: ChallengeTime }) {
  const female = useMemo(() => heroIsFemale(), []);
  const [limbo, setLimbo] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  if (limbo) {
    return createPortal(
      <Limbo
        onDone={(r) => {
          emitLimbo(r);
          doneRef.current();
        }}
      />,
      document.body,
    );
  }
  return createPortal(<Picture w={CW} h={CH} draw={(g, t) => drawChallengeEat(g, t, tod, female)} secs={EAT_SECS} onEnd={() => (test ? doneRef.current() : setLimbo(true))} ocid="quest.zack.chop" />, document.body);
}

/** The swimmer died (breath or bite): a dark moment, then the bus stop. */
function DrownThenLimbo({ text, onDone, test }: { text: string; onDone: () => void; test?: boolean }) {
  const [limbo, setLimbo] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const t = window.setTimeout(() => (test ? doneRef.current() : setLimbo(true)), 2600);
    return () => window.clearTimeout(t);
  }, []);
  if (limbo) {
    return createPortal(
      <Limbo
        onDone={(r) => {
          emitLimbo(r);
          doneRef.current();
        }}
      />,
      document.body,
    );
  }
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black px-6 text-center text-white" data-ocid="quest.zack.drown">
      <p className="max-w-md text-lg leading-snug" style={{ fontFamily: serif }}>
        {text}
      </p>
    </div>,
    document.body,
  );
}

interface FightOpts {
  perks: string[];
  ally: boolean;
  scene: (id: BossSceneId, buttons: BossSceneButton[]) => React.ReactNode;
}

function CrocFight({ perks, ally, scene, onWin, onLeave }: FightOpts & { onWin: () => void; onLeave: () => void }) {
  const extraSpells = useMemo(() => ownedPlayerSpells(perks), []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fixed for the whole game
  const fight = useMemo(
    () => ({
      bots: [PERSONAS.croc],
      tier: "challenging" as const,
      extraSpells,
      onSpent: spendSpells,
      horn: bagItems(perks).includes("horn"),
      hex: carried(perks) === "lust",
      sprite: "forum-croc",
      ally: ally ? { name: "ZackDS" } : undefined,
      scene,
    }),
    [],
  );
  return <QuestBoss level={1} held={[]} fight={fight} onWin={onWin} onLeave={onLeave} />;
}

const primary = (bs: BossSceneButton[]) => bs.find((b) => b.primary) ?? bs[0];

function TextScene({ lines, buttons, id }: { lines: string[]; buttons: { label: string; onClick: () => void; primary?: boolean; ocid: string }[]; id: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-black px-4 py-6 text-white" data-ocid={`quest.zack.scene.${id}`}>
      <Picture w={CW} h={CH} draw={(g) => drawChallenge(g, 9, sceneTod, heroIsFemale())} secs={0} still={0} ocid={`quest.zack.still.${id}`} />
      <div className="fixed inset-x-0 bottom-0 z-[95] flex flex-col items-center gap-3 bg-black/70 px-4 py-4">
        {lines.map((l) => (
          <p key={l} className="max-w-[34rem] text-center text-lg leading-snug" style={{ fontFamily: serif }}>
            {l}
          </p>
        ))}
        <div className="flex flex-wrap justify-center gap-2">
          {buttons.map((b) => (
            <button key={b.ocid} type="button" onClick={b.onClick} data-ocid={b.ocid} className={b.primary ? btnMain : btnSide}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The moment the dive is won: ZackDS speaks, then the crocodile rises out of the river and sets its challenge. */
export function CrocChallenge({ tod, onAccept, onRefuse }: { tod: "dawn" | "midday" | "dusk" | "night"; onAccept: () => void; onRefuse: () => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const clock = useRef(0);
  const [sec, setSec] = useState(0);
  const female = useMemo(() => heroIsFemale(), []);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let n = 0;
    const tick = (now: number) => {
      clock.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      drawChallenge(g, clock.current, tod, female);
      if (++n % 3 === 0) setSec(clock.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tod, female]);
  const skip = () => {
    if (clock.current < T_ZACK_OFF) clock.current = T_ZACK_OFF + 0.2;
    else if (clock.current < T_BUTTONS) clock.current = T_BUTTONS + 0.1;
  };
  const zackChars = Math.max(0, Math.floor((sec - T_ZACK) * ZACK_CPS));
  const crocChars = Math.max(0, Math.floor((sec - T_CROC_TALK) * CROC_CPS));
  const zackShown = sec >= T_ZACK && sec < T_ZACK_OFF;
  const crocShown = sec >= T_CROC_TALK;
  const done = sec >= T_BUTTONS;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black" data-ocid="quest.zack.challenge" onClick={skip}>
      <style>{"@keyframes crocFlicker{0%,100%{opacity:1}46%{opacity:1}48%{opacity:.55}50%{opacity:1}78%{opacity:.8}80%{opacity:1}}@keyframes crocShake{0%,100%{transform:translate(0,0)}25%{transform:translate(1px,-1px)}50%{transform:translate(-1px,1px)}75%{transform:translate(1px,1px)}}"}</style>
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100dvh * 16 / 9))", aspectRatio: `${CW} / ${CH}` }}>
        <canvas ref={ref} width={CW} height={CH} className="h-full w-full" style={{ imageRendering: "auto" }} />
        {zackShown && (
          <div className="absolute" style={{ left: "3%", top: "34%", width: "30%" }} data-ocid="quest.zack.challenge_zack">
            <div className="relative rounded-2xl border-[3px] border-stone-900 bg-amber-50 px-3 py-2 text-stone-900 shadow-lg" style={{ fontFamily: serif, fontSize: "clamp(13px, 2.1vw, 26px)" }}>
              <span className="font-semibold">ZackDS: </span>
              {ZACK_LINE.slice(0, zackChars)}
              <span className="absolute -bottom-[11px] right-[18%] size-4 rotate-45 border-b-[3px] border-r-[3px] border-stone-900 bg-amber-50" />
            </div>
          </div>
        )}
        {crocShown && (
          <div className="absolute" style={{ right: "2%", top: "6%", width: "31%", animation: "crocShake 0.12s linear infinite" }} data-ocid="quest.zack.challenge_croc">
            <div className="relative rounded-xl border-[3px] border-red-950 bg-black/85 px-4 py-3 shadow-[0_0_28px_rgba(190,0,0,0.55)]">
              <p
                className="font-bold leading-snug"
                style={{
                  fontFamily: '"Creepster","Nosifer","Chiller","Papyrus",Impact,fantasy',
                  fontSize: "clamp(14px, 2.5vw, 30px)",
                  letterSpacing: "0.07em",
                  color: "#e8e0d0",
                  textShadow: "0 0 6px #c00000, 0 2px 0 #5a0000, 0 5px 8px #000, 1px 6px 3px rgba(160,0,0,.8)",
                  animation: "crocFlicker 2.4s linear infinite",
                }}
              >
                {CROC_LINE.slice(0, crocChars)}
              </p>
              <span className="absolute -left-[13px] top-[62%] size-4 rotate-45 border-b-[3px] border-l-[3px] border-red-950 bg-black" />
            </div>
          </div>
        )}
        {done && (
          <div className="absolute inset-x-0 bottom-[3%] flex justify-center gap-3" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={onAccept} data-ocid="quest.zack.accept" className={btnMain}>
              Accept the challenge
            </button>
            <button type="button" onClick={onRefuse} data-ocid="quest.zack.refuse" className="rounded-full border border-red-300/60 bg-black/60 px-5 py-2 text-sm text-white hover:bg-white/10">
              Refuse
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The win: the great crocodile calms, and tells the swimmer about the ride on its back. */
function CrocWin({ tod, onContinue }: { tod: ChallengeTime; onContinue: () => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const clock = useRef(0);
  const [sec, setSec] = useState(0);
  const female = useMemo(() => heroIsFemale(), []);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let n = 0;
    const tick = (now: number) => {
      clock.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      drawChallengeWin(g, clock.current, tod, female);
      if (++n % 3 === 0) setSec(clock.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tod, female]);
  const skip = () => {
    if (clock.current < WIN_BUTTON_AT) clock.current = WIN_BUTTON_AT + 0.1;
  };
  const second = sec >= WIN_CROC_2_AT;
  const crocText = second
    ? WIN_CROC_2.slice(0, Math.floor((sec - WIN_CROC_2_AT) * WIN_CPS))
    : sec >= WIN_CROC_1_AT
      ? WIN_CROC_1.slice(0, Math.floor((sec - WIN_CROC_1_AT) * WIN_CPS))
      : "";
  const zackChars = Math.max(0, Math.floor((sec - WIN_ZACK_AT) * ZACK_CPS));
  const zackShown = sec >= WIN_ZACK_AT && sec < WIN_CROC_2_AT - 0.4;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black" data-ocid="quest.zack.win" onClick={skip}>
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100dvh * 16 / 9))", aspectRatio: `${CW} / ${CH}` }}>
        <canvas ref={ref} width={CW} height={CH} className="h-full w-full" />
        {zackShown && (
          <div className="absolute" style={{ left: "3%", top: "34%", width: "28%" }}>
            <div className="relative rounded-2xl border-[3px] border-stone-900 bg-amber-50 px-3 py-2 text-stone-900 shadow-lg" style={{ fontFamily: serif, fontSize: "clamp(13px, 2.1vw, 26px)" }}>
              <span className="font-semibold">ZackDS: </span>
              {WIN_ZACK_LINE.slice(0, zackChars)}
              <span className="absolute -bottom-[11px] right-[18%] size-4 rotate-45 border-b-[3px] border-r-[3px] border-stone-900 bg-amber-50" />
            </div>
          </div>
        )}
        {crocText && (
          <div className="absolute" style={{ right: "2%", top: "6%", width: "31%" }} data-ocid="quest.zack.win_croc">
            <div className="relative rounded-xl border-[3px] border-teal-950 bg-black/80 px-4 py-3 shadow-[0_0_22px_rgba(20,80,70,0.5)]">
              <p className="font-semibold italic leading-snug text-stone-100" style={{ fontFamily: serif, fontSize: "clamp(14px, 2.3vw, 28px)", textShadow: "0 2px 4px #000" }}>
                {crocText}
              </p>
              <span className="absolute -left-[13px] top-[62%] size-4 rotate-45 border-b-[3px] border-l-[3px] border-teal-950 bg-black" />
            </div>
          </div>
        )}
        {sec >= WIN_BUTTON_AT && (
          <div className="absolute inset-x-0 bottom-[3%] flex justify-center" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={onContinue} data-ocid="quest.zack.finish" className={btnMain}>
              Continue
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

interface ZackQuestProps {
  perks: string[];
  /** The hook is back and the crocodile is in the river: the quest is done. */
  onDone: () => void;
  /** The pair died and came back from the bus stop. */
  onDied: () => void;
  /** The player walked away without finishing. */
  onLeave: () => void;
  /** The town's time of day, for the sky above the river. */
  tod?: "dawn" | "midday" | "dusk" | "night";
  /** A test run: dying goes straight back to the town, with nothing lost. */
  test?: boolean;
}

type Stage = "dive" | "empty" | "surfaced" | "fight" | "chop" | "drown" | "win";

/** ZackDS's hook, from the jump to the end: the dive, the crocodile's challenge, the team game and the endings. */
export function ZackQuest({ perks, onDone, onDied, onLeave, tod, test }: ZackQuestProps) {
  sceneTod = tod ?? "midday";
  const [stage, setStage] = useState<Stage>("dive");
  const [diveKey, setDiveKey] = useState(0);
  const [drownText, setDrownText] = useState("");
  const diedRef = useRef(onDied);
  diedRef.current = onDied;

  const scene = (id: BossSceneId, buttons: BossSceneButton[]) => {
    if (id === "mate" || id === "resign") {
      return <ChopThenLimbo test={test} tod={tod ?? "midday"} onDone={() => diedRef.current()} />;
    }
    if (id === "win") {
      return <CrocWin tod={tod ?? "midday"} onContinue={() => primary(buttons).onClick()} />;
    }
    if (id === "draw") {
      return (
        <TextScene
          id="draw"
          lines={["The board is a stalemate. The crocodile growls, but it is a draw, and nobody is eaten yet."]}
          buttons={[
            { label: "Play again", onClick: () => primary(buttons).onClick(), primary: true, ocid: "quest.zack.rematch" },
            { label: "Walk away", onClick: onLeave, ocid: "quest.zack.leave" },
          ]}
        />
      );
    }
    return (
      <TextScene
        id="start"
        lines={["ZackDS moves first, then you. Make each move your own, and win together."]}
        buttons={[{ label: "Play", onClick: () => primary(buttons).onClick(), primary: true, ocid: "quest.zack.play" }]}
      />
    );
  };

  if (stage === "dive") {
    return (
      <QuestDive
        key={diveKey}
        tod={tod}
        onResult={(r: DiveResult) => {
          if (r === "surfaced") setStage("surfaced");
          else if (r === "empty") onLeave();
          else {
            setDrownText("The river closes over you. Everything goes dark, and quiet, and then there is a bus stop.");
            setStage("drown");
          }
        }}
      />
    );
  }
  if (stage === "drown") return <DrownThenLimbo test={test} text={drownText} onDone={onDied} />;
  if (stage === "empty") {
    return (
      <TextScene
        id="empty"
        lines={[ZACK_TEXT.again]}
        buttons={[
          { label: "Dive again", onClick: () => { setDiveKey((k) => k + 1); setStage("dive"); }, primary: true, ocid: "quest.zack.dive_again" },
          { label: "Not now", onClick: onLeave, ocid: "quest.zack.not_now" },
        ]}
      />
    );
  }
  if (stage === "surfaced") {
    return <CrocChallenge tod={tod ?? "midday"} onAccept={() => setStage("fight")} onRefuse={() => setStage("chop")} />;
  }
  if (stage === "chop") return <ChopThenLimbo test={test} tod={tod ?? "midday"} onDone={onDied} />;
  if (stage === "win") return null;
  return (
    <div className="fixed inset-0 z-[80]" data-ocid="quest.zack.fight">
      <CrocFight perks={perks} ally scene={scene} onWin={onDone} onLeave={onLeave} />
    </div>
  );
}

/** The crocodile of the river, once the quest is done: a rematch (on your own), for a ride on its back (coming later). */
export function CrocRematch({ perks, won, onWon, onClose }: { perks: string[]; won: boolean; onWon: () => void; onClose: () => void }) {
  const [fighting, setFighting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (fighting) {
    const scene = (id: BossSceneId, buttons: BossSceneButton[]) => {
      if (id === "win") {
        return (
          <TextScene id="rwin" lines={[CROC_TEXT.won]} buttons={[{ label: "Walk away proudly", onClick: () => primary(buttons).onClick(), primary: true, ocid: "quest.zack.rematch_win" }]} />
        );
      }
      if (id === "mate" || id === "resign") {
        return (
          <TextScene
            id="rlose"
            lines={[CROC_TEXT.lost]}
            buttons={[
              { label: "Try again", onClick: () => primary(buttons).onClick(), primary: true, ocid: "quest.zack.rematch_again" },
              { label: "Walk away", onClick: onClose, ocid: "quest.zack.rematch_leave" },
            ]}
          />
        );
      }
      if (id === "draw") {
        return (
          <TextScene
            id="rdraw"
            lines={["A draw. The crocodile narrows its eyes."]}
            buttons={[
              { label: "Play again", onClick: () => primary(buttons).onClick(), primary: true, ocid: "quest.zack.rematch_draw" },
              { label: "Walk away", onClick: onClose, ocid: "quest.zack.rematch_leave2" },
            ]}
          />
        );
      }
      return <TextScene id="rstart" lines={["Just you and the crocodile. Win, and it owes you a ride."]} buttons={[{ label: "Play", onClick: () => primary(buttons).onClick(), primary: true, ocid: "quest.zack.rematch_play" }]} />;
    };
    return (
      <div className="fixed inset-0 z-[80]" data-ocid="quest.zack.rematch_fight">
        <CrocFight
          perks={perks}
          ally={false}
          scene={scene}
          onWin={() => {
            onWon();
            setFighting(false);
            setNote(CROC_TEXT.won);
          }}
          onLeave={() => setFighting(false)}
        />
      </div>
    );
  }
  return (
    <div className="space-y-2" data-ocid="quest.zack.croc_talk">
      <p className="text-sm font-medium text-amber-100">The Crocodile</p>
      <p className="text-sm leading-relaxed">{note ?? (won ? CROC_TEXT.won : CROC_TEXT.meet)}</p>
      {!won && <p className="text-sm leading-relaxed text-white/80">{CROC_TEXT.rematch}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        {!won && (
          <button type="button" onClick={() => setFighting(true)} data-ocid="quest.zack.croc_play" className="rounded-lg border border-amber-200/70 bg-black/40 px-3 py-1.5 text-sm text-amber-100 hover:bg-white/10">
            Spell chess rematch
          </button>
        )}
        <button type="button" onClick={onClose} data-ocid="quest.zack.croc_close" className="rounded-lg border border-white/40 px-3 py-1.5 text-sm hover:bg-white/10">
          Walk on
        </button>
      </div>
    </div>
  );
}
