import { describe, expect, it } from "vitest";
import {
  FUSE_TICKS,
  clickTile,
  findTile,
  newLevel,
  tickState,
} from "../lib/quest/engine";

// Written, not executed: the build shell could not run the test suites.
describe("quest engine", () => {
  it("starts the player at the entrance with no spells", () => {
    const st = newLevel(1);
    const entrance = findTile(st.map, "@");
    expect(st.pl).toEqual(entrance);
    expect(st.spells).toBe(0);
  });

  it("makes a thief strike only after the contact delay", () => {
    const st = newLevel(1);
    st.spells = 3;
    const thief = st.dangers[0];
    st.pl = { r: thief.r, c: thief.c };
    const never = () => 0.99;
    for (let i = 0; i < FUSE_TICKS - 1; i++) {
      expect(tickState(st, never)).toEqual([]);
      expect(st.spells).toBe(3);
    }
    const events = tickState(st, never);
    expect(events).toEqual([{ kind: "stolen", by: "soldier", lost: 3 }]);
    expect(st.spells).toBe(0);
  });

  it("cancels the strike when the player leaves contact", () => {
    const st = newLevel(1);
    st.spells = 2;
    const thief = st.dangers[0];
    const never = () => 0.99;
    st.pl = { r: thief.r, c: thief.c };
    for (let i = 0; i < FUSE_TICKS - 2; i++) tickState(st, never);
    st.pl = findTile(st.map, "@") ?? st.pl;
    tickState(st, never);
    expect(thief.fuse).toBe(0);
    expect(st.spells).toBe(2);
  });

  it("freezes dangers and walking while a conversation is open", () => {
    const st = newLevel(1);
    st.spells = 1;
    const thief = st.dangers[0];
    st.pl = { r: thief.r, c: thief.c };
    st.frozen = true;
    for (let i = 0; i < FUSE_TICKS * 2; i++) tickState(st, () => 0.99);
    expect(st.spells).toBe(1);
  });

  it("walks to the boss gate along a route that does not cross a sprite", () => {
    const st = newLevel(1);
    const gate = findTile(st.map, "G");
    expect(gate).not.toBeNull();
    if (!gate) return;
    clickTile(st, gate.r, gate.c);
    expect(st.path.length).toBeGreaterThan(0);
    for (const p of st.path) {
      expect(st.map[p.r][p.c]).not.toMatch(/[1-6]/);
    }
    expect(st.path[st.path.length - 1]).toEqual(gate);
  });
});
