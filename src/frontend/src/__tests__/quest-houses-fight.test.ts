// Written, not executed.
import { describe, expect, it } from "vitest";
import { NO_INPUT, newFight, stepFight } from "../lib/quest/fight-engine";
import { HOUSES, houseAtDoor } from "../lib/quest/houses";
import { MAPS } from "../lib/quest/level-data";
import { WALKABLE } from "../lib/quest/engine";

describe("houses", () => {
  it("every door is a house or hut tile with open ground below it", () => {
    for (const h of HOUSES) {
      const map = MAPS[String(h.level) as "1" | "2"];
      const tile = map[h.door.r][h.door.c];
      expect(tile === "H" || tile === "U").toBe(true);
      expect(WALKABLE.includes(map[h.door.r + 1][h.door.c])).toBe(true);
      expect(houseAtDoor(h.level, h.door.r, h.door.c)).toBe(h);
    }
  });
  it("each level has one witch or leprechaun house and the rest belong to owners", () => {
    expect(HOUSES.filter((h) => h.level === 1 && h.kind === "teacher")).toHaveLength(1);
    expect(HOUSES.filter((h) => h.level === 1 && h.kind === "leprechaun")).toHaveLength(1);
    expect(HOUSES.filter((h) => h.level === 1 && h.kind === "owner")).toHaveLength(2);
    expect(HOUSES.filter((h) => h.level === 2 && h.kind === "leprechaun")).toHaveLength(1);
    expect(HOUSES.filter((h) => h.level === 2 && h.kind === "owner")).toHaveLength(3);
  });
});

const run = (a: Partial<typeof NO_INPUT>, b: Partial<typeof NO_INPUT>, ax: number, bx: number) => {
  const st = newFight();
  st.a.x = ax;
  st.b.x = bx;
  for (let i = 0; i < 60; i++) stepFight(st, { ...NO_INPUT, ...(i === 0 ? a : { down: a.down, block: a.block }) }, { ...NO_INPUT, ...b });
  return st;
};

describe("break-in fight", () => {
  it("a standing punch or kick misses a crouching fighter", () => {
    expect(run({ punch: true }, { down: true }, 40, 48).b.hp).toBe(2);
    expect(run({ kick: true }, { down: true }, 40, 48).b.hp).toBe(2);
  });
  it("a crouching punch hits a crouching fighter, a standing punch hits a standing one", () => {
    expect(run({ punch: true, down: true }, { down: true }, 40, 48).b.hp).toBe(1);
    expect(run({ punch: true }, {}, 40, 48).b.hp).toBe(1);
  });
  it("blocking stops a blow and distance matters", () => {
    expect(run({ punch: true }, { block: true }, 40, 48).b.hp).toBe(2);
    expect(run({ punch: true }, {}, 40, 60).b.hp).toBe(2);
  });
  it("two hits end the fight", () => {
    const st = newFight();
    st.a.x = 40;
    st.b.x = 48;
    for (let i = 0; i < 200 && !st.winner; i++) stepFight(st, { ...NO_INPUT, punch: i % 40 === 0 }, NO_INPUT);
    expect(st.winner).toBe("a");
  });
});
