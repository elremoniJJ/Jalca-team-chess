import { useRef, useState } from "react";
import { EGG_NAMES, FOLLOW_ASK, FOLLOW_TALK, spacePerks, type EggRecruit } from "../lib/quest/forum/egg";
import type { PicBox } from "./CanyonFrame";
import { ComicBubble, ComicChoices } from "./ComicBubble";

/** Tap someone who is following the hero: ask for ideas, ask them to give some space, or ask how they are. */
export function FollowerTalk({
  id,
  owned,
  scene,
  boxAt,
  onRecord,
  onDone,
}: {
  id: string;
  owned: string[];
  scene: { hx: number; hy: number; followerPos: (id: string) => { x: number; y: number } | null };
  boxAt: (wx: number, wy: number) => PicBox | undefined;
  onRecord: (perks: string[]) => void;
  onDone: () => void;
}) {
  const who = id as EggRecruit;
  const [view, setView] = useState<"menu" | "ideas" | "space" | "how">("menu");
  // Nobody moves while this goes on, so the follower's place is taken once.
  const spot = useRef(scene.followerPos(id));
  const p = spot.current;
  const lines = FOLLOW_TALK[who];
  if (!p || !lines) return null;
  const fb = boxAt(p.x * 16, p.y * 16 + 7);
  const hb = boxAt(scene.hx * 16, scene.hy * 16 + 4);
  if (!fb || !hb) return null;
  if (view === "menu") {
    const pick = (v: "ideas" | "space" | "how") => () => setView(v);
    return (
      <ComicChoices
        hero={hb}
        avoid={[fb]}
        options={[
          { label: FOLLOW_ASK.ideas, onPick: pick("ideas"), ocid: "quest.follower.ideas" },
          { label: FOLLOW_ASK.space, onPick: pick("space"), ocid: "quest.follower.space" },
          { label: FOLLOW_ASK.how, onPick: pick("how"), ocid: "quest.follower.how" },
          { label: FOLLOW_ASK.never, onPick: onDone, ocid: "quest.follower.never" },
        ]}
      />
    );
  }
  return (
    <ComicBubble
      key={view}
      speaker={fb}
      avoid={[hb]}
      name={EGG_NAMES[who]}
      onNext={() => {
        // After "give me some space" they go back to where they live, and wait there.
        if (view === "space") onRecord(spacePerks(owned, id));
        onDone();
      }}
      ocid="quest.follower.line"
    >
      {lines[view]}
    </ComicBubble>
  );
}
