// Written, not executed (the frontend suite cannot run in this environment).
import { describe, expect, it } from "vitest";
import { cardsFound, cardsGiven, givenPerk, SPOTS, spotFound, SCRIPT } from "../lib/quest/forum/phasma";
import { questPerk } from "../lib/quest/forum/errands";

describe("Phasma stage B: the card hunt", () => {
  it("has three hiding places, each with its own perk and card", () => {
    expect(SPOTS.map((s) => s.id).sort()).toEqual(["bed", "drawer", "shelf"]);
    expect(new Set(SPOTS.map((s) => s.n)).size).toBe(3);
    expect(new Set(SPOTS.map((s) => s.card)).size).toBe(3);
  });
  it("counts cards found by place, in any order", () => {
    expect(cardsFound([])).toBe(0);
    expect(cardsFound([questPerk("phasma", 5), questPerk("phasma", 3)])).toBe(2);
    expect(spotFound([questPerk("phasma", 4)], "shelf")).toBe(true);
    expect(spotFound([questPerk("phasma", 4)], "bed")).toBe(false);
  });
  it("counts cards given to Phasma", () => {
    expect(cardsGiven([])).toBe(0);
    expect(cardsGiven([givenPerk(1)])).toBe(1);
    expect(cardsGiven([givenPerk(1), givenPerk(2), givenPerk(3)])).toBe(3);
  });
  it("has Phasma's lines for one, two and three cards", () => {
    expect(SCRIPT.g1.text).toContain("Three are still missing");
    expect(SCRIPT.g2.text).toContain("Two are still missing");
    expect(SCRIPT.g3.text).toContain("one is still missing");
  });
});
