// Written, not executed: spells cast in a quest chess game are spent (removed from the account), so they
// must be won again; the markers they leave are all cleared so this can happen any number of times.
import { describe, expect, it } from "vitest";
import { itemOfSpell, ownsItem, spendMarkers } from "../lib/quest/forum/rewards";

describe("spend on cast", () => {
  it("names the item of a spell and of a shield", () => {
    expect(itemOfSpell({ name: "Thayma" })).toBe("fs-thayma");
    expect(itemOfSpell({ name: "Subao Ve", shield: 4 })).toBe("fs-subao-ve-4");
  });
  it("lists every ownership and loss marker of the spent spells", () => {
    const perks = ["fs-thayma", "fx-thayma", "f2-thayma", "fs-lazarus", "fd-other"];
    expect(spendMarkers(perks, ["fs-thayma"]).sort()).toEqual(["f2-thayma", "fs-thayma", "fx-thayma"]);
  });
  it("leaves the spell not owned once they are gone, so it can be won again", () => {
    const perks = ["fs-thayma", "fx-thayma", "f2-thayma"];
    const left = perks.filter((p) => !spendMarkers(perks, ["fs-thayma"]).includes(p));
    expect(ownsItem(left, "fs-thayma")).toBe(false);
  });
  it("finds nothing to spend for a spell that is not owned", () => {
    expect(spendMarkers(["fs-lazarus"], ["fs-thayma"])).toEqual([]);
  });
});
