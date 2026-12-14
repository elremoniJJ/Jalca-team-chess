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
import { type CastEntry, type PanelSpell, QuestBossPanel } from "./QuestBossPanel";
import { QuestBossScene, type BossSceneButton } from "./QuestBossScene";
import { OfficerCap, QuestDiseaseMark } from "./QuestDiseaseMark";
import { WindFx, isWindFxSpell } from "./WindFx";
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
  const diseaseRef = useRef<Diseased[]>([]);
  const [diseased, setDiseased] = useState<Diseased[]>([]);
  const bannerId = useRef(0);
  const [banner, setBanner] = useState<QuestBanner | null>(null);
  /** The wind effect over the board while a Hex wind spell plays out. */
  const [windFx, setWindFx] = useState<{ id: number; name: string; black: boolean } | null>(null);
  useEffect(() => {
    if (!windFx) return;
    const t = window.setTimeout(() => setWindFx(null), 3200);
    return () => window.clearTimeout(t);
  }, [windFx]);
  const announce = useCallback((name: string, sub: string) => {
    setBanner({ id: ++bannerId.current, name, sub });
  }, []);
  const shieldRef = useRef(0);
  const timers = useRef<number[]>([]);
  const alive = useRef(true);
  const boardBox = useRef<HTMLDivElement | null>(null);
  const fxId = useRef(0);
  const [selected, setSelected] = useState<number | null>(null);
  /** The square the player has chosen to move to; a second tap confirms. */
  const [dest, setDest] = useState<number | null>(null);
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
  const [casts, setCasts] = useState<CastEntry[]>([]);
  const [takenByYou, setTakenByYou] = useState<Pc[]>([]);
  const [takenByBoss, setTakenByBoss] = useState<Pc[]>([]);
  const [fx, setFx] = useState<FxEntry[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [boardPx, setBoardPx] = useState(0);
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
    const m = chooseMove(g, Math.random);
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
    setLast((p) => ({ move: m, n: (p?.n ?? 0) + 1 }));
    if (!step.over && !settle(step.game)) {
      if (diseaseRef.current.length === 0 || step.game === next) {
        setMsg(inCheck(step.game.board, "White") ? "You are in check!" : "Your move.");
      }
    }
    setCastThisTurn(false);
    setBusy(false);
  }, [bots.length, diseaseStep, put, settle]);

  const botTurn = useCallback(() => {
    setBusy(true);
    const bi = botTurnNo.current % bots.length;
    const bot = bots[bi];
    setMsg(`${bot.name} is thinking...`);
    later(() => {
      const g = gameRef.current;
      const mem = memsRef.current[bi];
      if (!botNoSpells && spellDue(mem, g.board, "Black", tier)) {
        const spell = pickSpell(g.board, "Black", bot, mem, Math.random, tier, diseaseRef.current);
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
              later(botMove, FX_MS);
              return;
            }
          }
          const cast = castSpell(g, "Black", spell, bot.name, Math.random, "your", diseaseRef.current);
          setCasts((l) => [...l, { who: "Black", name: spell.name, landed: true }]);
          if (cast.diseased) {
            diseaseRef.current = cast.diseased;
            setDiseased(cast.diseased);
          }
          put(cast.game);
          playFx(g.board, cast.game.board, cast.touched);
          announce(spell.name, `${bot.name}: landed`);
          if (isWindFxSpell(spell.name) && !reducedMotion()) setWindFx({ id: Date.now(), name: spell.name, black: true });
          setMsg(`${bot.name}'s spell landed!`);
          if (cast.checkWin) {
            spellCheckEnd("Black");
            setBusy(false);
            return;
          }
          if (settle(cast.game)) {
            setBusy(false);
            return;
          }
          later(botMove, FX_MS);
          return;
        }
      }
      botMove();
    }, THINK_MS);
  }, [announce, bots, botMove, later, botNoSpells, playFx, put, settle, spellCheckEnd, tier]);

  const clickSquare = (sq: number) => {
    if (busy || result) return;
    const g = gameRef.current;
    if (g.turn !== "White") return;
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
      return;
    }
    if (selected === null) return;
    const options = legalFrom(g, selected).filter((m) => m.to === sq);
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
    // Tap 3: the same square again confirms the move.
    // A pawn that reaches the far rank becomes a queen.
    const m = options.find((o) => o.promo === "Queen") ?? options[0];
    const next = applyMove(g, m);
    const lost = lostPieces(g.board, next.board, "Black");
    if (lost.length > 0) setTakenByYou((l) => [...l, ...lost]);
    const step = diseaseStep(g, m, next, "White");
    put(step.game);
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
    const cast = castSpell(g, "White", sp.def, "You", Math.random, "his", diseaseRef.current);
    setCasts((l) => [...l, { who: "White", name: sp.name, landed: true }]);
    if (cast.diseased) {
      diseaseRef.current = cast.diseased;
      setDiseased(cast.diseased);
    }
    put(cast.game);
    playFx(g.board, cast.game.board, cast.touched);
    announce(sp.def.name, "You: landed");
    if (isWindFxSpell(sp.def.name) && !reducedMotion()) setWindFx({ id: Date.now(), name: sp.def.name, black: false });
    setMsg("Your spell landed!");
    if (cast.checkWin) {
      spellCheckEnd("White");
      return;
    }
    // Let the effect play before the next click is taken.
    setBusy(true);
    later(() => setBusy(false), reducedMotion() ? 0 : FX_MS);
  };

  // Let the final position sink in before the picture comes up.
  useEffect(() => {
    if (result === null || (art === null && fight?.scene === undefined)) {
      setEndShown(false);
      return;
    }
    const id = window.setTimeout(() => setEndShown(true), 1600);
    return () => window.clearTimeout(id);
  }, [result, art, fight?.scene]);

  const resign = () => {
    if (busy || result) return;
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    setResigned(true);
    setResult("lost");
    setMsg(`You resigned. ${bossName} wins this time.`);
  };

  const again = () => {
    setIntro(false);
    setResigned(false);
    setEndShown(false);
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    memsRef.current = bots.map(() => newMemory());
    botTurnNo.current = 0;
    diseaseRef.current = [];
    setDiseased([]);
    setBanner(null);
    shieldRef.current = 0;
    setShield(0);
    put(newGame());
    setSelected(null);
    setDest(null);
    setResult(null);
    setBusy(false);
    setLast(null);
    setFx([]);
    setHidden([]);
    setUsed(spells.map(() => false));
    setCastThisTurn(false);
    setCasts([]);
    setTakenByYou([]);
    setTakenByBoss([]);
    setMsg(`${bossName} sits across the board. You are White. Your move.`);
  };

  let sceneId: BossSceneId | null = null;
  let sceneButtons: BossSceneButton[] = [];
  const toLevel: BossSceneButton = {
    label: "Back to the level",
    onClick: onLeave,
    ocid: "quest.boss_scene.leave",
  };
  if (intro) {
    sceneId = "start";
    sceneButtons = [
      { label: "Play", onClick: () => setIntro(false), primary: true, ocid: "quest.boss_scene.play" },
      { label: "Not yet", onClick: onLeave, ocid: "quest.boss_scene.notyet" },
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

  const targets =
    selected !== null ? legalFrom(game, selected).map((m) => m.to) : [];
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
        <div
          ref={boardBox}
          className="relative aspect-square w-full"
          data-ocid="quest.boss_fight.board"
        >
          <div className="grid h-full w-full grid-cols-8 overflow-hidden rounded-md border border-border">
            {rows.flatMap((r) =>
              [0, 1, 2, 3, 4, 5, 6, 7].map((f) => {
                const sq = r * 8 + f;
                const p = game.board[sq];
                const dark = (r + f) % 2 === 0;
                const isSel = selected === sq;
                const isTarget = targets.includes(sq);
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
                        className={`block h-full w-full${hidden.includes(sq) ? " invisible" : ""}`}
                      >
                        <MedievalPiece
                          pieceType={PieceType[p.t]}
                          color={Team[p.c]}
                        />
                      </span>
                    )}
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
          {windFx && (
            <WindFx key={windFx.id} spellName={windFx.name} casterIsBlack={windFx.black} flipped={false} />
          )}
          {last && boardPx > 0 && (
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
        </div>
        <QuestBossPanel
          bossName={bossName}
          bossSprite={fight?.sprite ?? `bot-${art ?? "peon"}`}
          casts={casts}
          shield={shield}
          spells={panelSpells}
          onCast={castMine}
          turn={game.turn}
          thinking={busy}
          finished={result !== null}
          takenByYou={takenByYou}
          takenByBoss={takenByBoss}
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
              onClick={onLeave}
              data-ocid="quest.boss_fight.leave"
              className="flex-1 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60"
            >
              Leave the fight
            </button>
          </div>
        )}
        {result === "won" && (
          <button
            type="button"
            onClick={onWin}
            data-ocid="quest.boss_fight.win"
            className="rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
          >
            Continue
          </button>
        )}
        {(result === "lost" || result === "draw") && (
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
              onClick={onLeave}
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
