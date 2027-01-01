// Written, not executed: the end of a game against a ghost town person shows a small pixel scene.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const duel = readFileSync(new URL("../components/ForumDuel.tsx", import.meta.url), "utf8");
const boss = readFileSync(new URL("../components/QuestBoss.tsx", import.meta.url), "utf8");
const anim = readFileSync(new URL("../lib/quest/forum/result-anim.ts", import.meta.url), "utf8");

describe("result scene", () => {
  it("is shown above the Continue button for every result", () => {
    expect(duel).toContain("resultArt");
    expect(boss).toContain("fight?.resultArt?.(result)");
  });
  it("covers win, loss and draw", () => {
    for (const k of ['"dance"', '"sulk"', '"gloat"', '"shrug"']) expect(anim).toContain(k);
  });
});
