import { describe, expect, it } from "vitest";
import { newLevel, WALKABLE } from "../lib/quest/engine";
import { HOUSES, hasHouses, houseTheme } from "../lib/quest/houses";

describe("homes on every level of Stage 1", () => {
  it("has four homes per level, each a door tile with open ground below", () => {
    for (const lv of [1, 2, 3, 4, 5, 6] as const) {
      const st = newLevel(lv);
      const here = HOUSES.filter((h) => h.level === lv);
      expect(hasHouses(lv)).toBe(true);
      expect(here.length).toBe(4);
      for (const h of here) {
        expect(WALKABLE.includes(st.map[h.door.r][h.door.c])).toBe(false);
        expect(WALKABLE.includes(st.map[h.door.r + 1][h.door.c])).toBe(true);
      }
    }
  });

  it("every level has a leprechaun's home, and the cyclops lives in a cave on level 4", () => {
    for (const lv of [3, 4, 5, 6]) expect(HOUSES.some((h) => h.level === lv && h.kind === "leprechaun")).toBe(true);
    const cy = HOUSES.filter((h) => h.kind === "cyclops");
    expect(cy.length).toBe(1);
    expect(cy[0].level).toBe(4);
    expect(cy[0].owner?.cyclops).toBe(true);
  });

  it("the leprechaun and the cyclops are no longer on the map", () => {
    for (const lv of [3, 4, 5, 6] as const) {
      const st = newLevel(lv);
      expect(st.map.some((row) => row.includes("L") || row.includes("9"))).toBe(false);
    }
  });

  it("homes are built to suit the level", () => {
    expect(houseTheme({ level: 3 })).toBe("delta");
    expect(houseTheme({ level: 4 })).toBe("cave");
    expect(houseTheme({ level: 5 })).toBe("palace");
    expect(houseTheme({ level: 6 })).toBe("cell");
  });
});
