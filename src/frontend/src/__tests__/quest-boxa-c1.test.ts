// Written, not executed.
import { describe, expect, it } from "vitest";
import { errandDone } from "../lib/quest/forum/errands";
import { BOXA_HINT_STEP, PHASMA_DONE_STEP, boxaOpen } from "../lib/quest/forum/phasma";
import { CARD_SPOT, START, cellAt, isWall, reachable, stepBoxa, newBoxa, nearLadder } from "../lib/quest/boxa/world";

describe("the boxa (part 1)", () => {
  it("every open cell can be reached, including the card", () => {
    const r = reachable();
    expect(r.has(`${Math.floor(CARD_SPOT.x)},${Math.floor(CARD_SPOT.y)}`)).toBe(true);
    for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) if (!isWall(cellAt(x + 0.5, y + 0.5))) expect(r.has(`${x},${y}`)).toBe(true);
  });
  it("walls stop the player, and the ladder is near the start", () => {
    const b = newBoxa();
    b.a = Math.PI / 2;
    for (let i = 0; i < 200; i++) stepBoxa(b, 0, 1, 0.05);
    expect(isWall(cellAt(b.x, b.y))).toBe(false);
    expect(nearLadder(newBoxa())).toBe(true);
    expect(START.y).toBeGreaterThan(15);
  });
  it("the way down opens at the hint and closes when the quest is over", () => {
    expect(boxaOpen([])).toBe(false);
    expect(boxaOpen([`fq-phasma-${BOXA_HINT_STEP}`])).toBe(true);
    expect(boxaOpen([`fq-phasma-${PHASMA_DONE_STEP}`])).toBe(false);
  });
  it("Dionysus is open again during the trip", () => {
    expect(errandDone(["fq-dionysus-4"], "dionysus")).toBe(true);
    expect(errandDone(["fq-dionysus-4", "fq-phasma-9"], "dionysus")).toBe(false);
  });
});
