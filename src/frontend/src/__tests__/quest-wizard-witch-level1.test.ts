// Written, not executed: the shell that wrote these cannot run the suites.
import { describe, expect, it } from "vitest";
import { WIZARD_NODES, WIZARD_END, wizardTarget } from "../lib/quest/intro-script";

describe("the wizard only mentions the witch on level 1", () => {
  it("marks every line about the witch as level 1 only", () => {
    for (const [id, n] of Object.entries(WIZARD_NODES)) {
      if (/witch/i.test(n.say)) expect(n.onlyLevel1, id).toBe(true);
    }
  });
  it("skips those lines on other levels and keeps them on level 1", () => {
    for (const id of ["homes1", "plainHomes1", "plainGHomes1"]) {
      expect(wizardTarget(WIZARD_NODES, id, 1)).toBe(id);
      for (const lv of [2, 3, 4, 5, 6]) {
        const t = wizardTarget(WIZARD_NODES, id, lv);
        expect(t === WIZARD_END || !/witch/i.test(WIZARD_NODES[t]?.say ?? "")).toBe(true);
      }
    }
  });
});
