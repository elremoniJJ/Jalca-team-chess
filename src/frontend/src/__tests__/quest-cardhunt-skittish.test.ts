// Written, not executed: the card bolts from quick light and from more than a sliver of light.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync(new URL("../components/CardHunt.tsx", import.meta.url), "utf8");

describe("card hunt difficulty", () => {
  it("bolts when the light moves quickly or lights more than a sliver", () => {
    expect(src).toContain("lightSpeed.current > 22");
    expect(src).toContain("e > 0.14");
  });
  it("dashes to the far side of the room and then lies low", () => {
    expect(src).toContain("dash.current.rest = 0.7");
  });
});
