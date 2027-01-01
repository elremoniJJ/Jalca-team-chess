// Written, not executed (the frontend suite cannot run in this environment).
import { describe, expect, it } from "vitest";
import { SPRITES } from "../lib/sprites";

describe("the Rat King sprite", () => {
  const rows = SPRITES["rat-king"].rows;
  it("has a taller crown with points, pearls, a ruby and sapphires, and every row is 14 wide", () => {
    expect(rows.every((r) => r.length === 14)).toBe(true);
    expect(rows[0]).toContain("ee");
    expect(rows[0]).toContain("w");
    expect(rows[3]).toContain("u");
  });
  it("keeps the face row with two red eyes between the crown and the cape", () => {
    expect(rows.findIndex((r) => /ek.*ke/.test(r))).toBeGreaterThan(3);
  });
  it("each crown row is symmetrical", () => {
    for (const r of rows.slice(0, 4)) expect(r).toBe([...r].reverse().join(""));
  });
});
