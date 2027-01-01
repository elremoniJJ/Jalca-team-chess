// Written, not executed.
import { describe, expect, it } from "vitest";
import { QUESTS, questDone } from "../lib/quest/quests";

describe("Phasma's quest on the notice board", () => {
  it("is listed and is not finished until his last step", () => {
    const q = QUESTS.find((x) => x.id === "phasma-cards");
    expect(q).toBeDefined();
    if (!q) return;
    expect(questDone(q, ["fq-phasma-1", "fq-phasma-11"])).toBe(false);
    expect(questDone(q, ["fq-phasma-12"])).toBe(true);
  });
});
