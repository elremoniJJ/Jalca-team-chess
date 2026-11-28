import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDED_TOUR_STEPS } from "@/components/GuidedTour";

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    if (statSync(f).isDirectory()) return n === "__tests__" ? [] : sources(f);
    return /\.tsx$/.test(f) ? [readFileSync(f, "utf8")] : [];
  });
}

describe("guided tour steps", () => {
  const all = sources(join(__dirname, ".."));
  it("has 8 steps starting with JALCA and ending with the wizard", () => {
    expect(GUIDED_TOUR_STEPS).toHaveLength(8);
    expect(GUIDED_TOUR_STEPS[0].title).toBe("JALCA");
    expect(GUIDED_TOUR_STEPS[7].title).toBe("OpenChat wizard");
  });
  it("every step targets an element that exists in the app", () => {
    for (const step of GUIDED_TOUR_STEPS) {
      const id = step.targetOcid;
      const found = all.some(
        (src) =>
          src.includes(`data-ocid="${id}"`) ||
          (id.startsWith("viewbar.") &&
            src.includes("data-ocid={`viewbar.${item.id}.button`}")),
      );
      expect(found, id).toBe(true);
    }
  });
});
