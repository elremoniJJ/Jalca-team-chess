/**
 * Quest mode questions and scoring: picks four questions for a sprite
 * (2 regular, 1 statement about the boss, 1 "answer helpfully") and turns
 * the answers into a spell tier.
 */
import questionData from "./questions.json";
import type { LevelId } from "./level-data";

export interface QuestionOption {
  text: string;
  kind?: string;
}

export interface Question {
  id: string;
  type: "mcq" | "help";
  stem: string;
  options: QuestionOption[];
  /** 0-based index of the correct option. */
  answer: number;
}

export interface SpriteLines {
  name: string;
  profession: string;
  intro: string;
  ask: string;
  pass_line: string;
  fail_line: string;
}

interface LevelQuestions {
  id: number;
  sprites: SpriteLines[];
  pools: {
    regular: Question[];
    area: Question[];
    boss: Question[];
    help: Question[];
  };
}

const LEVEL_QUESTIONS = (questionData as { levels: LevelQuestions[] }).levels;

export const TIER_NAMES = ["Basic", "Skilled", "Advanced", "Mastery", "OP"];

export function levelQuestions(lv: LevelId): LevelQuestions {
  const found = LEVEL_QUESTIONS.find((l) => l.id === lv);
  if (!found) throw new Error(`No questions for level ${lv}`);
  return found;
}

/** Highest tier a level can give: 1 Skilled, 2 Advanced, 3 Mastery, 4 OP. */
export function tierCap(lv: LevelId): number {
  if (lv === 1) return 1;
  if (lv <= 3) return 2;
  if (lv <= 5) return 3;
  return 4;
}

/**
 * Spell tier earned, or -1 for no spell. The helpful answer must be correct;
 * the other three answers (2 regular + the boss statement) set the tier.
 * Level 6 skips Mastery: all three right gives OP.
 */
export function tierFor(
  lv: LevelId,
  othersRight: number,
  helpRight: boolean,
): number {
  if (!helpRight) return -1;
  if (lv === 6 && othersRight >= 3) return 4;
  return Math.min(othersRight, tierCap(lv));
}

export interface QuestionSet {
  /** Two regular questions then one boss or area statement. */
  others: Question[];
  help: Question;
}

function take(
  pool: Question[],
  n: number,
  rnd: () => number,
  seen: Set<string>,
): Question[] {
  let fresh = pool.filter((q) => !seen.has(q.id));
  if (fresh.length < n) {
    for (const q of pool) seen.delete(q.id);
    fresh = [...pool];
  }
  const out: Question[] = [];
  while (out.length < n && fresh.length) {
    const i = Math.floor(rnd() * fresh.length);
    const [q] = fresh.splice(i, 1);
    out.push(q);
    seen.add(q.id);
  }
  return out;
}

/** Fresh questions for one conversation; `seen` avoids repeats on retries. */
export function pickQuestions(
  lv: LevelId,
  seen: Set<string>,
  rnd: () => number = Math.random,
): QuestionSet {
  const { pools } = levelQuestions(lv);
  const regular = take(pools.regular, 2, rnd, seen);
  const statementPool = rnd() < 0.5 ? pools.area : pools.boss;
  const statement = take(statementPool, 1, rnd, seen);
  const help = take(pools.help, 1, rnd, seen);
  return { others: [...regular, ...statement], help: help[0] };
}
