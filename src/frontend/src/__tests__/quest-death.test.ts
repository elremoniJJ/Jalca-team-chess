import { describe, expect, it } from "vitest";
import { deathCaption } from "../lib/quest/death-art";
import { DANGER_SETS } from "../lib/quest/engine";
import type { LevelId } from "../lib/quest/level-data";

// Written, not executed: the build shell could not run the test suites.
describe("death scene captions", () => {
  it("explains how the player died for every killer and for the bad dish", () => {
    const killers = new Set<string>();
    for (const lv of [1, 2, 3, 4, 5, 6] as LevelId[]) {
      for (const [type, , kind] of DANGER_SETS[lv]) {
        if (kind === "kill") killers.add(type);
      }
    }
    expect(killers.size).toBeGreaterThan(0);
    for (const k of killers) {
      const text = deathCaption(k as Parameters<typeof deathCaption>[0]);
      expect(text.length).toBeGreaterThan(20);
    }
    expect(deathCaption("rat")).toContain("rat");
  });
});
