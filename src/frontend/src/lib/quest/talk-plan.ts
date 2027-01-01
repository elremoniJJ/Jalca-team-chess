/**
 * What a character asks in one talk: an easy ESL question, then a riddle, then a chess puzzle.
 * The player must pass all three in one go. After a miss the talk starts again, and whatever this
 * character has already heard answered correctly is replaced, so nothing right is ever asked twice.
 * The six characters of a level share the questions, riddles and puzzles and rotate through them.
 */
import { type LevelId } from "./level-data";
import { PUZZLES, PUZZLE_MATE_IN } from "./puzzle-data";
import { RIDDLES, type Riddle } from "./riddles";
import { type Question, levelQuestions, tierCap } from "./quiz";

export type Step = "esl" | "riddle" | "puzzle";

interface Memory {
  right: Record<Step, Set<string>>;
  missed: Record<Step, Set<string>>;
}

const memory = new Map<string, Memory>();
/** The last few things asked on a level, per kind, so the next character gets something else. */
const recent = new Map<string, string[]>();

const mem = (level: LevelId, sprite: number): Memory => {
  const k = `${level}-${sprite}`;
  let m = memory.get(k);
  if (!m) {
    m = {
      right: { esl: new Set(), riddle: new Set(), puzzle: new Set() },
      missed: { esl: new Set(), riddle: new Set(), puzzle: new Set() },
    };
    memory.set(k, m);
  }
  return m;
};

export function resetTalkMemory() {
  memory.clear();
  recent.clear();
}

/** Choose from `keys`: not already right with this character, then not missed, then not recent; random among the rest. */
export function pickKey(
  keys: string[],
  own: { right: Set<string>; missed: Set<string> },
  recentKeys: string[],
  first: string | null,
  rnd: () => number,
): string {
  const tiers = [
    keys.filter((k) => !own.right.has(k) && !own.missed.has(k) && !recentKeys.includes(k)),
    keys.filter((k) => !own.right.has(k) && !own.missed.has(k)),
    keys.filter((k) => !own.right.has(k)),
    keys,
  ];
  // A character's first riddle or puzzle is their own, when it is still fresh.
  if (first && tiers[0].includes(first)) return first;
  const pool = tiers.find((t) => t.length > 0) ?? keys;
  return pool[Math.floor(rnd() * pool.length)];
}

export interface RiddleAsk {
  id: string;
  text: string;
  /** Four choices, shuffled. */
  options: string[];
  answer: number;
}

export interface TalkPlan {
  esl: Question;
  riddle: RiddleAsk;
  puzzle: { id: string; fen: string; mateIn: number };
}

function shuffled<T>(a: T[], rnd: () => number): T[] {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function riddleAsk(level: LevelId, i: number, rnd: () => number): RiddleAsk {
  const r: Riddle = RIDDLES[level][i];
  const options = shuffled([r[1], r[2], r[3], r[4]], rnd);
  return { id: String(i), text: r[0], options, answer: options.indexOf(r[1]) };
}

export function planTalk(level: LevelId, sprite: number, rnd: () => number = Math.random): TalkPlan {
  const m = mem(level, sprite);
  const take = (step: Step, keys: string[], first: string | null) => {
    const rk = `${level}-${step}`;
    const list = recent.get(rk) ?? [];
    const key = pickKey(keys, { right: m.right[step], missed: m.missed[step] }, list, first, rnd);
    recent.set(rk, [...list, key].slice(-Math.min(4, Math.max(0, keys.length - 2))));
    return key;
  };
  const questions = levelQuestions(level).pools.regular;
  const eslId = take("esl", questions.map((q) => q.id), null);
  const esl = questions.find((q) => q.id === eslId) as Question;
  const riddleKeys = RIDDLES[level].map((_, i) => String(i));
  const riddleKey = take("riddle", riddleKeys, String(sprite - 1));
  const puzzleKeys = PUZZLES[level].map((_, i) => String(i));
  const puzzleKey = take("puzzle", puzzleKeys, String(sprite - 1));
  return {
    esl,
    riddle: riddleAsk(level, Number(riddleKey), rnd),
    puzzle: { id: puzzleKey, fen: PUZZLES[level][Number(puzzleKey)], mateIn: PUZZLE_MATE_IN[level] },
  };
}

/** Note how a step went, so a right answer is never asked of this character again. */
export function recordStep(level: LevelId, sprite: number, step: Step, id: string, ok: boolean) {
  const m = mem(level, sprite);
  (ok ? m.right : m.missed)[step].add(id);
  if (ok) m.missed[step].delete(id);
}

/** All three passed: the level's top spell. */
export const spellFor = (level: LevelId): number => tierCap(level);
