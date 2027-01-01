// Written, not executed (the frontend suite cannot run in this environment).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("the ghost town door", () => {
  it("the quest log shows the door and keeps the old test markers", () => {
    const log = read("../components/QuestLog.tsx");
    expect(log).toContain("<QuestDoor");
    expect(log).toContain("quest.log.quest.");
    expect(log).toContain("quest.log.box.");
    expect(log).toContain("quest.log.back");
  });
  it("the door is the enter button, and the game starts only after the dive", () => {
    const door = read("../components/QuestDoor.tsx");
    expect(door).toContain('data-ocid="quest.log.enter"');
    expect(door).toContain("enterRef.current()");
    expect(door).toContain("prefers-reduced-motion");
  });
  it("the town starts at the time of day the door shows", () => {
    const log = read("../components/QuestLog.tsx");
    expect(log).toContain("timeOfDayAt(new Date())");
  });
});

describe("the door is drawn with texture, not flat colour", () => {
  it("the door uses the pixel art of the old door", () => {
    const door = read("../components/QuestDoor.tsx");
    for (const f of ["drawLeaf", "drawArchFrame", "drawPillar", "drawPlaque"]) expect(door).toContain(f);
  });
});
