// Written, not executed (the frontend suite cannot run in this environment).
import { describe, expect, it } from "vitest";
import { EGG_RECRUITS, FOLLOW_TALK, awayN, backN, inParty, joinPerks, partyOf, spacePerks } from "../lib/quest/forum/egg";

describe("followers of the hero can be asked for space", () => {
  const joined = ["fe-on", "fe-in-zackds", "fe-in-cow"];
  it("follows while joined", () => {
    expect(inParty(joined, "zackds")).toBe(true);
    expect(partyOf(joined)).toEqual(["zackds", "cow"]);
  });
  it("stops following after space is asked, and the others still follow", () => {
    const after = [...joined, ...spacePerks(joined, "zackds")];
    expect(awayN(after, "zackds")).toBe(1);
    expect(inParty(after, "zackds")).toBe(false);
    expect(partyOf(after)).toEqual(["cow"]);
  });
  it("asking twice while already waiting records nothing new", () => {
    const after = [...joined, ...spacePerks(joined, "zackds")];
    expect(spacePerks(after, "zackds")).toEqual([]);
  });
  it("joins again with a back marker, and can be sent away again", () => {
    const away = [...joined, ...spacePerks(joined, "zackds")];
    const back = [...away, ...joinPerks(away, "zackds")];
    expect(backN(back, "zackds")).toBe(1);
    expect(inParty(back, "zackds")).toBe(true);
    const again = [...back, ...spacePerks(back, "zackds")];
    expect(awayN(again, "zackds")).toBe(2);
    expect(inParty(again, "zackds")).toBe(false);
  });
  it("every follower has a line for each question", () => {
    for (const id of EGG_RECRUITS) {
      expect(FOLLOW_TALK[id].ideas.length).toBeGreaterThan(0);
      expect(FOLLOW_TALK[id].space.length).toBeGreaterThan(0);
      expect(FOLLOW_TALK[id].how.length).toBeGreaterThan(0);
    }
  });
});
