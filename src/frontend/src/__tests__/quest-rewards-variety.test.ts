// Written, not executed: no long runs of the same shield, and finished errands are not asked about again.
import { describe, expect, it } from "vitest";
import { rollMany } from "../lib/quest/forum/duel";
import { errandDone, questPerk } from "../lib/quest/forum/errands";
import { POOL, rewardPerk } from "../lib/quest/forum/rewards";

describe("rewards when the whole book is owned", () => {
  it("gives ten different things, not ten shields", () => {
    const perks = [...POOL.map((s) => rewardPerk({ kind: "spell", ...s })), ...[2, 3, 4, 5, 6].map((p) => `fs-subao-ve-${p}`)];
    const r = rollMany("dionysus", 10, perks);
    const keys = r.map(rewardPerk);
    expect(new Set(keys).size).toBe(10);
    expect(r.filter((x) => x.kind === "spell").length).toBeGreaterThanOrEqual(5);
  });
});

describe("errandDone", () => {
  it("is true once Dionysus's errand reaches its last step", () => {
    expect(errandDone([questPerk("dionysus", 4)], "dionysus")).toBe(true);
    expect(errandDone([questPerk("dionysus", 2)], "dionysus")).toBe(false);
  });
});
