import { useRef, useState } from "react";
import { EGG_NAMES, FOLLOW_ASK, FOLLOW_TALK, jobOn, jobToggle, spacePerks, type EggRecruit } from "../lib/quest/forum/egg";
import { GEAR, GEAR_NONE, GEAR_SAY, gearNames, gearOwed } from "../lib/quest/forum/gear";
import type { ItemId } from "../lib/quest/inventory";
import type { PicBox } from "./CanyonFrame";
import { ComicBubble, ComicChoices } from "./ComicBubble";

/** Tap someone who is following the hero: ask for ideas, ask them to give some space, or ask how they are. */
export function FollowerTalk({
  id,
  owned,
  scene,
  boxAt,
  onRecord,
  onGive,
  onSit,
  onWaifu,
  onDone,
}: {
  id: string;
  owned: string[];
  scene: { hx: number; hy: number; followerPos: (id: string) => { x: number; y: number } | null };
  boxAt: (wx: number, wy: number) => PicBox | undefined;
  onRecord: (perks: string[]) => void;
  /** Hand the player things back that they lost. */
  onGive: (items: ItemId[]) => void;
  /** Henry_Suso: everyone sits on a stool (the clock can be turned), and the Waifu teleports the party. */
  onSit: () => void;
  onWaifu: () => void;
  onDone: () => void;
}) {
  const who = id as EggRecruit;
  const [view, setView] = useState<"menu" | "ideas" | "space" | "how" | "gear" | "job" | "torch" | "sit" | "waifu">("menu");
  // Nobody moves while this goes on, so the follower's place is taken once.
  const spot = useRef(scene.followerPos(id));
  const p = spot.current;
  const lines = FOLLOW_TALK[who];
  if (!p || !lines) return null;
  const fb = boxAt(p.x * 16, p.y * 16 + 7);
  const hb = boxAt(scene.hx * 16, scene.hy * 16 + 4);
  if (!fb || !hb) return null;
  if (view === "menu") {
    const pick = (v: "ideas" | "space" | "how" | "gear" | "job" | "torch" | "sit" | "waifu") => () => setView(v);
    const owed = gearOwed(owned, id);
    const extra = [
      ...(GEAR[id] && owed.length > 0
        ? [{ label: id === "dionysus" ? "Can I have my Orc horn again?" : "I lost some of your things.", onPick: pick("gear"), ocid: "quest.follower.gear" }]
        : []),
      ...(id === "henrysuso"
        ? [
            { label: jobOn(owned, id, "torch") ? "Please put the torch out." : "Could you hold a torch for us?", onPick: pick("torch"), ocid: "quest.follower.torch" },
            { label: "Could we all sit down for a while?", onPick: pick("sit"), ocid: "quest.follower.sit" },
            { label: "Could you use the Waifu pillow to teleport us?", onPick: pick("waifu"), ocid: "quest.follower.waifu" },
          ]
        : []),
      ...(id === "dionysus" && owned.includes("fd-dionysus-4")
        ? [{ label: jobOn(owned, id) ? "Please stop blowing the horn." : "Could you blow the Orc horn for us?", onPick: pick("job"), ocid: "quest.follower.horn" }]
        : []),
    ];
    return (
      <ComicChoices
        hero={hb}
        avoid={[fb]}
        options={[
          { label: FOLLOW_ASK.ideas, onPick: pick("ideas"), ocid: "quest.follower.ideas" },
          { label: FOLLOW_ASK.space, onPick: pick("space"), ocid: "quest.follower.space" },
          { label: FOLLOW_ASK.how, onPick: pick("how"), ocid: "quest.follower.how" },
          ...extra,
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
        if (view === "job") onRecord([jobToggle(owned, id)]);
        if (view === "torch") onRecord([jobToggle(owned, id, "torch")]);
        if (view === "sit") onSit();
        if (view === "waifu") onWaifu();
        if (view === "gear") {
          const o = gearOwed(owned, id);
          if (o.length) onGive(o);
        }
        onDone();
      }}
      ocid="quest.follower.line"
    >
      {view === "gear"
        ? gearOwed(owned, id).length
          ? GEAR_SAY[id](gearOwed(owned, id))
          : GEAR_NONE[id]
        : view === "job"
          ? jobOn(owned, id)
            ? "Very well. Horn down. Ask me again if you want courage, player."
            : "Leave it to me, player. I will keep blowing the Orc horn for all of us, for as long as I walk with you. Just tell me when you want me to stop."
          : view === "torch"
            ? jobOn(owned, id, "torch")
              ? "Right. Torch out. Say the word if you want it lit again."
              : "Aye. I will hold a torch for all of us, high and steady, for as long as I walk with you. Tell me when you want it out."
            : view === "sit"
              ? "Good idea. Here, a stool each. Sit as long as you like. Tell the clock whatever you want, it listens to people who sit."
              : view === "waifu"
                ? "Hold on to your hat. She can take all of us wherever you have already been."
                : lines[view]}
    </ComicBubble>
  );
}
