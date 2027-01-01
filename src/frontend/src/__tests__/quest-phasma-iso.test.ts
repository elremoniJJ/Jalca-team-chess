// Written, not executed.
import { describe, expect, it } from "vitest";
import { BLOCKS, HERO_START, ISO_SPOTS, P, isFree, route, unproject } from "../lib/quest/forum/phasma-iso";

describe("Phasma's isometric house", () => {
  it("unproject undoes the projection", () => {
    const [sx, sy] = P(3, 2);
    const [x, y] = unproject(sx, sy);
    expect(Math.abs(x - 3)).toBeLessThan(0.1);
    expect(Math.abs(y - 2)).toBeLessThan(0.1);
  });
  it("the hero starts on free floor and every hiding place can be reached", () => {
    expect(isFree(HERO_START.x, HERO_START.y)).toBe(true);
    for (const sp of Object.values(ISO_SPOTS)) {
      expect(isFree(sp.sx, sp.sy)).toBe(true);
      expect(route(HERO_START.x, HERO_START.y, sp.sx, sp.sy).length).toBeGreaterThan(0);
    }
  });
  it("furniture blocks the way", () => {
    const [x0, y0, x1, y1] = BLOCKS[3];
    expect(isFree((x0 + x1) / 2, (y0 + y1) / 2)).toBe(false);
  });
});
