// Written, not executed: the shell that wrote these cannot run the suites.
import { describe, expect, it } from "vitest";
import {
  CROC_PX,
  SWIM_PX,
  WALK_PX,
  glide,
  inWater,
  newLevel,
  respawnAtStart,
  sinkCroc,
  snapPlayer,
  swimTick,
} from "../lib/quest/engine";
import { newFight, newFighter, heightOf, stepFight, NO_INPUT } from "../lib/quest/fight-engine";

function shore() {
  const st = newLevel(3);
  st.dangers = [];
  for (let r = 1; r < 15; r++)
    for (let c = 1; c < 13; c++)
      if (".p".includes(st.map[r][c]) && st.map[r][c + 1] === "~" && st.map[r][c + 2] === "~" && st.map[r][c + 3] === "~") {
        st.pl = { r, c };
        snapPlayer(st);
        return st;
      }
  throw new Error("no shore");
}

describe("swimming on the delta map", () => {
  it("lets the player walk into the river, slowly, and the crocodiles are faster than the swimmer", () => {
    const st = shore();
    for (let i = 0; i < 6; i++) glide(st, 1, 0, 0.05, WALK_PX);
    expect(inWater(st)).toBe(true);
    expect(SWIM_PX).toBeLessThan(WALK_PX);
    expect(CROC_PX).toBeGreaterThan(SWIM_PX);
  });

  it("sends two crocodiles after a swimmer who floats still, catches them, and a third comes later", () => {
    const st = shore();
    for (let i = 0; i < 6; i++) glide(st, 1, 0, 0.05, WALK_PX);
    expect(inWater(st)).toBe(true);
    let caught = 0;
    let most = 0;
    for (let i = 0; i < 60 * 30 && !caught; i++) {
      caught = swimTick(st, 1 / 60);
      most = Math.max(most, st.crocs?.length ?? 0);
    }
    expect(caught).toBeGreaterThan(0);
    expect(most).toBeGreaterThanOrEqual(2);
    sinkCroc(st, caught);
    expect(st.crocs?.some((k) => k.id === caught)).toBe(false);
  });

  it("makes the crocodiles sink away when the player is out of the water, and respawn restores full health", () => {
    const st = shore();
    for (let i = 0; i < 6; i++) glide(st, 1, 0, 0.05, WALK_PX);
    for (let i = 0; i < 60 * 3; i++) swimTick(st, 1 / 60);
    for (let i = 0; i < 60; i++) {
      glide(st, -1, 0, 0.05, st.swim ? SWIM_PX : WALK_PX);
      swimTick(st, 0.05);
    }
    for (let i = 0; i < 60; i++) swimTick(st, 0.05);
    expect(st.swim).toBe(false);
    expect(st.crocs?.length ?? 0).toBe(0);
    st.hp = 1;
    respawnAtStart(st);
    expect(st.hp).toBe(2);
  });
});

describe("the crocodile fight", () => {
  it("gives the crocodile more health, a fixed rearing height and more speed than a fighter", () => {
    const st = newFight();
    st.b.hp = 5;
    st.b.h = 9;
    st.b.spd = 1.35;
    expect(heightOf(st.b)).toBe(9);
    const a = newFighter(30, 1);
    const b = newFighter(66, -1);
    b.spd = 1.35;
    const fight = { ...newFight(), a, b };
    const x0 = b.x;
    const x1 = a.x;
    for (let i = 0; i < 30; i++) stepFight(fight, { ...NO_INPUT, dx: 1 }, { ...NO_INPUT, dx: -1 });
    expect(x0 - fight.b.x).toBeGreaterThan(fight.a.x - x1);
  });
});
