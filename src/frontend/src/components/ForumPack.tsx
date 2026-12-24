import { READINGS } from "../lib/quest/forum/readings";
import { ITEM_INFO, type ItemId } from "../lib/quest/inventory";
import { BagButton } from "./InventoryBag";

interface ForumPackProps {
  hasChair: boolean;
  hasWaifu: boolean;
  sitting: boolean;
  onSit: () => void;
  /** Ids of the signs the player has read. */
  readIds: string[];
  onTeleport: (signId: string) => void;
  /** Things lying on the ground close to the hero. */
  near: ItemId[];
  onPickUp: (id: ItemId) => void;
  /** The Waifu's list of places is shown. */
  waifuOpen: boolean;
  onWaifuOpen: (open: boolean) => void;
  /** Small buttons in a column, to sit beside the hero. */
  compact?: boolean;
}

const btnBig = "rounded-full border border-amber-200/60 bg-black/40 px-4 py-1.5 text-sm hover:bg-white/10";
const btnSmall = "rounded-full border border-amber-200/60 bg-black/40 px-3 py-1 text-xs hover:bg-white/10";

/** Under the map: the bag, things to pick up, Henry's chair and the Waifu's teleport (the latter two also from the bag). */
export function ForumPack({ hasChair, hasWaifu, sitting, onSit, readIds, onTeleport, near, onPickUp, waifuOpen, onWaifuOpen, compact }: ForumPackProps) {
  const btn = compact ? btnSmall : btnBig;
  const places = readIds.filter((id) => READINGS[id]).map((id) => ({ id, title: READINGS[id].title.split(":")[0] }));
  return (
    <div className={compact ? "flex w-full flex-col gap-1.5" : "flex w-full max-w-[960px] flex-col items-center gap-2"} data-ocid="quest.forum.pack">
      <div className={compact ? "flex flex-col items-stretch gap-1.5" : "flex flex-wrap justify-center gap-2"}>
        <BagButton className={btn} ocid="quest.forum.bag" />
        {near.map((id) => (
          <button key={id} type="button" onClick={() => onPickUp(id)} data-ocid="quest.forum.pickup" className={`${btn} border-emerald-200/70`}>
            Pick up the {ITEM_INFO[id].name}
          </button>
        ))}
        {hasChair && (
          <button type="button" onClick={onSit} data-ocid="quest.forum.sit" className={btn}>
            {sitting ? "Stand up" : "Sit on your folding chair"}
          </button>
        )}
        {hasWaifu && (
          <button type="button" onClick={() => onWaifuOpen(!waifuOpen)} data-ocid="quest.forum.waifu" aria-expanded={waifuOpen} className={btn}>
            Ask the Waifu to teleport you
          </button>
        )}
      </div>
      {hasWaifu && waifuOpen && (
        <div className={compact ? "w-full rounded-lg border border-pink-200/40 bg-fuchsia-950/70 px-2 py-2 text-xs" : "w-full rounded-lg border border-pink-200/40 bg-fuchsia-950/70 px-4 py-3"} data-ocid="quest.forum.waifu_list">
          {places.length === 0 ? (
            <p className="text-sm text-pink-100">"I only remember the places you have read. Read a sign or a building's note, and I will remember it."</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-pink-100">"Where shall I take you? I remember every note you have read."</p>
              <div className="flex flex-wrap gap-2">
                {places.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onWaifuOpen(false);
                      onTeleport(p.id);
                    }}
                    data-ocid="quest.forum.waifu_go"
                    className="rounded-lg border border-pink-200/50 px-3 py-1.5 text-left text-sm hover:bg-white/10"
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
