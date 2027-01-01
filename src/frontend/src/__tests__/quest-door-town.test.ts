// Written, not executed: the door opens onto a painted ghost town, not the old plain SVG.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const door = readFileSync(new URL("../components/QuestDoor.tsx", import.meta.url), "utf8");
const town = readFileSync(new URL("../lib/quest/door-town.ts", import.meta.url), "utf8");

describe("quest door town view", () => {
  it("is drawn by drawDoorTown for the player's time of day", () => {
    expect(door).toContain("drawDoorTown(g, cw, ch, tod)");
  });
  it("shows the landmarks, river and hills", () => {
    for (const k of ["church", "clocktower", "factory", "watertower"]) expect(town).toContain(`"${k}"`);
    expect(town).toContain("river");
    expect(town).toContain("noRainbow");
    expect(town).toContain("hills");
  });
});
