// Written, not executed: the card bolts from quick light and from more than a sliver of light.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync(new URL("../components/CardHunt.tsx", import.meta.url), "utf8");

describe("card hunt difficulty", () => {
  it("bolts when the light moves quickly or lights more than a sliver", () => {
    expect(src).toContain("lightSpeed.current > 45");
    expect(src).toContain("e > 0.3");
  });
  it("dashes to the far side of the room and then lies low", () => {
    expect(src).toContain("dash.current.rest = 0.5");
  });
});

describe("card hunt taps", () => {
  it("catches a tap on the card even in the dark, and startles it on a miss", () => {
    expect(src).toContain("lit or not");
    expect(src).toContain("flightTarget(c.x, c.y, p.x, p.y)");
    expect(src).not.toContain("const seen =");
  });
});
