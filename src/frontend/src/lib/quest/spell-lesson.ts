/**
 * The spell lesson: a tiny 3x3 chessboard where a teacher shows a new player
 * how to cast spells and how Subao Ve (the shield) wears down. Pure logic, no
 * DOM and no React. The shield rule is the same as the real game: a spell
 * fires when its power is greater than the shield, or at least double it;
 * otherwise it only wears the shield down by its power.
 */
import { SPRITES, SPRITE_SETS } from "../sprites";

export type LessonSpell = "tia-lua" | "thayma" | "hipsy-titam" | "subao-ve";

export interface LessonSpellInfo {
  id: LessonSpell;
  name: string;
  /** One short line shown on the button. */
  blurb: string;
}

export const LESSON_SPELLS: LessonSpellInfo[] = [
  { id: "tia-lua", name: "Tia Lua", blurb: "Burns 1 enemy pawn" },
  { id: "thayma", name: "Thayma", blurb: "Summons 1 pawn of yours" },
  { id: "hipsy-titam", name: "Hipsy Titam", blurb: "Summons 1 knight of yours" },
  { id: "subao-ve", name: "Subao Ve", blurb: "A shield against enemy spells" },
];

/** "" empty, bp black pawn, wp white pawn, wn white knight. */
export type Cell = "" | "bp" | "wp" | "wn";

export interface LessonState {
  step: number;
  /** 9 cells, row by row; index 4 is the centre. */
  board: Cell[];
  /** Power left in the player's Subao Ve. */
  shield: number;
}

export interface LessonStep {
  /** What the teacher says. */
  text: string;
  /** The spell to cast, or "next" (the enemy's turn) or "end". */
  expect: LessonSpell | "next" | "end";
}

export const LESSON_STEPS: LessonStep[] = [
  {
    text: "A black pawn stands in the middle. It is your enemy. Choose Tia Lua to burn it away.",
    expect: "tia-lua",
  },
  {
    text: "Well done! Tia Lua burns one enemy pawn. Now choose Thayma. It brings a pawn of your own onto the board.",
    expect: "thayma",
  },
  {
    text: "Your pawn stands in the middle. Now choose Hipsy Titam. It calls a knight to fight beside your pawn.",
    expect: "hipsy-titam",
  },
  {
    text: "Be careful! An enemy wizard wants to destroy your knight with a spell. Cast Subao Ve first. It is a shield that stops enemy spells.",
    expect: "subao-ve",
  },
  {
    text: "Your shield has power 1. Now watch: the enemy casts Chila Cao to destroy your knight. Press Next.",
    expect: "next",
  },
  {
    text: "Blocked! Your knight is safe. But look at the shield: it lost power when it stopped the spell. It is empty now. Press Next to see the enemy try again.",
    expect: "next",
  },
  {
    text: "The knight is gone. Remember: Subao Ve gets weaker each time it stops a spell. Cast it again and again to make it stronger and keep your pieces safe for longer. Now you are ready for a real battle!",
    expect: "end",
  },
];

/** The power of every enemy spell in this lesson. */
export const ENEMY_POWER = 1;
/** The power of the player's Subao Ve in this lesson. */
export const SHIELD_POWER = 1;

export function newLesson(): LessonState {
  const board: Cell[] = new Array<Cell>(9).fill("");
  board[4] = "bp";
  return { step: 0, board, shield: 0 };
}

/** Free squares in the order a summon looks for them: centre first. */
const SUMMON_ORDER = [4, 1, 3, 5, 7, 0, 2, 6, 8];

function summon(board: Cell[], piece: Cell): Cell[] {
  const at = SUMMON_ORDER.find((i) => board[i] === "");
  const next = board.slice();
  if (at !== undefined) next[at] = piece;
  return next;
}

/** Does an attack of this power get through a shield, and what is left? */
export function resolveAttack(
  shield: number,
  power: number,
): { fires: boolean; shield: number } {
  const fires = power > shield || power >= 2 * shield;
  if (fires) return { fires: true, shield: 0 };
  return { fires: false, shield: Math.max(0, shield - power) };
}

export interface CastResult {
  state: LessonState;
  /** True when this was the spell the teacher asked for. */
  ok: boolean;
  /** A short hint when the player chose a different spell. */
  hint: string;
}

/** The player casts a spell. Only the spell the lesson expects does anything. */
export function castSpell(st: LessonState, spell: LessonSpell): CastResult {
  const want = LESSON_STEPS[st.step]?.expect;
  if (want !== spell) {
    const name = LESSON_SPELLS.find((s) => s.id === want)?.name;
    return {
      state: st,
      ok: false,
      hint: name
        ? `A good spell, but not now. Try ${name}.`
        : "Press the button below to go on.",
    };
  }
  let board = st.board;
  let shield = st.shield;
  if (spell === "tia-lua") board = board.map((c) => (c === "bp" ? "" : c));
  if (spell === "thayma") board = summon(board, "wp");
  if (spell === "hipsy-titam") board = summon(board, "wn");
  if (spell === "subao-ve") shield += SHIELD_POWER;
  return { state: { step: st.step + 1, board, shield }, ok: true, hint: "" };
}

/** The enemy's turn: Chila Cao against the knight. */
export function enemyTurn(st: LessonState): LessonState {
  if (LESSON_STEPS[st.step]?.expect !== "next") return st;
  const hit = resolveAttack(st.shield, ENEMY_POWER);
  const board = hit.fires
    ? st.board.map((c) => (c === "wn" ? "" : c))
    : st.board;
  return { step: st.step + 1, board, shield: hit.shield };
}

export function lessonOver(st: LessonState): boolean {
  return LESSON_STEPS[st.step]?.expect === "end";
}

/** Every character a player can choose in the Battle arena can be the teacher. */
export function teacherChoices(): string[] {
  return SPRITE_SETS.flatMap((g) => g.ids).filter((id) => SPRITES[id]);
}

export function pickTeacher(rnd: () => number = Math.random): string {
  const all = teacherChoices();
  return all[Math.floor(rnd() * all.length) % all.length];
}

/** "Village Pig", "Village Priest", ... */
export function teacherTitle(id: string): string {
  return `Village ${SPRITES[id]?.name ?? "Teacher"}`;
}

export const TEACHER_OFFER = "You want to play spell-chess?";

/** The hint the teacher gives after the practice (the cyclops of the mountain). */
export const TEACHER_SECRET =
  "If you make it to the mountains, talk to the cyclops. He'll ask if you know the secret. Tell him that you do. If you know what eye mean.";
export const CAST_QUESTION = "Do you know how to cast a spell?";
