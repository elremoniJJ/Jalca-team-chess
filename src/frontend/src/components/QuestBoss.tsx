import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { PieceType, Team } from "../backend";
import {
  type Board,
  type Color,
  type Game,
  type Move,
  type PT,
  type Pc,
  applyMove,
  inCheck,
  legalFrom,
  legalMoves,
  newGame,
  squareName,
  statusOf,
} from "../lib/quest/boss/chess";
import {
  type BotMemory,
  castSpell,
  chooseMove,
  hasEffect,
  meetShield,
  type Persona,
  type SpellDef,
  TIERS,
  type TierKey,
  newMemory,
  personaForLevel,
  pickSpell,
  spellDue,
  spellPower,
} from "../lib/quest/boss/jalca";
import {
  type Diseased,
  afterMove as diseaseAfterMove,
  moveExtras,
} from "../lib/quest/boss/disease";
import { type PlayerSpell, playerSpell } from "../lib/quest/boss/player-spells";
import type { HeldSpell } from "../lib/quest/engine";
import {
  FIRE_STAGGER_MS,
  type FireParticles,
  makeFireParticles,
} from "../lib/spell-fx";
import { MedievalPiece } from "./MedievalPieces";
import { MoveTrail } from "./MoveTrail";
import { FearBanner, FearDrops, FearFlash, fearClass, useFearFlash } from "./FearFx";
import { type CastEntry, type PanelInstrument, type PanelSpell, QuestBossPanel } from "./QuestBossPanel";
import { DancerBadge } from "./DancerBadge";
import { QuestBossScene, type BossSceneButton } from "./QuestBossScene";
import { OfficerCap, QuestDiseaseMark } from "./QuestDiseaseMark";
import { WindFx, isWindFxSpell } from "./WindFx";
import { PincerCrabs } from "./PincerCrabs";
import { chooseCrabMove } from "../lib/quest/boss/crab";
import { type QuestBanner, QuestSpellBanner } from "./QuestSpellBanner";
import { bossArtFor, type BossSceneId } from "../lib/quest/boss-art";

/**
 * Optional set-up for a Stage 2 fight. Without it the component plays the
 * Easy Jalca of the given level, exactly as in Stage 1.
 */
export interface FightConfig {
  /** One bot, or two for team chess (they take turns choosing the move). */
  bots?: Persona[];
  tier?: TierKey;
  /** Neither side casts. */
  noSpells?: boolean;
  /** Only the bot has no spells; the player may cast. */
  botNoSpells?: boolean;
  /** Black pawns are drawn as traffic officers. */
  pawnSkin?: "officer";
  /** Spells the player starts with besides the held ones (perks, rat tails, birds). */
  extraSpells?: PlayerSpell[];
  /** Pixel sprite id of the opponent, e.g. "bot-peon". */
  sprite?: string;
  /** Own pictures and conversation for the start, win, loss and resignation. */
  scene?: (id: BossSceneId, buttons: BossSceneButton[]) => ReactNode;
  /** The player has an Orc horn: a button cures the fear on their pieces (it never runs out and takes no turn). */
  horn?: boolean;
  /** The player carries the go-go dancer (the Hex instrument): once a game she turns a random enemy piece to his side. */
  hex?: boolean;
  /** A computer-played friend on the player's team: White's moves alternate between the ally (first) and the player. */
  ally?: { name: string };
  /** Plays the boss's moves instead of the Jalca bot (the old man in Limbo). */
  botMove?: (g: Game) => Move | null;
  /** The only spells the boss has, each cast once (a shield entry adds to his Subao Ve). */
  botSpells?: PlayerSpell[];
  /** One game only: no rematch buttons when it is over (the caller closes the fight). */
  single?: boolean;
  /** Called once when the game ends, with the player's spells that were never cast. */
  onEnd?: (result: "won" | "lost" | "draw", unused: PlayerSpell[]) => void;
  /** Called when a game ends with the extraSpells that were cast in it: they are spent, and stay gone in a rematch. */
  onSpent?: (spent: PlayerSpell[]) => void;
  /** A picture for the panel under the board once the game is over (the dance of the winner, the sulk of the loser). */
  resultArt?: (result: "won" | "lost" | "draw") => ReactNode;
}

interface QuestBossProps {
  level: number;
  held: HeldSpell[];
  fight?: FightConfig;
  onWin: () => void;
  onLeave: () => void;
}

type Result = null | "won" | "lost" | "draw";

interface FxEntry {
  id: number;
  square: number;
  kind: "fire" | "light";
  delayMs: number;
  piece: Pc;
  particles?: FireParticles;
}

const THINK_MS = 900;
/** How long a spell's effect plays before the game goes on. */
const FX_MS = 1900;
/** A pause after the animation of his spell ends, before his move, so the two can be told apart. */
const SPELL_GAP_MS = 2000;
const TIER_NAMES = ["Basic", "Skilled", "Advanced", "Mastery", "OP"];

/** Pieces of one colour that were on `before` but are gone from `after`. */
function lostPieces(before: Board, after: Board, color: Color): Pc[] {
  const left: Record<string, number> = {};
  for (const p of after) if (p && p.c === color) left[p.t] = (left[p.t] ?? 0) + 1;
  const gone: Pc[] = [];
  for (const p of before) {
    if (!p || p.c !== color) continue;
    if ((left[p.t] ?? 0) > 0) left[p.t] -= 1;
    else gone.push({ t: p.t as PT, c: color });
  }
  return gone;
}

const reducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A boss fight: a game of chess against an Easy Jalca. You play White. */
export function QuestBoss({ level, held, fight, onWin, onLeave }: QuestBossProps) {
  const bots = fight?.bots ?? [personaForLevel(level)];
  const bossName = bots.map((b) => b.name).join(" & ");
  const tier = TIERS[fight?.tier ?? "easy"];
  const noSpells = fight?.noSpells === true;
  const botNoSpells = noSpells || fight?.botNoSpells === true;
  const extra = fight?.extraSpells;
  const spells = useMemo(
    () =>
      noSpells
        ? []
        : [
            ...(extra ?? []),
            ...held
              .slice()
              .sort((a, b) => a.sprite - b.sprite)
              .map((h) => playerSpell(h.sprite, h.tier))
              .filter((s): s is PlayerSpell => s !== null),
          ],
    [held, extra, noSpells],
  );
  const [game, setGame] = useState<Game>(() => newGame());
  const gameRef = useRef<Game>(game);
  const memsRef = useRef<BotMemory[]>(bots.map(() => newMemory()));
  /** Turns the bot side has played; with two bots they alternate. */
  const botTurnNo = useRef(0);
  /** White moves played so far; with an ally, even numbers are the ally's and odd numbers the player's. */
  const whiteNo = useRef(0);
  const ally = fight?.ally;
  const allyTurnRef = useRef<() => void>(() => {});
  const isAllyTurn = () => ally !== undefined && whiteNo.current % 2 === 0;
  const diseaseRef = useRef<Diseased[]>([]);
  /** Moves the boss must still make without moving forward (fear spells). */
  const fearRef = useRef(0);
  /** Moves the player must still make without moving forward (the officer's fear spells). */
  const playerFearRef = useRef(0);
  /** Pieces of yours clamped by the Crab-man's Pincer: square and turns left. */
  const frozenRef = useRef<{ sq: number; turns: number }[]>([]);
  const [frozen, setFrozenState] = useState<{ sq: number; turns: number }[]>([]);
  const setFrozen = (f: { sq: number; turns: number }[]) => {
    frozenRef.current = f;
    setFrozenState(f);
  };
  /** The player's legal moves from a square, honouring fear and the Pincer. */
  const playerMoves = (g: Game, from: number) => {
    let all = legalFrom(g, from);
    const clamp = frozenRef.current.filter((f) => g.board[f.sq]?.c === "White");
    if (clamp.length > 0 && clamp.some((f) => f.sq === from)) {
      // A clamped piece stays put, unless nothing else could move (then the claw lets go).
      const free = legalMoves(g).some((m) => !clamp.some((f) => f.sq === m.from));
      if (free) all = [];
    }
    if (playerFearRef.current <= 0) return all;
    const calm = (m: { from: number; to: number }) => (m.to >> 3) <= (m.from >> 3);
    const mine = all.filter(calm);
    if (mine.length > 0) return mine;
    return legalMoves(g).some(calm) ? [] : all;
  };
  const [diseased, setDiseased] = useState<Diseased[]>([]);
  const bannerId = useRef(0);
  const [banner, setBanner] = useState<QuestBanner | null>(null);
  /** The wind effect over the board while a Hex wind spell plays out. */
  const [windFx, setWindFx] = useState<{ id: number; name: string; black: boolean; moves?: [number, number][] } | null>(null);
  useEffect(() => {
    if (!windFx) return;
    const t = window.setTimeout(() => setWindFx(null), 3200);
    return () => window.clearTimeout(t);
  }, [windFx]);
  const announce = useCallback((name: string, sub: string) => {
    setBanner({ id: ++bannerId.current, name, sub });
  }, []);
  const shieldRef = useRef(0);
  /** The boss's own Subao Ve (Nightmarish): its power, and whether it has been cast. */
  const botShieldRef = useRef(0);
  const botShieldDone = useRef(false);
  /** The old man's spells that are still to be cast, and the one picked for this turn. */
  const botList = useRef<PlayerSpell[] | null>(fight?.botSpells ? [...fight.botSpells] : null);
  const botPending = useRef<SpellDef | null>(null);
  /** Every step of the game (moves and spells), so the game can be looked through when it is over. */
  const histRef = useRef<{ game: Game; label: string; kind: "start" | "move" | "spell" }[]>([{ game: newGame(), label: "The start", kind: "start" }]);
  const [reviewAt, setReviewAt] = useState<number | null>(null);
  /** Which review arrow was pressed last (its move is named beneath it when the arrows stand at the board's sides). */
  const [reviewDir, setReviewDir] = useState<"back" | "fwd">("back");
  const logStep = (g: Game, label: string, kind: "move" | "spell") => {
    histRef.current = [...histRef.current, { game: g, label, kind }];
  };
  const moveText = (m: Move) => `${squareName(m.from)} to ${squareName(m.to)}${m.promo ? `, becoming a ${m.promo.toLowerCase()}` : ""}`;
  const timers = useRef<number[]>([]);
  const alive = useRef(true);
  const boardBox = useRef<HTMLDivElement | null>(null);
  const fxId = useRef(0);
  const [selected, setSelected] = useState<number | null>(null);
  /** The square the player has chosen to move to; a second tap confirms. */
  const [dest, setDest] = useState<number | null>(null);
  /** The pawn moves waiting for the player to say what the pawn becomes. */
  const [promo, setPromo] = useState<Move[] | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  // Fights with their own boss or scenes (Stage 2) bring their own pictures;
  // a fight that only adds spells (the cyclops) keeps the level boss's art.
  const ownBoss = fight !== undefined && (fight.bots !== undefined || fight.scene !== undefined);
  const art = ownBoss ? null : bossArtFor(level);
  const [intro, setIntro] = useState(art !== null || fight?.scene !== undefined);
  const [resigned, setResigned] = useState(false);
  const [endShown, setEndShown] = useState(false);
  const [last, setLast] = useState<{ move: Move; n: number } | null>(null);
  const [shield, setShield] = useState(0);
  const [used, setUsed] = useState<boolean[]>(() => spells.map(() => false));
  const [castThisTurn, setCastThisTurn] = useState(false);
  const endedRef = useRef(false);
  const usedRef = useRef(used);
  usedRef.current = used;
  const onEndRef = useRef(fight?.onEnd);
  onEndRef.current = fight?.onEnd;
  const onSpentRef = useRef(fight?.onSpent);
  onSpentRef.current = fight?.onSpent;
  /** Spells of the book already handed over as spent (each only once, however the game is left). */
  const spentIdx = useRef<Set<number>>(new Set());
  const settleSpent = () => {
    const nExtra = extra?.length ?? 0;
    const fresh = spells.flatMap((sp, i) => (i < nExtra && usedRef.current[i] && !spentIdx.current.has(i) ? [[i, sp] as const] : []));
    if (fresh.length === 0 || !onSpentRef.current) return;
    for (const [i] of fresh) spentIdx.current.add(i);
    onSpentRef.current(fresh.map(([, sp]) => sp));
  };
  const settleSpentRef = useRef(settleSpent);
  settleSpentRef.current = settleSpent;
  const leave = () => {
    settleSpent();
    onLeave();
  };
  useEffect(() => {
    if (result === null || endedRef.current) return;
    endedRef.current = true;
    onEndRef.current?.(result, spells.filter((_, i) => !usedRef.current[i]));
    settleSpentRef.current();
  }, [result, spells]);
  /** The go-go dancer has been used in this game (she can be used once). */
  const [dancerUsed, setDancerUsed] = useState(false);
  const [casts, setCasts] = useState<CastEntry[]>([]);
  const [takenByYou, setTakenByYou] = useState<Pc[]>([]);
  const [takenByBoss, setTakenByBoss] = useState<Pc[]>([]);
  const [fx, setFx] = useState<FxEntry[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [boardPx, setBoardPx] = useState(0);
  // Fear spells: turns left for you and for the boss, mirrored from the refs
  // after every render so the board can shake the frightened pieces.
  const [fearView, setFearView] = useState({ player: 0, boss: 0 });
  useEffect(() => {
    if (fearView.player !== playerFearRef.current || fearView.boss !== fearRef.current) {
      setFearView({ player: playerFearRef.current, boss: fearRef.current });
    }
  });
  const fearFlash = useFearFlash(fearView.player, fearView.boss, "You", bossName);
  const [msg, setMsg] = useState<string>(
    `${bossName} sits across the board. You are White. Your move.`,
  );

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      for (const t of timers.current) window.clearTimeout(t);
    };
  }, []);

  // Keep the effect layer the same size as the board.
  useEffect(() => {
    const el = boardBox.current;
    if (!el) return;
    const measure = () => setBoardPx(el.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      if (alive.current) fn();
    }, ms);
    timers.current.push(t);
  }, []);

  const put = useCallback((g: Game) => {
    gameRef.current = g;
    setGame(g);
  }, []);

  /** Play the fire or light effect on every square a spell changed. */
  const playFx = useCallback(
    (before: Board, after: Board, touched: number[]) => {
      if (reducedMotion()) return;
      const sorted = [...touched].sort((a, b) => a - b);
      const entries: FxEntry[] = [];
      const hide: number[] = [];
      sorted.forEach((sq, i) => {
        const b = before[sq];
        const a = after[sq];
        if (b && !a) {
          entries.push({
            id: ++fxId.current,
            square: sq,
            kind: "fire",
            delayMs: i * FIRE_STAGGER_MS,
            piece: b,
            particles: makeFireParticles(),
          });
        } else if (a) {
          entries.push({
            id: ++fxId.current,
            square: sq,
            kind: "light",
            delayMs: i * FIRE_STAGGER_MS,
            piece: a,
          });
          hide.push(sq);
        }
      });
      if (entries.length === 0) return;
      setFx((prev) => [...prev, ...entries]);
      setHidden((prev) => [...prev, ...hide]);
      later(() => {
        setFx((prev) => prev.filter((e) => !entries.some((x) => x.id === e.id)));
        setHidden((prev) => prev.filter((s) => !hide.includes(s)));
      }, FX_MS);
    },
    [later],
  );

  /** Look at the position; returns true when the game is over. */
  const settle = useCallback(
    (g: Game): boolean => {
      const st = statusOf(g);
      if (st === "checkmate") {
        const won = g.turn === "Black";
        setResult(won ? "won" : "lost");
        setMsg(
          won
            ? `Checkmate! You beat ${bossName}.`
            : `Checkmate. ${bossName} wins this time.`,
        );
        return true;
      }
      if (st === "stalemate" || st === "draw") {
        setResult("draw");
        setMsg("The game is a draw. You can try again.");
        return true;
      }
      return false;
    },
    [bossName],
  );

  /** A spell that leaves the other king in check wins the game. */
  const spellCheckEnd = useCallback(
    (caster: "White" | "Black"): boolean => {
      setResult(caster === "White" ? "won" : "lost");
      setMsg(
        caster === "White"
          ? `Your spell leaves ${bossName}'s king in check. You win!`
          : `${bossName}'s spell leaves your king in check. He wins this time.`,
      );
      return true;
    },
    [bossName],
  );

  /** Count the move for every diseased piece; the ones that run out die. */
  const diseaseStep = useCallback(
    (before: Game, m: Move, next: Game, mover: Color): { game: Game; over: boolean } => {
      if (diseaseRef.current.length === 0) return { game: next, over: false };
      const o = diseaseAfterMove(next.board, diseaseRef.current, mover, m, moveExtras(before, m));
      diseaseRef.current = o.items;
      setDiseased(o.items);
      if (o.died.length === 0) return { game: next, over: false };
      const game: Game = { ...next, board: o.board };
      playFx(next.board, o.board, o.died);
      const names = o.died
        .map((sq) => next.board[sq])
        .filter((p): p is Pc => p !== null)
        .map((p) => `${p.c === "White" ? "your" : "their"} ${p.t.toLowerCase()}`);
      if (o.moverKingExposed) {
        const youMoved = mover === "White";
        setResult(youMoved ? "lost" : "won");
        setMsg(
          youMoved
            ? "The disease killed a piece and left your king in check. You lose."
            : `The disease killed a piece and left ${bossName}'s king in check. You win!`,
        );
        return { game, over: true };
      }
      setMsg(`The disease kills ${names.join(" and ")}.`);
      return { game, over: false };
    },
    [bossName, playFx],
  );

  const botMove = useCallback(() => {
    const g = gameRef.current;
    const frightened = fearRef.current > 0;
    const crab = bots[botTurnNo.current % bots.length].crab === true;
    const m = crab
      ? chooseCrabMove(g, Math.random, frightened, memsRef.current[0].turns)
      : fight?.botMove
        ? fight.botMove(g)
        : chooseMove(g, Math.random, frightened);
    if (frightened && m) fearRef.current -= 1;
    const bi = botTurnNo.current % bots.length;
    if (!m) {
      settle(g);
      setBusy(false);
      return;
    }
    const next = applyMove(g, m);
    const lost = lostPieces(g.board, next.board, "White");
    if (lost.length > 0) setTakenByBoss((l) => [...l, ...lost]);
    memsRef.current[bi].turns += 1;
    botTurnNo.current += 1;
    const step = diseaseStep(g, m, next, "Black");
    put(step.game);
    logStep(step.game, `${bossName} moved ${moveText(m)}`, "move");
    setLast((p) => ({ move: m, n: (p?.n ?? 0) + 1 }));
    if (!step.over && !settle(step.game)) {
      if (diseaseRef.current.length === 0 || step.game === next) {
        setMsg(inCheck(step.game.board, "White") ? "You are in check!" : playerFearRef.current > 0 ? `Your move. You are afraid: no forward moves (${playerFearRef.current} left).` : "Your move.");
      }
    }
    setCastThisTurn(false);
    setBusy(false);
    if (ally && !step.over && gameRef.current.turn === "White" && whiteNo.current % 2 === 0) later(() => allyTurnRef.current(), 450);
  }, [ally, bots.length, diseaseStep, fight, later, put, settle]);

  const botTurn = useCallback(() => {
    setBusy(true);
    const bi = botTurnNo.current % bots.length;
    const bot = bots[bi];
    setMsg(`${bot.name} is thinking...`);
    later(() => {
      const g = gameRef.current;
      const mem = memsRef.current[bi];
      if (tier.shield === true && !botNoSpells && !botShieldDone.current) {
        // Nightmarish: the boss opens with a Subao Ve that can stop your killing spells.
        botShieldDone.current = true;
        botShieldRef.current = spellPower(Math.random);
        setCasts((l) => [...l, { who: "Black", name: "Subao Ve", landed: true }]);
        announce("Subao Ve", `${bot.name}: shield power ${botShieldRef.current}`);
        setMsg(`${bot.name} casts Subao Ve: a shield of power ${botShieldRef.current}.`);
        later(botMove, FX_MS + SPELL_GAP_MS);
        return;
      }
      if (!botNoSpells && botList.current) {
        // His own list: a spell every other turn, each only once.
        if (mem.turns >= 1 && mem.turns % 2 === 1) {
          const left = botList.current;
          const ok = left.filter((x) => x.shield !== undefined || (x.def !== undefined && hasEffect(g.board, "Black", x.def, diseaseRef.current)));
          if (ok.length > 0) {
            const chosen = ok[Math.floor(Math.random() * ok.length) % ok.length];
            botList.current = left.filter((x) => x !== chosen);
            if (chosen.shield !== undefined) {
              botShieldRef.current += chosen.shield;
              setCasts((l) => [...l, { who: "Black", name: "Subao Ve", landed: true }]);
              announce("Subao Ve", `${bot.name}: shield power ${botShieldRef.current}`);
              setMsg(`${bot.name} casts Subao Ve: a shield of power ${botShieldRef.current}.`);
              later(botMove, FX_MS + SPELL_GAP_MS);
              return;
            }
            botPending.current = chosen.def ?? null;
          }
        }
      }
      if (!botNoSpells && (botPending.current !== null || (!botList.current && spellDue(mem, g.board, "Black", tier)))) {
        const spell = botPending.current ?? pickSpell(g.board, "Black", bot, mem, Math.random, tier, diseaseRef.current);
        botPending.current = null;
        if (spell) {
          if (spell.kind === "summon") mem.summonsCast += 1;
          else mem.killsCast += 1;
          // Your Subao Ve may stop it.
          if (shieldRef.current > 0) {
            const hit = meetShield(shieldRef.current, spellPower(Math.random));
            shieldRef.current = hit.shield;
            setShield(hit.shield);
            if (!hit.fires) {
              setCasts((l) => [...l, { who: "Black", name: spell.name, landed: false }]);
              announce(spell.name, `${bot.name}: blocked by Subao Ve`);
              setMsg(`${bot.name}'s spell was blocked by Subao Ve!`);
              later(botMove, FX_MS + SPELL_GAP_MS);
              return;
            }
          }
          const cast = castSpell(g, "Black", spell, bot.name, Math.random, "your", diseaseRef.current);
          if (cast.fear) playerFearRef.current = Math.max(playerFearRef.current, cast.fear);
          if (cast.frozen) setFrozen(cast.frozen);
          setCasts((l) => [...l, { who: "Black", name: spell.name, landed: true }]);
          if (cast.diseased) {
            diseaseRef.current = cast.diseased;
            setDiseased(cast.diseased);
          }
          put(cast.game);
          logStep(cast.game, `${bot.name} cast ${spell.name}`, "spell");
          playFx(g.board, cast.game.board, cast.touched);
          announce(spell.name, `${bot.name}: landed`);
          if (isWindFxSpell(spell.name) && !reducedMotion()) setWindFx({ id: Date.now(), name: spell.name, black: true, moves: cast.moves });
          setMsg(cast.frozen ? `${bot.name}'s Pincer landed! Two of your pieces are clamped and cannot move for ${cast.frozen[0].turns} turns.` : cast.fear ? `${bot.name}'s spell landed! You are afraid: your pieces cannot move forward for ${cast.fear} ${cast.fear === 1 ? "turn" : "turns"}.` : `${bot.name}'s spell landed!`);
          if (cast.checkWin) {
            spellCheckEnd("Black");
            setBusy(false);
            return;
          }
          if (settle(cast.game)) {
            setBusy(false);
            return;
          }
          later(botMove, FX_MS + SPELL_GAP_MS);
          return;
        }
      }
      botMove();
    }, THINK_MS);
  }, [announce, bots, botMove, later, botNoSpells, playFx, put, settle, spellCheckEnd, tier]);

  /** The ally's move: a plain computer move for White, then the boss answers. */
  const allyTurn = useCallback(() => {
    if (!ally) return;
    setBusy(true);
    setMsg(`${ally.name} is thinking...`);
    later(() => {
      const g = gameRef.current;
      const m = chooseMove(g, Math.random, false);
      if (!m) {
        settle(g);
        setBusy(false);
        return;
      }
      const next = applyMove(g, m);
      const lost = lostPieces(g.board, next.board, "Black");
      if (lost.length > 0) setTakenByYou((l) => [...l, ...lost]);
      whiteNo.current += 1;
      put(next);
      logStep(next, `${ally.name} moved ${moveText(m)}`, "move");
      setLast((p) => ({ move: m, n: (p?.n ?? 0) + 1 }));
      if (settle(next)) {
        setBusy(false);
        return;
      }
      setMsg(inCheck(next.board, "Black") ? `${ally.name} gives check!` : `${ally.name} moved. Now ${bossName}.`);
      botTurn();
    }, THINK_MS);
  }, [ally, bossName, botTurn, later, put, settle]);
  allyTurnRef.current = allyTurn;

  const clickSquare = (sq: number) => {
    if (busy || result) return;
    const g = gameRef.current;
    if (g.turn !== "White") return;
    if (isAllyTurn()) return;
    const piece = g.board[sq];
    // Tap 1: choose a piece. Tapping it again lets it go.
    if (selected !== null && sq === selected) {
      setSelected(null);
      setDest(null);
      return;
    }
    if (piece && piece.c === "White") {
      setSelected(sq);
      setDest(null);
      const clamp = frozenRef.current.find((f) => f.sq === sq);
      if (clamp && playerMoves(g, sq).length === 0) setMsg(`That piece is clamped by the Pincer for ${clamp.turns} more ${clamp.turns === 1 ? "turn" : "turns"}.`);
      return;
    }
    if (selected === null) return;
    const options = playerMoves(g, selected).filter((m) => m.to === sq);
    if (options.length === 0) {
      setSelected(null);
      setDest(null);
      return;
    }
    // Tap 2: choose where it goes. Tapping another square changes the choice.
    if (dest !== sq) {
      setDest(sq);
      setMsg("Confirm with double-tap.");
      return;
    }
    // Tap 3: the same square again confirms the move. A pawn on the far rank asks what it becomes.
    if (options.length > 1 && options.some((o) => o.promo)) {
      setPromo(options);
      return;
    }
    commitMove(options[0]);
  };

  const commitMove = (m: Move) => {
    setPromo(null);
    const g = gameRef.current;

    if (playerFearRef.current > 0) playerFearRef.current -= 1;
    whiteNo.current += 1;
    const next = applyMove(g, m);
    if (frozenRef.current.length > 0) {
      setFrozen(
        frozenRef.current
          .map((f) => ({ ...f, turns: f.turns - 1 }))
          .filter((f) => f.turns > 0 && next.board[f.sq]?.c === "White" && f.sq !== m.from),
      );
    }
    const lost = lostPieces(g.board, next.board, "Black");
    if (lost.length > 0) setTakenByYou((l) => [...l, ...lost]);
    const step = diseaseStep(g, m, next, "White");
    put(step.game);
    logStep(step.game, `You moved ${moveText(m)}`, "move");
    setLast((p) => ({ move: m, n: (p?.n ?? 0) + 1 }));
    setSelected(null);
    setDest(null);
    if (step.over) return;
    if (!settle(step.game)) {
      if (step.game === next) {
        setMsg(
          inCheck(next.board, "Black")
            ? `Check! ${bossName} must answer.`
            : "...",
        );
      }
      botTurn();
    }
  };

  const castMine = (i: number) => {
    const sp = spells[i];
    if (!sp || busy || result || castThisTurn || used[i]) return;
    const g = gameRef.current;
    if (g.turn !== "White") return;
    setUsed((u) => u.map((x, j) => (j === i ? true : x)));
    setCastThisTurn(true);
    setSelected(null);
    setDest(null);
    if (sp.shield !== undefined) {
      // Subao Ve itself is not listed; the shield total shows it instead.
      shieldRef.current += sp.shield;
      setShield(shieldRef.current);
      announce("Subao Ve", `You: shield power ${shieldRef.current}`);
      setMsg(`Subao Ve shield: power ${shieldRef.current}.`);
      return;
    }
    if (!sp.def) return;
    // The boss's Subao Ve (Nightmarish) may stop a killing or hex spell of yours.
    if (botShieldRef.current > 0 && sp.def.kind !== "summon") {
      const hit = meetShield(botShieldRef.current, spellPower(Math.random));
      botShieldRef.current = hit.shield;
      if (!hit.fires) {
        setCasts((l) => [...l, { who: "White", name: sp.name, landed: false }]);
        announce(sp.def.name, `You: blocked by ${bossName}'s Subao Ve`);
        setMsg(`${bossName}'s Subao Ve blocked your spell!`);
        setBusy(true);
        later(() => setBusy(false), reducedMotion() ? 0 : FX_MS);
        return;
      }
    }
    const cast = castSpell(g, "White", sp.def, "You", Math.random, "his", diseaseRef.current);
    if (cast.fear) fearRef.current = Math.max(fearRef.current, cast.fear);
    setCasts((l) => [...l, { who: "White", name: sp.name, landed: true }]);
    if (cast.diseased) {
      diseaseRef.current = cast.diseased;
      setDiseased(cast.diseased);
    }
    put(cast.game);
    logStep(cast.game, `You cast ${sp.name}`, "spell");
    playFx(g.board, cast.game.board, cast.touched);
    announce(sp.def.name, "You: landed");
    if (isWindFxSpell(sp.def.name) && !reducedMotion()) setWindFx({ id: Date.now(), name: sp.def.name, black: false });
    setMsg(cast.fear ? `${bossName} is afraid! He cannot move forward for ${cast.fear} ${cast.fear === 1 ? "turn" : "turns"}.` : "Your spell landed!");
    if (cast.checkWin) {
      spellCheckEnd("White");
      return;
    }
    // Let the effect play before the next click is taken.
    setBusy(true);
    later(() => setBusy(false), reducedMotion() ? 0 : FX_MS);
  };

  // The picture at the end of a game only comes up when the player asks for it, so they can first look
  // through how the game went (the review panel under the board) and see how it ended.
  useEffect(() => {
    if (result === null) setEndShown(false);
  }, [result]);
  const hasEndScene = art !== null || fight?.scene !== undefined;

  const resign = () => {
    if (busy || result) return;
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    settleSpent();
    setResigned(true);
    setResult("lost");
    setMsg(`You resigned. ${bossName} wins this time.`);
  };

  /** The Orc horn: the fear on the player's pieces is gone. */
  const blowHorn = () => {
    playerFearRef.current = 0;
    setFearView((v) => ({ ...v, player: 0 }));
    setMsg("You blow the Orc horn. Your pieces stand tall again: the fear is gone. Your move.");
  };

  /** The go-go dancer: a random enemy piece (not a king) joins the player's side, and the player goes on with his move. */
  const useDancer = () => {
    if (busy || result || dancerUsed) return;
    const g = gameRef.current;
    if (g.turn !== "White") return;
    const picks: number[] = [];
    g.board.forEach((p, sq) => {
      if (!p || p.c !== "Black" || p.t === "King") return;
      const board = g.board.slice();
      board[sq] = { ...p, c: "White", dancer: true };
      // The result must be a fair position: his king not in check on his own move, and he has a move to play.
      if (inCheck(board, "Black") || inCheck(board, "White")) return;
      if (legalMoves({ ...g, board, ep: null }).length === 0) return;
      picks.push(sq);
    });
    if (picks.length === 0) {
      setMsg("The dancer looks around the board, but there is no piece she can turn right now.");
      return;
    }
    const sq = picks[Math.floor(Math.random() * picks.length)];
    const board = g.board.slice();
    const p = board[sq] as Pc;
    board[sq] = { ...p, c: "White", dancer: true };
    setDancerUsed(true);
    setSelected(null);
    setDest(null);
    put({ ...g, board, ep: null });
    logStep({ ...g, board, ep: null }, "You used the go-go dancer", "spell");
    setMsg(`The go-go dancer sways up to ${bossName}'s ${p.t.toLowerCase()}, and it turns to your side! Make your move.`);
  };

  const again = () => {
    setDancerUsed(false);
    setIntro(false);
    setResigned(false);
    setEndShown(false);
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    memsRef.current = bots.map(() => newMemory());
    botTurnNo.current = 0;
    whiteNo.current = 0;
    fearRef.current = 0;
    playerFearRef.current = 0;
    setFrozen([]);
    diseaseRef.current = [];
    setDiseased([]);
    setBanner(null);
    shieldRef.current = 0;
    botShieldRef.current = 0;
    botShieldDone.current = false;
    setShield(0);
    put(newGame());
    histRef.current = [{ game: newGame(), label: "The start", kind: "start" }];
    setReviewAt(null);
    setSelected(null);
    setDest(null);
    setResult(null);
    setBusy(false);
    setLast(null);
    setFx([]);
    setHidden([]);
    // Spells of the book that were cast are spent: they stay gone in the rematch.
    setUsed((u) => spells.map((_, i) => (fight?.onSpent !== undefined && i < (extra?.length ?? 0) ? u[i] : false)));
    endedRef.current = false;
    setCastThisTurn(false);
    setCasts([]);
    setTakenByYou([]);
    setTakenByBoss([]);
    setMsg(ally ? `${ally.name} moves first, then you.` : `${bossName} sits across the board. You are White. Your move.`);
    if (ally) later(() => allyTurnRef.current(), 600);
  };

  let sceneId: BossSceneId | null = null;
  let sceneButtons: BossSceneButton[] = [];
  const toLevel: BossSceneButton = {
    label: "Back to the level",
    onClick: leave,
    ocid: "quest.boss_scene.leave",
  };
  if (intro) {
    sceneId = "start";
    sceneButtons = [
      { label: "Play", onClick: () => setIntro(false), primary: true, ocid: "quest.boss_scene.play" },
      { label: "Not yet", onClick: leave, ocid: "quest.boss_scene.notyet" },
    ];
  } else if (resigned) {
    sceneId = "resign";
    sceneButtons = [
      { label: "Fight again", onClick: again, primary: true, ocid: "quest.boss_scene.again" },
      toLevel,
    ];
  } else if (endShown && result === "won") {
    sceneId = "win";
    sceneButtons = [
      {
        label: art === "unchained" ? "Chase after him" : "Continue",
        onClick: onWin,
        primary: true,
        ocid: "quest.boss_scene.win",
      },
    ];
  } else if (endShown && result === "lost") {
    sceneId = "mate";
    sceneButtons = [
      { label: "Fight again", onClick: again, primary: true, ocid: "quest.boss_scene.again" },
      toLevel,
    ];
  } else if (endShown && result === "draw") {
    sceneId = "draw";
    sceneButtons = [
      { label: "Play the rematch", onClick: again, primary: true, ocid: "quest.boss_scene.rematch" },
      toLevel,
    ];
  }

  // Spells already cast disappear from the list.
  const panelSpells: PanelSpell[] = spells.flatMap((sp, i) => {
    if (used[i]) return [];
    const noTarget =
      sp.def !== undefined && !hasEffect(game.board, "White", sp.def, diseased);
    return [
      {
        index: i,
        name: sp.hidden ?? sp.name,
        tierName: sp.hidden ? "Mystery" : TIER_NAMES[sp.tier],
        blurb: sp.hidden ? "You will not know what it is until you cast it" : sp.blurb,
        disabled: busy || result !== null || castThisTurn || noTarget,
        hint: noTarget ? "Nothing to aim at right now" : undefined,
      },
    ];
  });

  // The instruments: spells that never run out. The dancer works once, and is exhausted when her piece is gone.
  const hist = histRef.current;
  const shown = reviewAt !== null && hist[reviewAt] ? hist[reviewAt].game : game;
  const dancerSq = game.board.findIndex((p) => p?.dancer && p.c === "White");
  const myTurn = !busy && result === null && !intro && game.turn === "White" && !(ally && whiteNo.current % 2 === 0);
  /** Who is the Move-Maker now (only shown when there is an ally). */
  const moveMaker = result !== null || intro ? null : game.turn === "Black" ? bossName : whiteNo.current % 2 === 0 && ally ? ally.name : "You";
  const allyStarted = useRef(false);
  useEffect(() => {
    if (ally && !intro && !allyStarted.current) {
      allyStarted.current = true;
      later(() => allyTurnRef.current(), 600);
    }
  }, [ally, intro, later]);
  const instruments: PanelInstrument[] = [];
  if (fight?.hex) {
    const status = dancerSq >= 0 ? "working" : dancerUsed ? "exhausted" : "ready";
    instruments.push({
      id: "dancer",
      name: "Go-go dancer (Hex)",
      blurb:
        status === "working"
          ? "She is dancing beside the piece she turned. When it falls, she goes with it."
          : status === "exhausted"
            ? "Her piece has fallen, and she has gone. She cannot be used again this game."
            : "Turns one random enemy piece to your side, then you go on with your move. Once a game.",
      status,
      disabled: status !== "ready" || !myTurn,
      hint: status === "ready" && !myTurn ? "Wait for your turn" : undefined,
      onUse: useDancer,
    });
  }
  if (fight?.horn) {
    instruments.push({
      id: "horn",
      name: "Orc horn",
      blurb: fearView.player > 0 ? "Blow it to cure the fear on your pieces. It never runs out and costs no turn." : "Cures the fear an enemy spell puts on your pieces. Nothing frightens you now.",
      status: fearView.player > 0 ? "ready" : "idle",
      disabled: fearView.player <= 0 || !myTurn,
      onUse: blowHorn,
    });
  }

  const targets =
    selected !== null ? playerMoves(game, selected).map((m) => m.to) : [];
  const diseaseMarks = new Map(diseased.map((d) => [d.square, d.spreads]));
  const cell = boardPx / 8;
  const rows: number[] = [];
  for (let r = 7; r >= 0; r--) rows.push(r);
  const asProp = (v: Record<string, string>) => v as CSSProperties;

  return (
    <div
      className="fixed inset-0 z-40 overflow-y-auto bg-background px-3 py-4 text-foreground"
      data-ocid="quest.boss_fight"
    >
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3">
        <h2 className="text-lg font-display font-semibold">
          {bossName} <span className="text-muted-foreground">({tier.name})</span>
        </h2>
        <div
          className="rounded-lg bg-muted px-3 py-2 text-sm"
          role="status"
          data-ocid="quest.boss_fight.message"
        >
          {msg}
        </div>
        <FearBanner
          lines={[
            { who: "You", turns: fearView.player },
            { who: bossName, turns: fearView.boss },
          ]}
        />
        {ally && moveMaker && (
          <div
            className="flex items-center justify-center gap-2 rounded-lg border border-amber-300/60 bg-card px-4 py-2 shadow-sm"
            data-ocid="quest.boss_fight.move_maker"
          >
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${game.turn === "White" ? "team-white" : "team-black"}`} aria-hidden>
              {game.turn === "White" ? "W" : "B"}
            </span>
            <p className="window-heading text-sm font-semibold">{game.turn === "White" ? "White" : "Black"} to move</p>
            <span className="flex items-center gap-1 text-base font-bold">
              <span aria-hidden>♛</span> Move-Maker: {moveMaker}
            </span>
          </div>
        )}
        <div
          ref={boardBox}
          className="relative aspect-square w-full"
          data-ocid="quest.boss_fight.board"
        >
          {promo && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60" data-ocid="quest.boss_fight.promotion">
              <div className="flex flex-col items-center gap-2 rounded-lg border border-amber-300/70 bg-card p-3 shadow-lg">
                <p className="text-sm font-semibold">Your pawn is promoted. Choose a piece.</p>
                <div className="flex gap-2">
                  {promo.map((o) => (
                    <button
                      key={o.promo}
                      type="button"
                      onClick={() => commitMove(o)}
                      data-ocid={`quest.boss_fight.promote.${o.promo?.toLowerCase()}`}
                      className="flex size-16 flex-col items-center justify-center rounded-md border border-border bg-muted/60 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-amber-300"
                    >
                      <span className="size-10">
                        <MedievalPiece pieceType={PieceType[o.promo as PT]} color={Team.White} />
                      </span>
                      <span className="text-[10px]">{o.promo}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div
            className="grid h-full w-full grid-cols-8 overflow-hidden rounded-md border border-border"
            style={ally && moveMaker ? { border: "3px solid #f2c94c", boxShadow: "0 0 14px 4px rgba(242,201,76,.75)" } : undefined}
          >
            {rows.flatMap((r) =>
              [0, 1, 2, 3, 4, 5, 6, 7].map((f) => {
                const sq = r * 8 + f;
                const p = shown.board[sq];
                const dark = (r + f) % 2 === 0;
                const isSel = selected === sq;
                const isTarget = targets.includes(sq);
                const afraidTurns = p ? (p.c === "White" ? fearView.player : fearView.boss) : 0;
                const forbidden =
                  fearView.player > 0 &&
                  selected !== null &&
                  shown.board[selected]?.c === "White" &&
                  !isTarget &&
                  r > selected >> 3;
                let bg = dark ? "#b58863" : "#f0d9b5";
                if (isSel) bg = "#7fc97f";
                if (dest === sq) bg = "#5fcfb0";
                return (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => clickSquare(sq)}
                    aria-label={`${squareName(sq)}${p ? ` ${p.c} ${p.t}` : ""}`}
                    data-ocid={`quest.boss_fight.square.${squareName(sq)}`}
                    className="relative flex aspect-square items-center justify-center p-[6%] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ backgroundColor: bg }}
                  >
                    {p && (
                      <span
                        className={`block h-full w-full${hidden.includes(sq) ? " invisible" : ""}${fearClass(afraidTurns)}`}
                      >
                        <MedievalPiece
                          pieceType={PieceType[p.t]}
                          color={Team[p.c]}
                        />
                      </span>
                    )}
                    {p?.dancer && p.c === "White" && <DancerBadge />}
                    {forbidden && <span className="sq-fear-forbid" aria-hidden="true" />}
                    {p?.c === "White" && frozen.some((f) => f.sq === sq) && (
                      <PincerCrabs turns={frozen.find((f) => f.sq === sq)?.turns ?? 1} />
                    )}
                    {afraidTurns > 0 && <FearDrops turns={afraidTurns} />}
                    {p && p.t === "Pawn" && p.c === "Black" && fight?.pawnSkin === "officer" && (
                      <span className={`absolute inset-[6%]${hidden.includes(sq) ? " invisible" : ""}`}>
                        <OfficerCap />
                      </span>
                    )}
                    {p && diseaseMarks.has(sq) && (
                      <QuestDiseaseMark spreads={diseaseMarks.get(sq) === true} />
                    )}
                    {isTarget && (
                      <span
                        className="pointer-events-none absolute rounded-full"
                        style={{
                          width: p ? "86%" : "28%",
                          height: p ? "86%" : "28%",
                          backgroundColor: p ? "transparent" : "rgba(0,0,0,0.28)",
                          border: p ? "3px solid rgba(0,0,0,0.4)" : "none",
                        }}
                      />
                    )}
                  </button>
                );
              }),
            )}
          </div>
          <FearFlash flash={fearFlash} />
          {windFx && (
            <WindFx key={windFx.id} spellName={windFx.name} casterIsBlack={windFx.black} flipped={false} moves={windFx.moves} />
          )}
          {last && boardPx > 0 && reviewAt === null && (
            <MoveTrail
              key={`trail-${last.n}`}
              from={last.move.from}
              to={last.move.to}
              flipped={false}
              sizePx={boardPx}
            />
          )}
          {cell > 0 &&
            fx.map((e) => (
              <div
                key={`fx-${e.id}`}
                className="spell-fx-cell"
                style={asProp({
                  transform: `translate(${(e.square % 8) * cell}px, ${(7 - (e.square >> 3)) * cell}px)`,
                  width: `${cell}px`,
                  height: `${cell}px`,
                  "--fx-delay": `${e.delayMs}ms`,
                })}
                aria-hidden="true"
              >
                {e.kind === "fire" && (
                  <>
                    <i className="fx-ghost">
                      <span>
                        <MedievalPiece
                          pieceType={PieceType[e.piece.t]}
                          color={Team[e.piece.c]}
                        />
                      </span>
                    </i>
                    {e.particles?.flames.map((f, i) => (
                      <i
                        // biome-ignore lint/suspicious/noArrayIndexKey: fixed list made once per effect
                        key={`f${i}`}
                        className="fx-flame"
                        style={asProp({
                          left: `${f.left}%`,
                          height: `${f.height}%`,
                          "--d": `${f.delay}s`,
                        })}
                      />
                    ))}
                    {e.particles?.embers.map((m, i) => (
                      <i
                        // biome-ignore lint/suspicious/noArrayIndexKey: fixed list made once per effect
                        key={`e${i}`}
                        className="fx-ember"
                        style={asProp({
                          left: `${m.left}%`,
                          "--dx": `${m.dx}%`,
                          "--d": `${m.delay}s`,
                        })}
                      />
                    ))}
                  </>
                )}
                {e.kind === "light" && (
                  <>
                    <i className="fx-burst" />
                    <i className="fx-ring" />
                    <i className="fx-frontpiece fx-appear">
                      <span>
                        <MedievalPiece
                          pieceType={PieceType[e.piece.t]}
                          color={Team[e.piece.c]}
                        />
                      </span>
                    </i>
                  </>
                )}
              </div>
            ))}
          <QuestSpellBanner banner={banner} />
          {result !== null && hist.length > 1 && (
            <>
              {(["back", "fwd"] as const).map((dir) => {
                const at = reviewAt ?? hist.length - 1;
                const disabled = dir === "back" ? at <= 0 : at >= hist.length - 1;
                const step = hist[at];
                return (
                  <div
                    key={dir}
                    className={`absolute top-1/2 hidden w-28 -translate-y-1/2 flex-col items-center gap-2 landscape:flex ${dir === "back" ? "right-full mr-3" : "left-full ml-3"}`}
                    data-ocid={`quest.boss_fight.review_side_${dir}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setReviewDir(dir);
                        setReviewAt((a) => (dir === "back" ? Math.max(0, (a ?? hist.length - 1) - 1) : Math.min(hist.length - 1, (a ?? hist.length - 1) + 1)));
                      }}
                      disabled={disabled}
                      aria-label={dir === "back" ? "Back one step" : "Forward one step"}
                      data-ocid={`quest.boss_fight.review_${dir === "back" ? "back" : "forward"}_side`}
                      className="flex size-14 items-center justify-center rounded-full border border-border bg-card text-2xl disabled:opacity-40"
                    >
                      {dir === "back" ? "◀" : "▶"}
                    </button>
                    <span className="text-[10px] text-muted-foreground">{at} / {hist.length - 1}</span>
                    {reviewDir === dir && step && (
                      <p className="text-center text-xs leading-snug" data-ocid="quest.boss_fight.review_label_side">
                        <span className={`mr-1 rounded px-1 py-0.5 text-[9px] font-bold uppercase ${step.kind === "spell" ? "bg-amber-300 text-black" : "bg-muted text-foreground"}`}>
                          {step.kind === "spell" ? "Spell" : step.kind === "move" ? "Move" : "Start"}
                        </span>
                        {step.label}
                      </p>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
        {result !== null && hasEndScene && !endShown && (
          <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-3 py-2" data-ocid="quest.boss_fight.end_prompt">
            {fight?.resultArt?.(result)}
            <p className="text-sm">
              {result === "won" ? "You won." : result === "lost" ? "You lost." : "The game is a draw."} Look through the game below, or carry on.
            </p>
            <button
              type="button"
              onClick={() => setEndShown(true)}
              data-ocid="quest.boss_fight.end_continue"
              className="rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Continue
            </button>
          </div>
        )}
        {result !== null && hist.length > 1 && (
          <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-3 py-2 landscape:hidden" data-ocid="quest.boss_fight.review">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Look through the game</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => { setReviewDir("back"); setReviewAt((a) => Math.max(0, (a ?? hist.length - 1) - 1)); }} disabled={(reviewAt ?? hist.length - 1) <= 0} data-ocid="quest.boss_fight.review_back" className="rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-40">
                ◀ Back
              </button>
              <button type="button" onClick={() => { setReviewDir("fwd"); setReviewAt((a) => Math.min(hist.length - 1, (a ?? hist.length - 1) + 1)); }} disabled={(reviewAt ?? hist.length - 1) >= hist.length - 1} data-ocid="quest.boss_fight.review_forward" className="rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-40">
                Forward ▶
              </button>
              <span className="ml-auto text-xs text-muted-foreground">
                {(reviewAt ?? hist.length - 1)} / {hist.length - 1}
              </span>
            </div>
            <p className="text-sm" data-ocid="quest.boss_fight.review_label">
              <span className={`mr-2 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${hist[reviewAt ?? hist.length - 1].kind === "spell" ? "bg-amber-300 text-black" : "bg-muted text-foreground"}`}>
                {hist[reviewAt ?? hist.length - 1].kind === "spell" ? "Spell" : hist[reviewAt ?? hist.length - 1].kind === "move" ? "Move" : "Start"}
              </span>
              {hist[reviewAt ?? hist.length - 1].label}
            </p>
          </div>
        )}
        <QuestBossPanel
          bossName={bossName}
          bossSprite={fight?.sprite ?? `bot-${art ?? "peon"}`}
          casts={casts}
          shield={shield}
          spells={panelSpells}
          instruments={instruments}
          onCast={castMine}
          turn={game.turn}
          thinking={busy}
          finished={result !== null}
          takenByYou={takenByYou}
          takenByBoss={takenByBoss}
          allyName={ally?.name}
          allySprite={ally ? "quest-zack" : undefined}
          moveMaker={ally ? moveMaker : undefined}
        />
        {result === null && (
          <div className="flex gap-2">
            {(art !== null || fight !== undefined) && (
              <button
                type="button"
                onClick={resign}
                disabled={busy}
                data-ocid="quest.boss_fight.resign"
                className="flex-1 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60 disabled:opacity-50"
              >
                Resign
              </button>
            )}
            <button
              type="button"
              onClick={leave}
              data-ocid="quest.boss_fight.leave"
              className="flex-1 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60"
            >
              Leave the fight
            </button>
          </div>
        )}
        {result === "won" && !fight?.single && (
          <button
            type="button"
            onClick={onWin}
            data-ocid="quest.boss_fight.win"
            className="rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
          >
            Continue
          </button>
        )}
        {(result === "lost" || result === "draw") && !fight?.single && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={again}
              data-ocid="quest.boss_fight.again"
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Fight again
            </button>
            <button
              type="button"
              onClick={leave}
              data-ocid="quest.boss_fight.leave"
              className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
            >
              Back to the level
            </button>
          </div>
        )}
      </div>
      {fight?.scene && sceneId !== null && fight.scene(sceneId, sceneButtons)}
      {art !== null && sceneId !== null && (
        <QuestBossScene boss={art} scene={sceneId} buttons={sceneButtons} />
      )}
    </div>
  );
}
