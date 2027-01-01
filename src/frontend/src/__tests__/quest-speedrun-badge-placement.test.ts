// Written, not executed (the frontend suite cannot run in this environment).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("speed run switch placement", () => {
  it("is not rendered by the route wrapper that also wraps the game screens", () => {
    const src = read("../routes/quest.tsx");
    const wrapper = src.slice(src.indexOf("function QuestRoute()"), src.indexOf("function QuestRouteInner()"));
    expect(wrapper).not.toContain("<SpeedRunBadge");
  });
  it("is on the realm gate, the stage 1 level select and the stage 2 step list", () => {
    const route = read("../routes/quest.tsx");
    expect((route.match(/<SpeedRunBadge/g) ?? []).length).toBe(2);
    expect(read("../components/QuestStage2.tsx")).toContain("<SpeedRunBadge");
  });
  it("the owner's player counts stay on the gate only", () => {
    const route = read("../routes/quest.tsx");
    expect((route.match(/<QuestStatsWindow/g) ?? []).length).toBe(1);
  });
});
