// Written, not executed.
import { describe, expect, it } from "vitest";
import type { LevelId } from "../lib/quest/level-data";
import { PUZZLES, PUZZLE_MATE_IN } from "../lib/quest/puzzle-data";
import { blackReply, canMate, inCheck, legalMoves, mateLength, parsePos, play, winningMoves } from "../lib/quest/puzzle-chess";
import { RIDDLES } from "../lib/quest/riddles";
import { planTalk, recordStep, resetTalkMemory } from "../lib/quest/talk-plan";

const LEVELS: LevelId[] = [1, 2, 3, 4, 5, 6];

describe("talk puzzles", () => {
  it("every puzzle is a real forced mate of the level's length, with a queen-promotion-safe solution", () => {
    for (const lv of LEVELS) {
      expect(PUZZLES[lv].length).toBe(12);
      for (const fen of PUZZLES[lv]) {
        const p = parsePos(fen);
        const n = PUZZLE_MATE_IN[lv];
        expect(inCheck(p, -1)).toBe(false);
        expect(mateLength(p, 3)).toBe(n);
        expect(winningMoves(p, n).some((m) => m.promo === 0 || m.promo === 5)).toBe(true);
      }
    }
  });
  it("the opponent's reply never escapes the mate", () => {
    const p = parsePos(PUZZLES[5][0]);
    const m = winningMoves(p, 3)[0];
    const q = play(p, m);
    const r = blackReply(q, 2);
    expect(r).not.toBeNull();
    expect(canMate(play(q, r as NonNullable<typeof r>), 2)).toBe(true);
    expect(legalMoves(q).length).toBeGreaterThan(0);
  });
  it("has 12 riddles per level, each with four different choices", () => {
    for (const lv of LEVELS) {
      expect(RIDDLES[lv].length).toBe(12);
      for (const r of RIDDLES[lv]) expect(new Set(r.slice(1)).size).toBe(4);
    }
  });
});

describe("talk plan", () => {
  it("starts with the character's own riddle and puzzle", () => {
    resetTalkMemory();
    const plan = planTalk(1, 3, () => 0.5);
    expect(plan.riddle.id).toBe("2");
    expect(plan.puzzle.id).toBe("2");
  });
  it("never repeats what this character has heard answered right", () => {
    resetTalkMemory();
    const first = planTalk(2, 1);
    recordStep(2, 1, "esl", first.esl.id, true);
    recordStep(2, 1, "riddle", first.riddle.id, true);
    recordStep(2, 1, "puzzle", first.puzzle.id, false);
    for (let i = 0; i < 20; i++) {
      const again = planTalk(2, 1);
      expect(again.esl.id).not.toBe(first.esl.id);
      expect(again.riddle.id).not.toBe(first.riddle.id);
    }
  });
  it("a neighbour can be given what the first character was asked", () => {
    resetTalkMemory();
    const a = planTalk(3, 1);
    recordStep(3, 1, "esl", a.esl.id, true);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(planTalk(3, 2).esl.id);
    expect(seen.size).toBeGreaterThan(5);
  });
});
