// Written, not executed.
import { describe, expect, it } from "vitest";
import { EGG_CROWD, EGG_RECRUITS, FOLLOW_TALK, READY_ASK, RESPECT, allJoined, jobOn, jobToggle } from "../lib/quest/forum/egg";
import { gearOwed } from "../lib/quest/forum/gear";

describe("Henry_Suso in the party", () => {
  it("is the seventh recruit and no longer in Henn's crowd", () => {
    expect(EGG_RECRUITS).toContain("henrysuso");
    expect(EGG_RECRUITS.length).toBe(7);
    expect(EGG_CROWD as readonly string[]).not.toContain("henrysuso");
    for (const id of EGG_RECRUITS) {
      expect(FOLLOW_TALK[id].ideas.length).toBeGreaterThan(0);
      expect(READY_ASK[id].length).toBeGreaterThan(0);
      expect(RESPECT[id].length).toBeGreaterThan(0);
    }
  });
  it("the march needs all seven", () => {
    const six = EGG_RECRUITS.filter((i) => i !== "henrysuso").map((i) => `fe-in-${i}`);
    expect(allJoined(six)).toBe(false);
    expect(allJoined([...six, "fe-in-henrysuso"])).toBe(true);
  });
  it("his torch is a job that can be switched on and off", () => {
    const party = ["fe-in-henrysuso"];
    expect(jobOn(party, "henrysuso", "torch")).toBe(false);
    const on = [...party, jobToggle(party, "henrysuso", "torch")];
    expect(jobOn(on, "henrysuso", "torch")).toBe(true);
    expect(jobOn(on, "henrysuso")).toBe(false);
    expect(jobOn([...on, jobToggle(on, "henrysuso", "torch")], "henrysuso", "torch")).toBe(false);
  });
  it("after the highest level he gives all four items, even ones the player never had", () => {
    expect(gearOwed([], "henrysuso")).toEqual([]);
    expect(gearOwed(["fd-henrysuso-4"], "henrysuso").sort()).toEqual(["chair", "hammer", "torch", "waifu"]);
  });
});
