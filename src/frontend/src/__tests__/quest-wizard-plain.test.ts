// Written, not executed.
import { describe, expect, it } from "vitest";
import { WIZARD_END, WIZARD_NODES, WIZARD_PLAIN, WIZARD_TIPS } from "../lib/quest/intro-script";

describe("the wizard without the Wizard tour", () => {
  it("asks once, answers each of the three replies, and ends", () => {
    const n = WIZARD_NODES[WIZARD_PLAIN];
    expect(n.say).toBe("Oh good, you're here. You'll help these poor plebs, won't you?");
    expect(n.choices?.map((c) => c.text)).toEqual(["Of course.", "Maybe.", "Nah, I'm just visiting."]);
    for (const c of n.choices ?? []) expect(WIZARD_NODES[c.next].next).toBe(WIZARD_END);
  });
  it("the tour only says that spells are for spell chess and to be careful", () => {
    const say: string[] = [];
    let id: string | undefined = WIZARD_TIPS;
    while (id && id !== WIZARD_END) {
      say.push(WIZARD_NODES[id].say);
      id = WIZARD_NODES[id].next;
    }
    const all = say.join(" ");
    expect(all).toMatch(/spell chess/);
    expect(all).toMatch(/careful/);
    expect(all).not.toMatch(/tap the map|arrow keys/i);
  });
});
