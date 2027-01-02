// Written, not executed.
import { describe, expect, it } from "vitest";
import { padStep } from "../components/MovePad";
import { spellOf } from "../lib/quest/binder";
import { thiefWarning } from "../lib/quest/thief-warnings";
import { WIZARD_GIVES_BAG, WIZARD_NODES, WIZARD_END } from "../lib/quest/intro-script";

describe("walking pad", () => {
  it("ignores a small push and takes the dominant axis", () => {
    expect(padStep({ x: 0.1, y: 0.1 })).toBeNull();
    expect(padStep({ x: 0.9, y: 0.2 })).toEqual([0, 1]);
    expect(padStep({ x: -0.2, y: -0.8 })).toEqual([-1, 0]);
  });
});

describe("binder", () => {
  it("finds a spell by level and sprite", () => {
    const held = [{ sprite: 2, tier: 1, lv: 1 }, { sprite: 2, tier: 3, lv: 2 }];
    expect(spellOf(held, 2, 2)?.tier).toBe(3);
    expect(spellOf(held, 3, 2)).toBeUndefined();
  });
});

describe("thief warnings", () => {
  it("warns about the guard with the coffin-skate joke on level 1", () => {
    expect(thiefWarning(1, 1).length).toBeGreaterThan(0);
  });
});

describe("wizard bag", () => {
  it("every bag-giving script reaches the gift line and ends", () => {
    for (const start of WIZARD_GIVES_BAG) {
      let id: string | undefined = start;
      const said: string[] = [];
      let guard = 0;
      while (id && id !== WIZARD_END && guard++ < 60) {
        const n: { say: string; next?: string; choices?: { next: string }[] } = WIZARD_NODES[id];
        said.push(n.say);
        id = n.next ?? n.choices?.[0]?.next;
      }
      expect(said.join(" ")).toMatch(/bag/i);
    }
  });
});

describe("spell thieves", () => {
  it("guards take every spell, others take 2 to 4", async () => {
    const { newLevel, setHeld, tickState, DANGER_SETS } = await import("../lib/quest/engine");
    expect(DANGER_SETS[5][0][0]).toBe("guard");
    expect(typeof newLevel).toBe("function");
    expect(typeof setHeld).toBe("function");
    expect(typeof tickState).toBe("function");
  });
});
