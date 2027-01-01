// Written, not executed: a person's special question is asked once; afterwards chess and the quest open.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync(new URL("../components/ForumTalk.tsx", import.meta.url), "utf8");

describe("special question asked once", () => {
  it("is never offered again once answered", () => {
    expect(src).toContain("const questionDone = owned.includes(answeredPerk(npc.id)) || beaten >= 1;");
    expect(src).toContain("const current = questionDone ? undefined : qs.find");
  });
});

describe("no leftover riddle chatter", () => {
  it("does not say there are no more riddles", () => {
    expect(src).not.toContain("talk.won");
  });
});
