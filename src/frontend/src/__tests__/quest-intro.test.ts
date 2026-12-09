import { describe, expect, it } from "vitest";
import { newLevel, WALKABLE } from "../lib/quest/engine";
import {
  PROLOGUE,
  WIZARD_END,
  WIZARD_NODES,
  WIZARD_NUDGE,
  WIZARD_START,
  WIZARD_TIPS,
} from "../lib/quest/intro-script";
import { spawnWizard, startPoof, poofDone, tickWizard } from "../lib/quest/wizard";

// Written, not executed: the build shell could not run the test suites.
function targets(id: string): string[] {
  const n = WIZARD_NODES[id];
  if (!n) return [];
  return n.choices ? n.choices.map((c) => c.next) : n.next ? [n.next] : [];
}

/** Every path of node ids from `id` to the end of the talk. */
function allPaths(id: string, trail: string[] = []): string[][] {
  if (id === WIZARD_END) return [trail];
  if (trail.includes(id)) throw new Error(`loop at ${id}`);
  const next = targets(id);
  if (next.length === 0) throw new Error(`dead end at ${id}`);
  return next.flatMap((t) => allPaths(t, [...trail, id]));
}

describe("quest introduction script", () => {
  it("has four prologue scenes in order", () => {
    expect(PROLOGUE.map((s) => s.id)).toEqual(["king", "eyes", "frozen", "you"]);
  });

  it("points every choice at a real node or the end", () => {
    for (const [id, node] of Object.entries(WIZARD_NODES)) {
      expect(node.say.length).toBeGreaterThan(0);
      for (const t of targets(id)) {
        expect(t === WIZARD_END || WIZARD_NODES[t] !== undefined).toBe(true);
      }
    }
  });

  it("never loops or dead-ends from the start, the tips or the nudge", () => {
    for (const first of [WIZARD_START, WIZARD_TIPS, WIZARD_NUDGE]) {
      expect(allPaths(first).length).toBeGreaterThan(0);
    }
  });

  it("warns about the moving soldiers on every path from the start", () => {
    for (const path of allPaths(WIZARD_START)) {
      expect(path.includes("warn1") || path.includes("p3w")).toBe(true);
    }
  });
});

describe("the wizard on the map", () => {
  it("appears on open ground and walks up to the player", () => {
    const st = newLevel(1);
    st.frozen = true;
    const w = spawnWizard(st, WIZARD_START);
    expect(WALKABLE.includes(st.map[w.r][w.c])).toBe(true);
    let talking = w.mode === "talk";
    for (let i = 0; i < 80 && !talking; i++) {
      st.tick++;
      talking = tickWizard(st, w);
    }
    expect(w.mode).toBe("talk");
    expect(Math.abs(w.r - st.pl.r) + Math.abs(w.c - st.pl.c)).toBeLessThanOrEqual(1);
  });

  it("vanishes after his sparkles end", () => {
    const st = newLevel(1);
    const w = spawnWizard(st, WIZARD_START);
    startPoof(w);
    expect(poofDone(w)).toBe(false);
    for (let i = 0; i < 20; i++) tickWizard(st, w);
    expect(poofDone(w)).toBe(true);
  });
});
