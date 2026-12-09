import { describe, expect, it } from "vitest";
import { CHEFS, chefFor } from "../lib/quest/chef";
import {
  FUSE_TICKS,
  THIEF_COOLDOWN,
  WALKABLE,
  findPath,
  findTile,
  healPlayer,
  newLevel,
  tickState,
} from "../lib/quest/engine";
import type { LevelId } from "../lib/quest/level-data";

// Written, not executed: the build shell could not run the test suites.
const still = () => 0.99;

function hit(lv: LevelId) {
  const st = newLevel(lv, still);
  const d = st.dangers.find((x) => x.kind === "kill");
  if (!d) throw new Error("no killer");
  st.dangers = [d];
  d.r = st.pl.r;
  d.c = st.pl.c;
  return { st, d };
}

describe("killers take half a life", () => {
  it("hurts first, calls the chef, and ends the run on the second hit", () => {
    const { st } = hit(2);
    expect(st.hp).toBe(2);
    let events = [] as ReturnType<typeof tickState>;
    for (let i = 0; i < FUSE_TICKS + 1; i++) events = events.concat(tickState(st, still));
    expect(events.map((e) => e.kind)).toEqual(["hurt"]);
    expect(st.hp).toBe(1);
    expect(findTile(st.map, "8")).not.toBeNull();
    // The killer leaves the player alone for a while.
    for (let i = 0; i < THIEF_COOLDOWN - FUSE_TICKS - 2; i++) {
      expect(tickState(st, still).length).toBe(0);
    }
    let later = [] as ReturnType<typeof tickState>;
    for (let i = 0; i < FUSE_TICKS + 10; i++) later = later.concat(tickState(st, still));
    expect(later.map((e) => e.kind)).toContain("died");
  });

  it("the chef heals and goes away", () => {
    const { st } = hit(3);
    const before = st.map.join("");
    for (let i = 0; i < FUSE_TICKS + 1; i++) tickState(st, still);
    expect(st.hp).toBe(1);
    healPlayer(st);
    expect(st.hp).toBe(2);
    expect(findTile(st.map, "8")).toBeNull();
    expect(st.map.join("")).toBe(before);
  });

  it("the chef is reachable and never blocks the way", () => {
    // Level 5 has only thieves (no killers), so a hurt player never meets a chef there.
    for (const lv of [2, 3, 4, 6] as LevelId[]) {
      for (let k = 0; k < 15; k++) {
        const { st } = hit(lv);
        for (let i = 0; i < FUSE_TICKS + 1; i++) tickState(st, still);
        const chef = findTile(st.map, "8");
        expect(chef).not.toBeNull();
        expect(findPath(st, st.pl, chef ?? { r: 0, c: 0 }).length).toBeGreaterThan(0);
        const gate = findTile(st.map, "G");
        expect(findPath(st, st.pl, gate ?? { r: 0, c: 0 }).length).toBeGreaterThan(0);
        for (let i = 1; i <= 6; i++) {
          const t = findTile(st.map, String(i));
          expect(findPath(st, st.pl, t ?? { r: 0, c: 0 }).length).toBeGreaterThan(0);
        }
        const c = chef ?? { r: 0, c: 0 };
        expect(WALKABLE.includes(st.map[c.r][c.c])).toBe(false);
      }
    }
  });
});

describe("chef dishes", () => {
  it("has a chef on levels 2 to 6 and none on level 1", () => {
    expect(chefFor(1)).toBeNull();
    for (const lv of [2, 3, 4, 5, 6] as LevelId[]) {
      const chef = chefFor(lv);
      expect(chef).not.toBeNull();
      expect(chef?.dishes).toHaveLength(2);
    }
  });

  it("only the level 6 rat dish is bad", () => {
    const bad = Object.entries(CHEFS).flatMap(([lv, c]) =>
      (c?.dishes ?? []).filter((d) => !d.good).map((d) => `${lv}:${d.name}`),
    );
    expect(bad).toEqual(["6:Thịt chuột đồng"]);
  });
});
