// Written, not executed.
import { describe, expect, it } from "vitest";
import { cowDeep, cowTalk } from "../lib/quest/forum/cow-speech";

describe("cowlevel's spelling", () => {
  it("is the same every time for the same line", () => {
    const l = "My friend is an adventurer and the cellar must have a card.";
    expect(cowTalk(l)).toBe(cowTalk(l));
  });
  it("only ever swaps for a same-sounding word, and about half the chances go wrong", () => {
    let swapped = 0;
    let total = 0;
    for (let i = 0; i < 200; i++) {
      const out = cowTalk(`Number ${i}: my friend waits here.`);
      total += 1;
      if (out !== `Number ${i}: my friend waits here.`) swapped += 1;
      expect(out.startsWith(`Number ${i}:`)).toBe(true);
    }
    expect(swapped).toBeGreaterThan(total * 0.4);
  });
  it("leaves text with no such words alone and keeps a capital", () => {
    expect(cowTalk("Moo.")).toBe("Moo.");
    expect(["Cellar", "Seller"]).toContain(cowTalk("Cellar"));
  });
  it("works through lists and objects", () => {
    const o = cowDeep({ a: ["friend"], b: { c: 3 } });
    expect(["friend", "fry-end"]).toContain(o.a[0]);
    expect(o.b.c).toBe(3);
  });
});
