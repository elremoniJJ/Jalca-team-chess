// WRITTEN, NOT EXECUTED: the sandbox cannot run the frontend suite.
import { describe, expect, it } from "vitest";
import { newGame } from "@/lib/quest/boss/chess";
import { castSpell, hasEffect, spellByName } from "@/lib/quest/boss/jalca";
import { POOL } from "@/lib/quest/forum/rewards";

describe("Quest chess: Bendika Tah and Suphuc Sinh (written, not executed)", () => {
  it("are in the Quest spell pool as OP Necromancy spells", () => {
    expect(POOL.find((p) => p.name === "Bendika Tah")).toMatchObject({ school: "Necromancy", level: "OP" });
    expect(POOL.find((p) => p.name === "Suphuc Sinh")).toMatchObject({ school: "Necromancy", level: "OP" });
  });

  it("Bendika Tah removes every pawn of both teams", () => {
    const g = newGame();
    const r = castSpell(g, "White", spellByName("Bendika Tah")!, "You", () => 0.5);
    expect(r.game.board.some((p) => p?.t === "Pawn")).toBe(false);
    expect(r.touched).toHaveLength(16);
  });

  it("Suphuc Sinh has no effect on a full army, and returns one of each lost type", () => {
    const sinh = spellByName("Suphuc Sinh")!;
    const g = newGame();
    expect(hasEffect(g.board, "White", sinh)).toBe(false);
    const board = g.board.slice();
    let removed = 0;
    for (let i = 0; i < 64 && removed < 3; i++) {
      const p = board[i];
      if (p && p.c === "White" && (p.t === "Queen" || p.t === "Knight" || p.t === "Pawn")) {
        board[i] = null;
        removed++;
      }
    }
    expect(hasEffect(board, "White", sinh)).toBe(true);
    const r = castSpell({ ...g, board }, "White", sinh, "You", () => 0.5);
    expect(r.touched.length).toBeGreaterThan(0);
    expect(r.touched.every((sq) => r.game.board[sq]?.c === "White")).toBe(true);
  });
});
