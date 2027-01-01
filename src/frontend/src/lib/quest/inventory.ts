/**
 * The adventurer's bag: at most five things at a time. What the player carries is kept in the account's perk
 * list (which can only grow), so every change is a new "generation" marker for that item:
 *   ib-<item>-<n>            taken into the bag
 *   id-<item>-<n>-<f|r>RcC   dumped on the ground (f = the ghost town, r = the canyon road) at tile row R, column C
 *   ix-<item>-<n>            gone for good (used up, left behind, given back)
 * The newest generation of an item says where it is. Players who got their gear before the bag existed have no
 * markers yet, so their bag is worked out from the Henry_Suso errand (the "legacy" rules below).
 */
export type ItemId = "rope" | "spikes" | "hammer" | "torch" | "waifu" | "chair" | "horn" | "club" | "bike" | "lantern" | "doxa";
export const ITEM_IDS: ItemId[] = ["rope", "spikes", "hammer", "torch", "waifu", "chair", "horn", "club", "bike", "lantern", "doxa"];
export const BAG_MAX = 5;
/** Anchor spikes in a fresh kit from Henry. */
export const SPIKES_MAX = 10;
/** Changes allowed per item (each one is a perk, and the account holds at most 256). */
export const GEN_MAX = 18;

export interface Spot {
  map: "f" | "r";
  r: number;
  c: number;
}
export type Where = { at: "none" } | { at: "bag" } | { at: "gone" } | { at: "ground"; spot: Spot };

export const ITEM_INFO: Record<ItemId, { name: string; blurb: string }> = {
  rope: { name: "Rope", blurb: "A long, strong rope from Henry_Suso. It lets you climb down the canyon wall." },
  spikes: { name: "Anchor spikes", blurb: "Iron spikes, ten in a kit. Hammer them into the wall to hold the rope. A crow cannot cut a rope that is held by a spike, and nothing you hold in your hand can reach a crow that goes for the rope. Spikes you do not use stay in your bag." },
  hammer: { name: "Hammer", blurb: "Drives in spikes, and hits what attacks you. Take it in hand to fight." },
  doxa: { name: "Doxa", blurb: "A crumpled IOU from Freddy Longarms. It is a promise to pay, signed by nobody you know, and people think it is a little scammy. Phasma says that in Solana they will buy and sell anything, so it might just buy you something." },
  lantern: { name: "Lantern", blurb: "A lantern from cowlevel. It lights the dark just like a torch, and you can fight with it in the same way. The two are interchangeable." },
  torch: { name: "Torch", blurb: "Keep it dry and keep it lit. Its light is all you have in the dark." },
  waifu: { name: "Waifu pillow", blurb: "Henry's Waifu. She can teleport you to any sign or note you have already read." },
  chair: { name: "Folding chair", blurb: "Henry's folding chair. Unfold it and sit anywhere you please. While you sit, the time-of-day button at the top works. Only the chair can turn the hours." },
  club: { name: "Fudder club", blurb: "Lorimer's club. It stuns a fudder without hurting him, but only when what he sings is an exaggeration. Hold it on the beach at dusk. Never swing it at the truth." },
  bike: { name: "Dual-cycle", blurb: "Lorimer's dual-cycle: a bicycle. Tap it in the bag to ride, and you move twice as fast in the ghost town. Ride it too far and it breaks. Then walk it slowly back to Lorimer to be mended, or leave it where it lies." },
  horn: { name: "Orc horn", blurb: "It dispels fear. Blow it when a flying snake comes near, or when your chess pieces are afraid. It never runs out." },
};

const RE = /^i([bdx])-(rope|spikes|hammer|torch|waifu|chair|horn|club|bike|lantern|doxa)-(\d+)(?:-([fr])(\d+)c(\d+))?$/;

function henryStep(perks: string[]): number {
  let n = 0;
  for (let i = 1; i <= 12; i++) if (perks.includes(`fq-henrysuso-${i}`)) n = i;
  return n;
}

/** Where an item is for a player who has no markers for it yet (from before the bag existed). */
function legacyWhere(perks: string[], id: ItemId): Where {
  const step = henryStep(perks);
  switch (id) {
    case "rope":
    case "spikes":
      return step >= 3 ? { at: "gone" } : step >= 1 ? { at: "bag" } : { at: "none" };
    case "hammer":
    case "torch":
      return step >= 1 ? { at: "bag" } : { at: "none" };
    case "waifu":
      if (perks.includes("fi-waifu")) return { at: "bag" };
      return step >= 5 ? { at: "gone" } : step >= 4 ? { at: "bag" } : { at: "none" };
    case "chair":
      return perks.includes("fi-chair") ? { at: "bag" } : { at: "none" };
    case "horn":
    case "club":
    case "bike":
    case "lantern":
    case "doxa":
      return { at: "none" };
  }
}

/** Where an item is now, and the generation of the newest marker (0 when there is none). */
export function itemState(perks: string[], id: ItemId): { gen: number; where: Where } {
  let gen = 0;
  let where: Where | null = null;
  for (const p of perks) {
    const m = RE.exec(p);
    if (!m || m[2] !== id) continue;
    const n = Number(m[3]);
    if (n <= gen) continue;
    gen = n;
    where = m[1] === "b" ? { at: "bag" } : m[1] === "x" ? { at: "gone" } : { at: "ground", spot: { map: m[4] as "f" | "r", r: Number(m[5]), c: Number(m[6]) } };
  }
  return { gen, where: where ?? legacyWhere(perks, id) };
}

// Spikes are counted. Each spike hammered into the wall is recorded as "iu-spikes-<kit>-<used>" (used so far from
// this kit, the highest one counts), and a fresh kit from Henry starts the next kit with "ie-spikes-<kit>".
const spikeKit = (perks: string[]): number => {
  let n = 0;
  for (const p of perks) {
    const m = /^ie-spikes-(\d+)$/.exec(p);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n;
};
/** How many spikes of the current kit have been used up. */
export function spikesUsed(perks: string[]): number {
  const kit = spikeKit(perks);
  let n = 0;
  for (const p of perks) {
    const m = /^iu-spikes-(\d+)-(\d+)$/.exec(p);
    if (m && Number(m[1]) === kit) n = Math.max(n, Number(m[2]));
  }
  return n;
}
/** How many spikes the player still has (in the bag or lying on the ground); 0 when the spikes are gone. */
export function spikesLeft(perks: string[]): number {
  const at = itemState(perks, "spikes").where.at;
  return at === "bag" || at === "ground" ? Math.max(0, SPIKES_MAX - spikesUsed(perks)) : 0;
}
/** The marker that records this many spikes used (null when it is nothing new). */
export const spikesUsedPerk = (perks: string[], used: number): string | null =>
  used > spikesUsed(perks) ? `iu-spikes-${spikeKit(perks)}-${used}` : null;
/** The marker that starts a fresh kit of ten spikes. */
export const spikesRefillPerk = (perks: string[]): string => `ie-spikes-${spikeKit(perks) + 1}`;

/** What is in the bag, in a fixed order. */
export function bagItems(perks: string[]): ItemId[] {
  return ITEM_IDS.filter((id) => itemState(perks, id).where.at === "bag");
}

/** What lies on the ground, and where. */
export function groundItems(perks: string[]): { id: ItemId; spot: Spot }[] {
  const out: { id: ItemId; spot: Spot }[] = [];
  for (const id of ITEM_IDS) {
    const w = itemState(perks, id).where;
    if (w.at === "ground") out.push({ id, spot: w.spot });
  }
  return out;
}

export const bagHasRoom = (perks: string[]) => bagItems(perks).length < BAG_MAX;

/** The items needed to climb down the canyon wall that the bag does not hold. */
export function gearMissing(bag: ItemId[]): ItemId[] {
  // A lantern does what a torch does, so either one will do.
  return (["rope", "spikes", "hammer", "torch"] as ItemId[]).filter((i) => !bag.includes(i) && !(i === "torch" && bag.includes("lantern")));
}

/** The marker that takes the item into the bag (null when its changes are used up). */
export function takePerk(perks: string[], id: ItemId): string | null {
  const n = itemState(perks, id).gen + 1;
  return n > GEN_MAX ? null : `ib-${id}-${n}`;
}
/** The marker that puts the item down at this spot. */
export function dumpPerk(perks: string[], id: ItemId, spot: Spot): string | null {
  const n = itemState(perks, id).gen + 1;
  return n > GEN_MAX ? null : `id-${id}-${n}-${spot.map}${spot.r}c${spot.c}`;
}
/** The marker that says the item is gone. */
export function losePerk(perks: string[], id: ItemId): string | null {
  const n = itemState(perks, id).gen + 1;
  return n > GEN_MAX ? null : `ix-${id}-${n}`;
}
/** Whether the item can still be put down (its changes are not used up). */
export const canChange = (perks: string[], id: ItemId) => itemState(perks, id).gen + 1 <= GEN_MAX;
