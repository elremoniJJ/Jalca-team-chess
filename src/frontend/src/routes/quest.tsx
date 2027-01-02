import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { createRoute, useNavigate } from "@tanstack/react-router";
import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { MovePad, type PadVector } from "../components/MovePad";
import { QuestFight } from "../components/QuestFight";
import { type MishapKind, QuestMishap } from "../components/QuestMishap";
import { l4OnChasm } from "../lib/quest/l4-art";
import { QuestHouse } from "../components/QuestHouse";
import { type HouseDef, houseAtDoor } from "../lib/quest/houses";
import { QuestBag } from "../components/QuestBag";
import { QuestBinder, type ScrollPage } from "../components/QuestBinder";
import { QuestFrisk } from "../components/QuestFrisk";
import { spellImageFor } from "../components/WalletConnectionWindow";
import { hasBag, loadBinder, saveBinder, spellOf, writeBagGiven } from "../lib/quest/binder";
import { QuestChef } from "../components/QuestChef";
import { QuestForum } from "../components/QuestForum";
import { QuestCyclops } from "../components/QuestCyclops";
import { QuestLeprechaun } from "../components/QuestLeprechaun";
import { QuestDeath } from "../components/QuestDeath";
import { QuestPrologue } from "../components/QuestPrologue";
import { QuestSpellLesson } from "../components/QuestSpellLesson";
import { QuestTalk, type TalkResult } from "../components/QuestTalk";
import { readGuidePref } from "../lib/guide-preference";
import { QuestWizardBox } from "../components/QuestWizardBox";
import type { DeathCause } from "../lib/quest/death-art";
import { drawScene } from "../lib/quest/draw";
import { questTod } from "../lib/quest/tod";
import {
  DANGER_NAMES,
  type QuestEvent,
  type QuestState,
  isSprite,
  spriteNumber,
  findTile,
  healPlayer,
  newLevel,
  glide,
  SWIM_PX,
  WALK_PX,
  respawnAtStart,
  sinkCroc,
  swimTick,
  nextToSprite,
  removeLeprechaun,
  setHeld,
  tickState,
} from "../lib/quest/engine";
import { chefFor } from "../lib/quest/chef";
import { readIntroSeen, writeIntroSeen } from "../lib/quest/intro-flag";
import {
  WIZARD_AGAIN,
  WIZARD_NUDGE,
  WIZARD_AGAIN_GIFT,
  WIZARD_GIVES_BAG,
  WIZARD_PLAIN,
  WIZARD_PLAIN_GIFT,
  WIZARD_START,
  WIZARD_TIPS,
} from "../lib/quest/intro-script";
import { readLessonDone, writeLessonDone } from "../lib/quest/lesson-flag";
import { LEVELS, type LevelId } from "../lib/quest/level-data";
import {
  CAST_QUESTION,
  teacherTitle,
} from "../lib/quest/spell-lesson";
import {
  clearLevelProgress,
} from "../lib/quest/progress";
import {
  TIER_NAMES,
  levelQuestions,
} from "../lib/quest/quiz";
import {
  type WizardState,
  poofDone,
  spawnWizard,
  startPoof,
  tickWizard,
} from "../lib/quest/wizard";
import { type FightConfig, QuestBoss } from "../components/QuestBoss";
import { type PlayerSpell, playerSpell } from "../lib/quest/boss/player-spells";
import { QuestLevelSelect } from "../components/QuestLevelSelect";
import { SpeedRunBadge } from "../components/SpeedRunBadge";
import { QuestStatsWindow } from "../components/QuestStatsWindow";
import { useRecordQuestEntry } from "../lib/quest/stats";
import { levelKey, useSpeedRun } from "../lib/quest/speed-run";
import { QuestStage2 } from "../components/QuestStage2";
import { QuestGate } from "../components/QuestGate";
import {
  levelsBeaten,
  recordQuestProgress,
  useQuestProgressSync,
} from "../lib/quest/account-progress";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/quest",
  component: QuestRoute,
});

/** One world tick: 140 ms, the same pace as the approved level demo. */
const TICK_MS = 140;
/** The quest starts on level 1; leaving through the gate opens the next. */
const FIRST_LEVEL: LevelId = 1;
/** Ticks of standing still before the wizard gives a hint: about 8 seconds. */
const IDLE_TICKS = 60;

interface Message {
  title?: string;
  body: string;
  tone: "info" | "danger";
}

const WELCOME: Message = {
  body: "Walk in from the left. Tap a villager next to you to talk, and keep away from the soldiers: they take your spells. The boss gate is on the right.",
  tone: "info",
};

/** The welcome note for the levels after the first. */
function levelWelcome(lv: LevelId): Message {
  const info = LEVELS[lv];
  return {
    title: `Level ${lv}: ${info.boss}, the ${info.area.toLowerCase()}`,
    body: "Meet the six people here, and keep away from the dangers: some take your spells, and some can hurt you. If you are hurt, look for a chef. The boss gate is on the right.",
    tone: "info",
  };
}

/**
 * Quest mode, level 1 (stage 2a): the village map with the shroud, walking,
 * the six villagers (introductions only) and the wandering soldiers. Quest
 * mode runs entirely in the browser and never calls the game backend.
 */
function QuestPlay({
  onFinish,
  onSecret,
  startLevel = FIRST_LEVEL,
}: {
  onFinish: () => void;
  /** The leprechaun took the player to the secret ICP ghost town. */
  onSecret: () => void;
  startLevel?: LevelId;
}) {
  const navigate = useNavigate();
  const { isAuthenticated } = useInternetIdentity();
  // The level being played. It changes when the player leaves through the
  // gate (next level) or is caught by a killer (previous level).
  const lvRef = useRef<LevelId>(startLevel);
  const LEVEL = lvRef.current;
  const info = LEVELS[LEVEL];
  // The speed-run clock for this level: signed-in, named players only.
  const speed = useSpeedRun(levelKey(1, LEVEL));

  const stRef = useRef<QuestState>(null as unknown as QuestState);
  if (stRef.current === null) {
    // The spell-binder keeps every spell earned so far; any older saved copy from earlier versions is cleared.
    clearLevelProgress(LEVEL);
    stRef.current = newLevel(LEVEL);
    setHeld(stRef.current, loadBinder());
    stRef.current.frisk = LEVEL === 1;
    // The prologue plays first for a new player; keep the world still.
    if (!readIntroSeen()) stRef.current.frozen = true;
  }
  const metRef = useRef<boolean[]>([false, false, false, false, false, false]);
  const talkRef = useRef(0);
  const pendingRef = useRef(0);
  // The bag, the binder, the guard's frisk and the walking pad.
  const bagRef = useRef<"closed" | "bag" | "binder">("closed");
  const bagWasFrozen = useRef(false);
  const friskRef = useRef(false);
  const friskDone = useRef(false);
  const padRef = useRef<PadVector>({ x: 0, y: 0 });
  // The spells left uncast when the last game ended (null while no game has ended).
  const unusedRef = useRef<PlayerSpell[] | null>(null);
  const moveRef = useRef<(dr: number, dc: number) => void>(() => {});
  // The house the player is inside (levels 1 and 2), who was beaten there, and the break-in fight.
  const houseRef = useRef<HouseDef | null>(null);
  const downedRef = useRef<Set<string>>(new Set());
  const houseFightRef = useRef(false);
  /** The short scene on screen (a fall, a crocodile attack, a punch on the nose) and what happens when it ends. */
  const mishapRef = useRef<{ kind: MishapKind; after: () => void } | null>(null);
  /** The crocodile that has caught the swimming player (its id), while the fight is on. */
  const crocFightRef = useRef(0);
  const [houseResult, setHouseResult] = useState<"win" | "lose" | null>(null);
  const nudgeRef = useRef({ x: 0, y: 0, until: 0 });
  const todRef = useRef(questTod());
  const enterRef = useRef<(h: HouseDef) => void>(() => {});
  const leprGoneRef = useRef(false);
  /** The cyclops was beaten in his cave and made his offering: no secret is asked for any more. */
  const cycImpressedRef = useRef(false);
  const [boardHost, setBoardHost] = useState<HTMLElement | null>(null);
  const lines = levelQuestions(LEVEL).sprites;
  // The boss gate screen, shown after "Leave now".
  const bossRef = useRef(false);
  // The death scene: set when the player is defeated, cleared by its button.
  const deathRef = useRef<{ cause: DeathCause; title: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const msgRef = useRef<Message>(startLevel > 1 ? levelWelcome(startLevel) : WELCOME);
  const gateRef = useRef(false);
  // The boss fight: open while the chess game is on screen.
  const fightRef = useRef(false);
  // The introduction: prologue scenes, then the wizard at the first move.
  const startPos = useRef({ r: stRef.current.pl.r, c: stRef.current.pl.c });
  const introRef = useRef<"prologue" | "play">(
    readIntroSeen() ? "play" : "prologue",
  );
  // A returning player is greeted too, with a shorter hello.
  const seenAtLoad = useRef(readIntroSeen());
  const wizPendingRef = useRef(true);
  const wizRef = useRef<WizardState | null>(null);
  const wizTalkRef = useRef<string | null>(null);
  const idleRef = useRef(0);
  const nudgedRef = useRef(false);
  // The spell teacher: any Battle arena character, chosen at random each visit.
  const teacherRef = useRef<string>("");
  // The one who teaches spell chess is always the witch, at home in her own house.
  if (teacherRef.current === "") teacherRef.current = "witch";
  const teacherName = teacherTitle(teacherRef.current);
  // "Do you know how to cast a spell?" is asked once, after the first spell.
  const askedRef = useRef(false);
  const castPromptRef = useRef(0);
  const guideRef = useRef(false);
  // Spells taken from the cyclops (level 4). They go with the next boss fight
  // and vanish on death, robbery or the next level, like every other spell.
  const cyclopsRef = useRef<PlayerSpell[]>([]);
  const fightCfgRef = useRef<FightConfig | undefined>(undefined);
  const [, bump] = useReducer((n: number) => n + 1, 0);

  const say = useCallback((m: Message) => {
    msgRef.current = m;
    bump();
  }, []);

  // The binder is kept in this browser, from level to level.
  const persist = useCallback(() => saveBinder(stRef.current.held), []);

  const redraw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      drawScene(ctx, stRef.current, {
        shroud: false,
        beacon: false,
        wizard: wizRef.current,
        teacher: { id: teacherRef.current, always: guideRef.current },
        tod: todRef.current,
      });
    }
  }, []);

  /** Back to the start of the previous level, with no spells. */
  const sendBack = useCallback(
    (title: string) => {
      const back = Math.max(1, lvRef.current - 1) as LevelId;
      lvRef.current = back;
      metRef.current = [false, false, false, false, false, false];
      const keep = stRef.current.held;
      leprGoneRef.current = false;
      stRef.current = newLevel(back);
      setHeld(stRef.current, keep);
      stRef.current.frisk = back === 1 && !friskDone.current;
      cyclopsRef.current = [];
      talkRef.current = 0;
      pendingRef.current = 0;
      persist();
      say({
        title,
        body: "You are back at the start of the previous level. The spells in your binder are safe.",
        tone: "danger",
      });
    },
    [say, persist],
  );

  /** The player is defeated: show the death scene first. */
  const showDeath = useCallback((cause: DeathCause, title: string) => {
    const st = stRef.current;
    st.frozen = true;
    st.path = [];
    pendingRef.current = 0;
    talkRef.current = 0;
    deathRef.current = { cause, title };
    bump();
  }, []);

  const handleEvents = useCallback(
    (events: QuestEvent[]) => {
      for (const ev of events) {
        const name = DANGER_NAMES[ev.by];
        if (ev.kind === "frisk") {
          friskRef.current = true;
          bump();
        } else if (ev.kind === "hurt") {
          say({
            title: `The ${name} hurt you!`,
            body: "You are at half health. A chef is waiting for you: look for the glowing + on the map. Another hit sends you back.",
            tone: "danger",
          });
        } else if (ev.kind === "stolen") {
          persist();
          const hadCyclops = cyclopsRef.current.length > 0;
          cyclopsRef.current = [];
          say(
            ev.lost > 0 || hadCyclops
              ? { title: `The ${name} took all your spells!`, body: "Keep your distance from the soldiers.", tone: "danger" }
              : { body: `The ${name} searched you, but you had no spells to lose.`, tone: "info" },
          );
        } else {
          // A second hit sends the player to the start of the previous level
          // (level 1 has no killers, so this is for later levels).
          showDeath(ev.by, `The ${name} caught you.`);
        }
      }
    },
    [say, persist, showDeath],
  );

  // The boss gate asks before leaving, but only when the player taps it.
  const checkGate = useCallback(() => {}, []);
  const openGate = useCallback(() => {
    const st = stRef.current;
    if (gateRef.current) return;
    gateRef.current = true;
    st.frozen = true;
    st.path = [];
    bump();
  }, []);

  const openTalk = useCallback(
    (i: number) => {
      const st = stRef.current;
      if (i <= 6) st.sel = i;
      st.frozen = true;
      st.path = [];
      talkRef.current = i;
      bump();
    },
    [],
  );

  const closeTalk = useCallback(() => {
    // Having met the teacher, the guide marker is no longer needed.
    if (talkRef.current === 7) guideRef.current = false;
    talkRef.current = 0;
    // After the first spell, the villager asks about casting before play goes on.
    if (castPromptRef.current > 0) {
      bump();
      return;
    }
    stRef.current.frozen = false;
    msgRef.current = {
      body: "Where next? The boss gate is on the right.",
      tone: "info",
    };
    bump();
  }, []);

  /** Call the wizard: he appears a few steps away and walks over. */
  const summonWizard = useCallback((script: string) => {
    const st = stRef.current;
    if (
      wizRef.current ||
      talkRef.current ||
      deathRef.current ||
      houseRef.current ||
      castPromptRef.current > 0 ||
      gateRef.current ||
      introRef.current !== "play"
    ) {
      return;
    }
    st.frozen = true;
    st.path = [];
    pendingRef.current = 0;
    wizRef.current = spawnWizard(st, script);
    bump();
  }, []);

  /** The talk is over (finished or skipped): he vanishes in sparkles. */
  const endWizardTalk = useCallback(() => {
    const w = wizRef.current;
    const script = wizTalkRef.current;
    wizTalkRef.current = null;
    if (
      script === WIZARD_START ||
      script === WIZARD_AGAIN ||
      script === WIZARD_PLAIN ||
      script === WIZARD_PLAIN_GIFT ||
      script === WIZARD_AGAIN_GIFT
    ) {
      wizPendingRef.current = false;
      writeIntroSeen();
    }
    // The wizard hands over the bag, with the spell-binder in it.
    if (script && WIZARD_GIVES_BAG.includes(script)) writeBagGiven();
    if (w) startPoof(w);
    bump();
  }, []);

  const endPrologue = useCallback(() => {
    introRef.current = "play";
    if (!wizRef.current && !talkRef.current && !gateRef.current) {
      stRef.current.frozen = false;
    }
    bump();
  }, []);

  const replayStory = useCallback(() => {
    if (wizRef.current || talkRef.current || gateRef.current) return;
    introRef.current = "prologue";
    stRef.current.frozen = true;
    stRef.current.path = [];
    bump();
  }, []);

  // Walking: the pad moves the player smoothly, every frame, not a step at a time.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      raf = requestAnimationFrame(frame);
      const st = stRef.current;
      if (document.hidden || introRef.current === "prologue" || bagRef.current !== "closed" || houseRef.current || st.frozen) return;
      // The river: crocodiles come for a swimmer, even one who stands still, and the one that arrives starts a fight.
      const caught = swimTick(st, dt);
      if (caught) {
        st.frozen = true;
        crocFightRef.current = caught;
        bump();
        return;
      }
      const nd = nudgeRef.current;
      const v = now < nd.until ? { x: nd.x, y: nd.y } : padRef.current;
      if (Math.hypot(v.x, v.y) < 0.12) {
        if (st.swim || st.crocs?.length) redraw();
        return;
      }
      const bumps = glide(st, v.x, v.y, dt, st.swim ? SWIM_PX : WALK_PX);
      // The chasms of level 4: one step too far and the player falls.
      if (st.lv === 4 && st.fx !== undefined && st.fy !== undefined && l4OnChasm(st.map, st.fx, st.fy)) {
        st.frozen = true;
        mishapRef.current = { kind: "fall", after: () => respawnAtStart(stRef.current) };
        bump();
        return;
      }
      for (const b of bumps) {
        // The boss gate and the house doors are entered by walking into them, the right way.
        if (st.map[b.r]?.[b.c] === "G") {
          openGate();
          return;
        }
        if (b.dr === -1 && v.y < -0.3 && Math.floor((st.fx ?? 0) / 16) === b.c) {
          const door = houseAtDoor(st.lv, b.r, b.c);
          if (door) {
            enterRef.current(door);
            return;
          }
        }
      }
      redraw();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [redraw, openGate]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      if (introRef.current === "prologue") return;
      // The bag pauses the whole game.
      if (bagRef.current !== "closed") return;
      // Indoors the map and its dangers wait.
      if (houseRef.current) return;
      const events = tickState(stRef.current);
      const wiz = wizRef.current;
      if (wiz) {
        if (tickWizard(stRef.current, wiz)) {
          wizTalkRef.current = wiz.script;
          bump();
        }
        if (poofDone(wiz)) {
          wizRef.current = null;
          if (!talkRef.current && !gateRef.current) {
            stRef.current.frozen = false;
          }
          bump();
        }
      } else if (
        wizPendingRef.current &&
        talkRef.current === 0 &&
        !gateRef.current
      ) {
        const p = stRef.current.pl;
        if (p.r !== startPos.current.r || p.c !== startPos.current.c) {
          summonWizard(
            !readGuidePref()
              ? hasBag()
                ? WIZARD_PLAIN
                : WIZARD_PLAIN_GIFT
              : seenAtLoad.current
                ? hasBag()
                  ? WIZARD_AGAIN
                  : WIZARD_AGAIN_GIFT
                : WIZARD_START,
          );
        } else {
          idleRef.current += 1;
          if (!nudgedRef.current && idleRef.current > IDLE_TICKS) {
            nudgedRef.current = true;
            summonWizard(
              !readGuidePref()
                ? hasBag()
                  ? WIZARD_PLAIN
                  : WIZARD_PLAIN_GIFT
                : seenAtLoad.current
                  ? hasBag()
                    ? WIZARD_AGAIN
                    : WIZARD_AGAIN_GIFT
                  : WIZARD_NUDGE,
            );
          }
        }
      }
      if (events.length) handleEvents(events);
      checkGate();
      redraw();
    }, TICK_MS);
    redraw();
    return () => window.clearInterval(id);
  }, [handleEvents, checkGate, redraw, openTalk, summonWizard]);

  /** Tap on sprite i: talk only when standing next to them. Walking up to someone never starts a talk. */
  const meet = useCallback(
    (i: number) => {
      const st = stRef.current;
      if (i <= 6) st.sel = i;
      if (nextToSprite(st, i)) {
        openTalk(i);
      } else {
        const who =
          i === 10
            ? "the leprechaun"
            : i === 9
            ? "the cyclops"
            : i === 7
            ? teacherName
            : i === 8
              ? (chefFor(lvRef.current)?.name ?? "the chef")
              : info.sprites[i - 1].name;
        say({ body: `Walk up next to ${who}, then tap them.`, tone: "info" });
      }
    },
    [info, say, openTalk, teacherName],
  );

  const onTalkResult = useCallback(
    (r: TalkResult) => {
      const st = stRef.current;
      const i = talkRef.current;
      metRef.current = metRef.current.map((m, j) => (j === i - 1 ? true : m));
      const lvNow = lvRef.current;
      const mine = spellOf(st.held, lvNow, i);
      const before = mine ? mine.tier : -1;
      if (r.tier > before) {
        setHeld(st, [
          ...st.held.filter((h) => !(h.sprite === i && (h.lv ?? lvNow) === lvNow)),
          { sprite: i, tier: r.tier, lv: lvNow },
        ]);
      }
      if (r.tier >= 0 && !askedRef.current && !readLessonDone()) {
        askedRef.current = true;
        castPromptRef.current = i;
      }
      persist();
      bump();
    },
    [persist],
  );

  /** The player ate a dish: a good one heals, a bad one is the end. */
  const eatDish = (good: boolean) => {
    const cur = stRef.current;
    if (good) {
      healPlayer(cur);
      talkRef.current = 0;
      cur.frozen = false;
      msgRef.current = {
        title: "You feel strong again!",
        body: "Your health is full. Keep away from the dangers.",
        tone: "info",
      };
      bump();
      redraw();
    } else {
      showDeath("rat", "The meal made you very sick.");
    }
  };

  /** The death scene is over: back to the start of the previous level. */
  const finishDeath = () => {
    const d = deathRef.current;
    deathRef.current = null;
    sendBack(d?.title ?? "You were defeated.");
    redraw();
  };

  /** The answer to "Do you know how to cast a spell?". */
  const answerCast = (knows: boolean) => {
    castPromptRef.current = 0;
    const st = stRef.current;
    if (knows) {
      writeLessonDone();
      msgRef.current = {
        body: "Where next? The boss gate is on the right.",
        tone: "info",
      };
    } else {
      guideRef.current = true;
      msgRef.current = {
        title: `Find the ${teacherName}.`,
        body: "She will teach you spell-chess. She is at home, in one of the village houses: walk up to a door to go in, then tap her.",
        tone: "info",
      };
    }
    st.frozen = false;
    bump();
    redraw();
  };

  /** The fight is over: the spells that were cast are used up; the rest stay in the binder. */
  const spendCast = () => {
    const unused = unusedRef.current;
    unusedRef.current = null;
    if (!unused) return;
    const left = unused.map((u) => `${u.sprite}-${u.tier}`);
    const kept = stRef.current.held.filter((h) => {
      const i = left.indexOf(`${h.sprite}-${h.tier}`);
      if (i < 0) return false;
      left.splice(i, 1);
      return true;
    });
    setHeld(stRef.current, kept);
    persist();
  };

  /** Go in through a door. */
  const enterHouse = (h: HouseDef) => {
    const st = stRef.current;
    st.path = [];
    padRef.current = { x: 0, y: 0 };
    houseRef.current = h;
    setHouseResult(null);
    bump();
  };

  const leaveHouse = () => {
    houseRef.current = null;
    houseFightRef.current = false;
    setHouseResult(null);
    padRef.current = { x: 0, y: 0 };
    say({ body: "Back in the village." , tone: "info" });
    bump();
    redraw();
  };

  /** The bag: tap yourself. It pauses the game until it is closed. */
  const openBag = useCallback(() => {
    const st = stRef.current;
    if (
      bagRef.current !== "closed" ||
      talkRef.current ||
      gateRef.current ||
      deathRef.current ||
      fightRef.current ||
      friskRef.current ||
      wizRef.current ||
      wizTalkRef.current ||
      castPromptRef.current > 0 ||
      introRef.current !== "play"
    ) {
      return;
    }
    if (!hasBag()) {
      say({ body: "You have no bag yet. The wizard has one for you.", tone: "info" });
      return;
    }
    bagWasFrozen.current = st.frozen;
    st.frozen = true;
    st.path = [];
    padRef.current = { x: 0, y: 0 };
    bagRef.current = "bag";
    bump();
  }, [say]);

  const closeBag = useCallback(() => {
    bagRef.current = "closed";
    stRef.current.frozen = bagWasFrozen.current;
    bump();
  }, []);

  /** Tapping is for doing things: talk to someone beside you, or open the bag on yourself. It never walks. Only the gate works by walking into it. */
  const onCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const st = stRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * 16);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * 16);
    e.currentTarget.focus();
    if (st.frozen || r < 0 || c < 0 || r > 15 || c > 15) return;
    if (r === st.pl.r && c === st.pl.c) {
      openBag();
      return;
    }
    const ch = st.map[r][c];
    if (isSprite(ch)) {
      meet(spriteNumber(ch));
      return;
    }
  };

  const move = useCallback((dr: number, dc: number) => {
    // An arrow key pushes like the pad does, for a moment (in a house it steers the room).
    nudgeRef.current = { x: dc, y: dr, until: performance.now() + 170 };
  }, []);
  moveRef.current = move;
  enterRef.current = enterHouse;

  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const dirs: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      w: [-1, 0],
      s: [1, 0],
      a: [0, -1],
      d: [0, 1],
    };
    const d = dirs[e.key];
    if (!d) return;
    e.preventDefault();
    move(d[0], d[1]);
  };

  // Leaving the gate prompt: step back one tile so the prompt can show again.
  const closeGate = (leave: boolean) => {
    if (leave) {
      // The world stays still while the boss fight is open.
      bossRef.current = true;
      fightRef.current = true;
      fightCfgRef.current = cyclopsRef.current.length
        ? { extraSpells: cyclopsRef.current }
        : undefined;
      bump();
      return;
    }
    const st = stRef.current;
    bossRef.current = false;
    gateRef.current = false;
    const gate = findTile(st.map, "G");
    if (gate && st.pl.r === gate.r && st.pl.c === gate.c) st.pl = { r: st.pl.r, c: st.pl.c - 1 };
    st.frozen = false;
    say({ body: "Take your time. The gate will wait.", tone: "info" });
    redraw();
  };

  /** Continue past the boss gate: the binder comes along. */
  const nextLevel = () => {
    void speed.finish();
    // The boss is beaten: remember the level (in this browser, and in the
    // account when signed in) so it can be picked again later.
    recordQuestProgress({ sectionReached: [[1, LEVEL]] }, isAuthenticated);
    // Leaving level 6 finishes the Kingdom. Only a signed-in player counts.
    if (LEVEL >= 6) {
      if (isAuthenticated) recordQuestProgress({ realmsDone: [1] }, true);
      // Back to the black stage screen; the next realm is chosen there.
      onFinish();
      return;
    }
    const next = (LEVEL + 1) as LevelId;
    lvRef.current = next;
    guideRef.current = false;
    bossRef.current = false;
    gateRef.current = false;
    fightRef.current = false;
    pendingRef.current = 0;
    talkRef.current = 0;
    metRef.current = [false, false, false, false, false, false];
    const keep = stRef.current.held;
    leprGoneRef.current = false;
    stRef.current = newLevel(next);
    setHeld(stRef.current, keep);
    cyclopsRef.current = [];
    fightCfgRef.current = undefined;
    msgRef.current = levelWelcome(next);
    bump();
    redraw();
  };

  const msg = msgRef.current;
  const st = stRef.current;
  const talking = talkRef.current;
  // A tick means the player holds a spell from that villager right now.
  const gotSpell = info.sprites.map((_, i) => !!spellOf(st.held, LEVEL, i + 1));
  const metCount = gotSpell.filter(Boolean).length;

  return (
    <div
      className="min-h-screen bg-background px-4 py-6 text-foreground"
      data-ocid="quest.page"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <header className="space-y-1">
          <h1 className="text-xl font-display font-semibold">
            Level {LEVEL}: {info.boss}, the {info.area.toLowerCase()}
          </h1>
          <p className="text-sm text-muted-foreground">
            English focus: {info.focus.toLowerCase()}.{" "}
            {isAuthenticated
              ? "Signed in. Every boss you beat is saved to your account."
              : "Guest: your progress is kept in this browser only. Sign in to save it to your account."}
          </p>
        </header>

        <div className="flex flex-wrap items-start gap-4">
          <div ref={setBoardHost} className="relative w-[512px] max-w-full">
          {houseRef.current && (
            <QuestHouse
              key={houseRef.current.id}
              house={houseRef.current}
              padRef={padRef}
              nudgeRef={nudgeRef}
              paused={talking > 0 || bagRef.current !== "closed" || houseFightRef.current}
              downed={downedRef.current.has(houseRef.current.id)}
              result={houseResult}
              teacherId={teacherRef.current}
              leprechaunGone={leprGoneRef.current}
              onTalk={(kind) => openTalk(kind === "teacher" ? 7 : kind === "cyclops" ? 9 : 10)}
              onImpressed={() => {
                cycImpressedRef.current = true;
                openTalk(9);
              }}
              onBag={openBag}
              onHint={(text) => say({ body: text, tone: "info" })}
              onFight={() => {
                houseFightRef.current = true;
                bump();
              }}
              onDowned={() => {
                if (houseRef.current) downedRef.current.add(houseRef.current.id);
                if (houseRef.current?.kind === "cyclops") cycImpressedRef.current = true;
                bump();
              }}
              onExit={leaveHouse}
            />
          )}
          <canvas
            ref={canvasRef}
            width={256}
            height={256}
            tabIndex={0}
            aria-label="Quest map. Use the walking pad or the arrow keys to walk. Tap a person next to you to talk, or tap yourself to open the bag. Walk into the boss gate to go through it."
            onClick={onCanvasClick}
            onKeyDown={onKeyDown}
            data-ocid="quest.canvas"
            className={`block w-[512px] max-w-full cursor-pointer rounded-lg border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring ${houseRef.current ? "invisible" : ""}`}
            style={{ imageRendering: "pixelated" }}
          />
          </div>

          <div className="min-w-[220px] flex-1 space-y-3 text-sm">
            {castPromptRef.current === 0 && (
            <div data-ocid="quest.spells">
              <p className="font-medium">Spells in hand: {st.spells}</p>
              {cyclopsRef.current.length > 0 && (
                <p className="text-xs text-muted-foreground" data-ocid="quest.cyclops_spells">
                  Cyclops spells: {cyclopsRef.current.length}
                </p>
              )}
              {LEVEL > 1 && (
                <p
                  className="flex items-center gap-1.5"
                  data-ocid="quest.health"
                >
                  <span>Health:</span>
                  <span
                    aria-hidden="true"
                    className="text-lg leading-none"
                    style={{
                      background: `linear-gradient(90deg, #e0453a ${st.hp >= 2 ? 100 : 50}%, #9a9a9a ${st.hp >= 2 ? 100 : 50}%)`,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      color: "transparent",
                    }}
                  >
                    ♥
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {st.hp >= 2 ? "full" : "half"}
                  </span>
                </p>
              )}
              {st.held.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {st.held
                    .map((h) => `${TIER_NAMES[h.tier]} (${LEVELS[(h.lv ?? LEVEL) as LevelId].sprites[h.sprite - 1].name})`)
                    .join(", ")}
                </p>
              )}
            </div>
            )}

            {talking === 0 && castPromptRef.current === 0 && (
              <>
                <div data-ocid="quest.villager_chips" className="space-y-1.5">
                  <p className="text-xs text-muted-foreground" data-ocid="quest.met">
                    Spells from {metCount} of 6 people
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {info.sprites.map((s, i) => (
                      <span
                        key={s.name}
                        title={`${s.name}, ${s.profession.toLowerCase()}`}
                        aria-label={`${s.name}, ${s.profession.toLowerCase()}${gotSpell[i] ? ", gave you a spell" : ""}`}
                        data-ocid={`quest.sprite.${i + 1}`}
                        className={`inline-flex size-9 items-center justify-center rounded-full border text-sm ${
                          st.sel === i + 1
                            ? "border-primary font-medium"
                            : "border-border"
                        } ${gotSpell[i] ? "bg-emerald-500/15" : "bg-background"}`}
                      >
                        {gotSpell[i] ? "✓" : i + 1}
                      </span>
                    ))}
                  </div>
                  {st.sel > 0 && (
                    <p className="text-xs">
                      {st.sel}. {info.sprites[st.sel - 1].name},{" "}
                      {info.sprites[st.sel - 1].profession.toLowerCase()}
                    </p>
                  )}
                </div>
              </>
            )}

            {talking === 8 && chefFor(LEVEL) && (
              <QuestChef
                key={`chef-${LEVEL}`}
                chef={chefFor(LEVEL) as NonNullable<ReturnType<typeof chefFor>>}
                onEat={eatDish}
                onClose={closeTalk}
              />
            )}

            {talking === 10 && (
              <QuestLeprechaun
                key="leprechaun"
                onPass={() => {
                  recordQuestProgress({ unlockedStages: ["icp-ghost-town"] }, isAuthenticated);
                  onSecret();
                }}
                onClose={(gone) => {
                  if (gone) {
                    removeLeprechaun(stRef.current);
                    leprGoneRef.current = true;
                  }
                  closeTalk();
                  redraw();
                }}
              />
            )}

            {talking === 9 && (
              <QuestCyclops
                key="cyclops"
                taken={cyclopsRef.current}
                impressed={cycImpressedRef.current}
                onTake={(s) => {
                  cyclopsRef.current = [...cyclopsRef.current, s];
                  bump();
                }}
                onDrop={(n) => {
                  cyclopsRef.current = cyclopsRef.current.filter((x) => x.name !== n);
                  bump();
                }}
                onClose={closeTalk}
              />
            )}

            {talking === 7 && (
              <QuestSpellLesson
                key="lesson"
                teacher={teacherRef.current}
                onClose={closeTalk}
              />
            )}

            {talking > 0 && talking <= 6 && (
              <QuestTalk
                key={`${LEVEL}-${talking}`}
                level={LEVEL}
                spriteNumber={talking}
                lines={lines[talking - 1]}
                heldTier={spellOf(st.held, LEVEL, talking)?.tier ?? -1}
                boardHost={boardHost}
                onResult={onTalkResult}
                onClose={closeTalk}
              />
            )}

            {castPromptRef.current > 0 && talking === 0 && (
              <div
                ref={(el) =>
                  el?.scrollIntoView?.({ block: "nearest", behavior: "smooth" })
                }
                className="space-y-2 rounded-lg border border-border bg-card px-3 py-3"
                data-ocid="quest.cast_prompt"
              >
                <p className="font-medium">
                  {info.sprites[castPromptRef.current - 1].name} asks:
                </p>
                <p>{CAST_QUESTION}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => answerCast(true)}
                    data-ocid="quest.cast_prompt.yes"
                    className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
                  >
                    Yes, I do
                  </button>
                  <button
                    type="button"
                    onClick={() => answerCast(false)}
                    data-ocid="quest.cast_prompt.no"
                    className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
                  >
                    No, show me
                  </button>
                </div>
              </div>
            )}

            {talking === 0 && castPromptRef.current === 0 && (
            <div
              className={`rounded-lg px-3 py-2 ${
                msg.tone === "danger"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted text-foreground"
              }`}
              role="status"
              data-ocid="quest.message"
            >
              {msg.title && <p className="font-medium">{msg.title}</p>}
              <p>{msg.body}</p>
            </div>
            )}

            {gateRef.current && !bossRef.current && (
              <div
                className="space-y-2 rounded-lg border border-border bg-card px-3 py-3"
                data-ocid="quest.gate_prompt"
              >
                <p className="font-medium">Ready to play against {info.boss}?</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => closeGate(true)}
                    data-ocid="quest.gate_prompt.leave"
                    className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => closeGate(false)}
                    data-ocid="quest.gate_prompt.stay"
                    className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
                  >
                    Not yet
                  </button>
                </div>
              </div>
            )}

            {talking === 0 && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => summonWizard(WIZARD_TIPS)}
                  disabled={wizRef.current !== null || gateRef.current || houseRef.current !== null}
                  data-ocid="quest.help_button"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 hover:bg-muted/60 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  ? Ask the wizard
                </button>
                <button
                  type="button"
                  onClick={replayStory}
                  disabled={wizRef.current !== null || gateRef.current || houseRef.current !== null}
                  data-ocid="quest.story_button"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 hover:bg-muted/60 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  Story
                </button>
              </div>
            )}

            {talking === 0 && (
            <button
              type="button"
              onClick={() => navigate({ to: "/" })}
              data-ocid="quest.back_button"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              Back to login
            </button>
            )}
          </div>
        </div>
      </div>
      {introRef.current === "play" && (
        <MovePad
          id={`stage1-${LEVEL}`}
          onVector={(v) => {
            padRef.current = v;
          }}
          disabled={
            st.frozen ||
            talking > 0 ||
            gateRef.current ||
            bagRef.current !== "closed" ||
            fightRef.current ||
            houseFightRef.current ||
            friskRef.current
          }
        />
      )}
      {crocFightRef.current > 0 && !mishapRef.current && (
        <QuestFight
          croc
          onResult={(r) => {
            const id = crocFightRef.current;
            crocFightRef.current = 0;
            if (r === "win") {
              sinkCroc(stRef.current, id);
              mishapRef.current = { kind: "punch", after: () => { stRef.current.frozen = false; } };
            } else {
              mishapRef.current = { kind: "shred", after: () => respawnAtStart(stRef.current) };
            }
            bump();
          }}
        />
      )}
      {mishapRef.current && (
        <QuestMishap
          kind={mishapRef.current.kind}
          onDone={() => {
            const m = mishapRef.current;
            mishapRef.current = null;
            m?.after();
            bump();
            redraw();
          }}
        />
      )}
      {houseFightRef.current && houseRef.current?.owner && (
        <QuestFight
          house={houseRef.current}
          onResult={(r) => {
            houseFightRef.current = false;
            setHouseResult(r);
            bump();
          }}
        />
      )}
      {friskRef.current && (
        <QuestFrisk
          spellCount={st.held.length}
          onDone={() => {
            // The guard takes whatever spells were earned here, and lets the player go.
            friskRef.current = false;
            friskDone.current = true;
            setHeld(stRef.current, []);
            persist();
            stRef.current.frozen = false;
            say({ body: "The guard took all your spells. Earn them again, and keep away from the soldiers.", tone: "danger" });
            redraw();
          }}
        />
      )}
      {bagRef.current === "bag" && (
        <QuestBag
          slots={[]}
          spellCount={st.held.length}
          onBinder={() => {
            bagRef.current = "binder";
            bump();
          }}
          onClose={closeBag}
        />
      )}
      {bagRef.current === "binder" && (
        <QuestBinder
          pages={st.held.map((h): ScrollPage => {
            const ps = playerSpell(h.sprite, h.tier);
            const name = ps?.name ?? "Spell";
            return { name, image: spellImageFor(name), blurb: ps ? `${TIER_NAMES[h.tier]}: ${ps.blurb}` : undefined };
          })}
          onClose={() => {
            bagRef.current = "bag";
            bump();
          }}
        />
      )}
      {deathRef.current && (
        <QuestDeath
          cause={deathRef.current.cause}
          backTo={Math.max(1, LEVEL - 1)}
          onDone={finishDeath}
        />
      )}
      {fightRef.current && (
        <QuestBoss
          level={LEVEL}
          held={st.held}
          fight={{ ...fightCfgRef.current, onEnd: (_r, unused) => (unusedRef.current = unused) }}
          onWin={() => {
            spendCast();
            nextLevel();
          }}
          onLeave={() => {
            spendCast();
            fightRef.current = false;
            bossRef.current = false;
            bump();
          }}
        />
      )}
      {introRef.current === "prologue" && (
        <QuestPrologue onDone={endPrologue} />
      )}
      {wizTalkRef.current && (
        <QuestWizardBox start={wizTalkRef.current} onEnd={endWizardTalk} level={lvRef.current} />
      )}
    </div>
  );
}

/** The black gate screen comes first; the realm's levels start after it. */
function QuestRoute() {
  // Each visit to Quest mode is counted once (for the owner's window).
  useRecordQuestEntry();
  return (
    <QuestRouteInner />
  );
}

function QuestRouteInner() {
  const navigate = useNavigate();
  const { isAuthenticated } = useInternetIdentity();
  const [realm, setRealm] = useState<number | null>(null);
  /** The ghost town's door was tapped: the corner buttons of the menu fade away. */
  const [doorTapped, setDoorTapped] = useState(false);
  /** Set when the hero has died on the canyon wall: the gate opens on the ghost town's quest boxes. */
  const [fell, setFell] = useState(false);
  /** Level chosen on the level-select screen, or null while choosing. */
  const [startAt, setStartAt] = useState<LevelId | null>(null);
  // Progress saved in the account is pulled in when the player signs in; the
  // gate is redrawn when it brings something new.
  const savedVersion = useQuestProgressSync();
  if (realm === null) {
    return (
      <>
        <QuestGate
          key={savedVersion}
          signedIn={isAuthenticated}
          onEnter={(r) => {
            setFell(false);
            setDoorTapped(false);
            setRealm(r);
          }}
          onBack={() => navigate({ to: "/" })}
          startInLog={fell}
          onLeaving={() => setDoorTapped(true)}
        />
        {/* The owner's player counts and the speed run switch show on the selection screens only, never while a quest is being played. */}
        {!doorTapped && <QuestStatsWindow />}
        {!doorTapped && <SpeedRunBadge />}
      </>
    );
  }
  if (realm === 3) {
    return (
      <QuestForum
        signedIn={isAuthenticated}
        onExit={() => setRealm(null)}
        onDied={() => {
          setFell(true);
          setRealm(null);
        }}
      />
    );
  }
  if (realm === 2) {
    return <QuestStage2 signedIn={isAuthenticated} onExit={() => setRealm(null)} />;
  }
  const beaten = levelsBeaten(realm);
  if (startAt === null && beaten > 0) {
    return (
      <>
        <QuestLevelSelect
          beaten={beaten}
          onPick={(n) => setStartAt(n as LevelId)}
          onBack={() => setRealm(null)}
        />
        <SpeedRunBadge />
      </>
    );
  }
  return (
    <QuestPlay
      key={startAt ?? 1}
      startLevel={startAt ?? FIRST_LEVEL}
      onSecret={() => {
        setStartAt(null);
        setRealm(3);
      }}
      onFinish={() => {
        setStartAt(null);
        setRealm(null);
      }}
    />
  );
}
