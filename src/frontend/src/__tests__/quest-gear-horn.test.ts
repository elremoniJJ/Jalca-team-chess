// Written, not executed.
import { describe, expect, it } from "vitest";
import { courageLeft, setPartyCourage } from "../lib/quest/forum/courage";
import { jobOn, jobToggle } from "../lib/quest/forum/egg";
import { gearOwed } from "../lib/quest/forum/gear";

describe("lost gear and Dionysus's horn", () => {
  it("the horn is handed back only after the highest level is beaten, and only when it is not in the bag", () => {
    const horn = ["fq-dionysus-2", "ib-horn-1"];
    expect(gearOwed(horn, "dionysus")).toEqual([]);
    expect(gearOwed([...horn, "fd-dionysus-4", "ix-horn-2"], "dionysus")).toEqual(["horn"]);
    expect(gearOwed([...horn, "fd-dionysus-4"], "dionysus")).toEqual([]);
  });
  it("the horn job toggles on and off and needs him in the party", () => {
    const party = ["fe-in-dionysus"];
    expect(jobOn(party, "dionysus")).toBe(false);
    const on = [...party, jobToggle(party, "dionysus")];
    expect(jobOn(on, "dionysus")).toBe(true);
    const off = [...on, jobToggle(on, "dionysus")];
    expect(jobOn(off, "dionysus")).toBe(false);
    expect(jobOn(["fh-on-dionysus-1"], "dionysus")).toBe(false);
  });
  it("party courage keeps courage full", () => {
    setPartyCourage(true);
    expect(courageLeft()).toBeGreaterThan(0);
    setPartyCourage(false);
  });
});
