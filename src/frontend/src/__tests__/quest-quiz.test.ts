import { describe, expect, it } from "vitest";
import type { LevelId } from "../lib/quest/level-data";
import { levelQuestions, pickQuestions, tierFor } from "../lib/quest/quiz";

// Written, not executed: the build shell could not run the test suites.
const LEVELS: LevelId[] = [1, 2, 3, 4, 5, 6];

describe("quest quiz", () => {
  it("gives nothing unless the helpful answer is right", () => {
    for (const lv of LEVELS) expect(tierFor(lv, 3, false)).toBe(-1);
  });

  it("follows the spell tier table", () => {
    expect([0, 1, 2, 3].map((k) => tierFor(1, k, true))).toEqual([0, 1, 1, 1]);
    expect([0, 1, 2, 3].map((k) => tierFor(2, k, true))).toEqual([0, 1, 2, 2]);
    expect([0, 1, 2, 3].map((k) => tierFor(3, k, true))).toEqual([0, 1, 2, 2]);
    expect([0, 1, 2, 3].map((k) => tierFor(4, k, true))).toEqual([0, 1, 2, 3]);
    expect([0, 1, 2, 3].map((k) => tierFor(5, k, true))).toEqual([0, 1, 2, 3]);
    expect([0, 1, 2, 3].map((k) => tierFor(6, k, true))).toEqual([0, 1, 2, 4]);
  });

  it("holds well-formed questions for every level", () => {
    for (const lv of LEVELS) {
      const { pools, sprites } = levelQuestions(lv);
      expect(sprites.length).toBe(6);
      for (const pool of [pools.regular, pools.area, pools.boss, pools.help]) {
        for (const q of pool) {
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(q.options.length);
        }
      }
      for (const q of pools.help) {
        expect(q.options[q.answer].kind).toBe("helpful");
      }
    }
  });

  it("picks two regular, one statement and one helpful question", () => {
    const seen = new Set<string>();
    const set = pickQuestions(1, seen);
    expect(set.others.length).toBe(3);
    expect(set.help.type).toBe("help");
    expect(new Set([...set.others.map((q) => q.id), set.help.id]).size).toBe(4);
  });

  it("does not repeat questions on a retry", () => {
    const seen = new Set<string>();
    const a = pickQuestions(1, seen);
    const b = pickQuestions(1, seen);
    const ids = [...a.others, a.help, ...b.others, b.help].map((q) => q.id);
    expect(new Set(ids).size).toBe(8);
  });
});
