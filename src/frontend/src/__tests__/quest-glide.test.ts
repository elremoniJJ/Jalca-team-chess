import { describe, expect, it } from "vitest";
import { findPath, findTile, glide, newLevel, snapPlayer, TILE } from "../lib/quest/engine";
import { HOUSES, houseAtDoor } from "../lib/quest/houses";
import { timeOfDayAt } from "../lib/quest/forum/scene";

describe("smooth walking", () => {
  it("walks from the start to the boss gate on every level and bumps the gate", () => {
    for (const lv of [1, 2, 3, 4, 5, 6] as const) {
      const st = newLevel(lv);
      st.dangers = [];
      const g = findTile(st.map, "G");
      expect(g).not.toBeNull();
      const gate = g as { r: number; c: number };
      const pts = findPath(st, st.pl, { r: gate.r, c: gate.c - 1 }).map((p) => ({ x: p.c * TILE + 8, y: p.r * TILE + 8 }));
      pts.push({ x: gate.c * TILE + 8, y: gate.r * TILE + 8 });
      snapPlayer(st);
      let i = 0;
      let hit = false;
      for (let k = 0; k < 60 * 30 && i < pts.length && !hit; k++) {
        const dx = pts[i].x - (st.fx as number);
        const dy = pts[i].y - (st.fy as number);
        const l = Math.hypot(dx, dy);
        if (l < 2) {
          i++;
          continue;
        }
        hit = glide(st, dx / l, dy / l, 1 / 60).some((b) => st.map[b.r][b.c] === "G");
      }
      expect(hit).toBe(true);
    }
  });

  it("walking up under each house door bumps the door tile", () => {
    for (const h of HOUSES) {
      const st = newLevel(h.level);
      st.dangers = [];
      st.pl = { r: h.door.r + 1, c: h.door.c };
      snapPlayer(st);
      let entered = false;
      for (let k = 0; k < 120 && !entered; k++) {
        entered = glide(st, 0, -1, 1 / 60).some((b) => b.dr === -1 && !!houseAtDoor(st.lv, b.r, b.c));
      }
      expect(entered).toBe(true);
    }
  });

  it("the time of day follows the clock like the ghost town", () => {
    expect(timeOfDayAt(new Date(2027, 0, 2, 17, 0))).toBe("dusk");
  });
});
