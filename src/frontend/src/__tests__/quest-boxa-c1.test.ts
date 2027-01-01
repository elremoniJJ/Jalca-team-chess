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

describe("the boxa (part 2)", () => {
  it("the climb-out film has lines in order and ends after the last one", async () => {
    const { ESC_LINES, ESC_END } = await import("../lib/quest/boxa/escape");
    for (let i = 1; i < ESC_LINES.length; i++) expect(ESC_LINES[i].at).toBeGreaterThan(ESC_LINES[i - 1].at);
    expect(ESC_END).toBeGreaterThan(ESC_LINES[ESC_LINES.length - 1].at + 2);
  });
  it("the Doxa note is a bag item", async () => {
    const { ITEM_INFO, ITEM_IDS } = await import("../lib/quest/inventory");
    expect(ITEM_IDS).toContain("doxa");
    expect(ITEM_INFO.doxa.name).toBe("Doxa");
  });
});
