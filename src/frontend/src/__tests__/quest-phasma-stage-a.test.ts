// WRITTEN, NOT EXECUTED: the sandbox cannot run the frontend suite.
import { describe, expect, it } from "vitest";
import { BUILDINGS, PHASMA_DOOR, PHASMA_WINDOW, buildWorld } from "@/lib/quest/forum/world";
import { phasmaStep, phasmaWindowOpen } from "@/lib/quest/forum/phasma";
import { gearMissing } from "@/lib/quest/inventory";

describe("Phasma quest, stage A (written, not executed)", () => {
  it("the house stands on free ground and its door and window are reachable", () => {
    const b = BUILDINGS.find((x) => x.id === "phasma");
    expect(b).toBeDefined();
    const w = buildWorld();
    expect(w.walkable[PHASMA_DOOR.r * 40 + PHASMA_DOOR.c]).toBe(1);
    expect(w.walkable[PHASMA_WINDOW.r * 40 + PHASMA_WINDOW.c]).toBe(1);
  });
  it("the window plays until the quest is over", () => {
    expect(phasmaWindowOpen([])).toBe(true);
    expect(phasmaStep(["fq-phasma-1", "fq-phasma-2"])).toBe(2);
    expect(phasmaWindowOpen(["fq-phasma-9"])).toBe(false);
  });
  it("a lantern stands in for a torch in the climbing kit", () => {
    expect(gearMissing(["rope", "spikes", "hammer", "lantern"])).toEqual([]);
    expect(gearMissing(["rope", "spikes", "hammer"])).toEqual(["torch"]);
  });
});
