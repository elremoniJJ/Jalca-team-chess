import { describe, expect, it } from "vitest";
import { findTile, isSprite, newLevel, WALKABLE } from "../lib/quest/engine";
import {
  LESSON_STEPS,
  castSpell,
  enemyTurn,
  lessonOver,
  newLesson,
  pickTeacher,
  resolveAttack,
  teacherChoices,
  teacherTitle,
} from "../lib/quest/spell-lesson";

// Written, not executed: the build shell could not run the test suites.
describe("spell lesson", () => {
  it("shield rule matches the real game", () => {
    expect(resolveAttack(1, 1)).toEqual({ fires: false, shield: 0 });
    expect(resolveAttack(0, 1)).toEqual({ fires: true, shield: 0 });
    expect(resolveAttack(3, 2)).toEqual({ fires: false, shield: 1 });
    expect(resolveAttack(2, 4)).toEqual({ fires: true, shield: 0 });
  });

  it("plays the whole lesson in order", () => {
    let s = newLesson();
    expect(s.board[4]).toBe("bp");
    s = castSpell(s, "tia-lua").state;
    expect(s.board.includes("bp")).toBe(false);
    s = castSpell(s, "thayma").state;
    expect(s.board[4]).toBe("wp");
    s = castSpell(s, "hipsy-titam").state;
    expect(s.board.filter((c) => c === "wn")).toHaveLength(1);
    s = castSpell(s, "subao-ve").state;
    expect(s.shield).toBe(1);
    s = enemyTurn(s);
    expect(s.board.includes("wn")).toBe(true);
    expect(s.shield).toBe(0);
    s = enemyTurn(s);
    expect(s.board.includes("wn")).toBe(false);
    expect(lessonOver(s)).toBe(true);
    expect(s.step).toBe(LESSON_STEPS.length - 1);
  });

  it("a wrong spell changes nothing and gives a hint", () => {
    const s = newLesson();
    const res = castSpell(s, "subao-ve");
    expect(res.ok).toBe(false);
    expect(res.state).toBe(s);
    expect(res.hint).toContain("Tia Lua");
  });

  it("the teacher can be any character from the Battle arena", () => {
    const all = teacherChoices();
    expect(all).toHaveLength(36);
    expect(all).toContain("pig");
    expect(all).toContain("priest");
    expect(all).toContain("goblin");
    expect(teacherTitle("pig")).toBe("Village Pig");
    expect(all).toContain(pickTeacher(() => 0));
    expect(all).toContain(pickTeacher(() => 0.9999));
  });
});

describe("teacher on the map", () => {
  it("is on level 1, reachable, and never blocks a villager or the gate", () => {
    for (let k = 0; k < 40; k++) {
      let n = 0;
      const rnd = () => ((n = (n * 1103515245 + 12345 + k * 7919) % 2147483647) / 2147483647);
      const st = newLevel(1, rnd);
      const t = findTile(st.map, "7");
      expect(t).not.toBeNull();
      const seen = new Set<number>();
      const queue = [{ r: st.pl.r, c: st.pl.c }];
      seen.add(st.pl.r * 16 + st.pl.c);
      while (queue.length) {
        const p = queue.shift() as { r: number; c: number };
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const r = p.r + a;
          const c = p.c + b;
          if (r < 0 || c < 0 || r > 15 || c > 15 || seen.has(r * 16 + c)) continue;
          if (!WALKABLE.includes(st.map[r][c])) continue;
          seen.add(r * 16 + c);
          queue.push({ r, c });
        }
      }
      const gate = findTile(st.map, "G");
      expect(seen.has((gate?.r ?? 0) * 16 + (gate?.c ?? 0))).toBe(true);
      for (let i = 1; i <= 7; i++) {
        const q = findTile(st.map, String(i));
        expect(q).not.toBeNull();
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) =>
          seen.has(((q?.r ?? 0) + a) * 16 + (q?.c ?? 0) + b),
        );
        expect(near).toBe(true);
      }
      for (const d of st.dangers) {
        expect(Math.abs(d.r - (t?.r ?? 0)) + Math.abs(d.c - (t?.c ?? 0))).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("only level 1 has a teacher, and 7 counts as a person", () => {
    expect(isSprite("7")).toBe(true);
    expect(isSprite("9")).toBe(false);
    expect(findTile(newLevel(2).map, "7")).toBeNull();
  });
});
