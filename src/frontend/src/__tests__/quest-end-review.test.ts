// Written, not executed: after a quest chess game the player chooses when the end picture comes up.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync(new URL("../components/QuestBoss.tsx", import.meta.url), "utf8");

describe("quest chess end", () => {
  it("does not jump to the end picture on a timer", () => {
    expect(src).not.toContain("setTimeout(() => setEndShown(true)");
  });
  it("offers a Continue button next to the game review", () => {
    expect(src).toContain("quest.boss_fight.end_continue");
    expect(src).toContain("onClick={() => setEndShown(true)}");
  });
});

describe("landscape review arrows", () => {
  it("stands the arrows at the sides of the board with the move under the pressed one", () => {
    expect(src).toContain("landscape:flex");
    expect(src).toContain("landscape:hidden");
    expect(src).toContain("reviewDir === dir");
  });
});
