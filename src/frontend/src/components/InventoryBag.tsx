import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BAG_MAX, ITEM_INFO, type ItemId, type Spot } from "../lib/quest/inventory";
import { PowerCard, type PowerApi } from "./PowerCard";
import { drawItem } from "../lib/quest/inventory-art";
import { COURAGE_SECONDS as COURAGE_TIME, courageLeft } from "../lib/quest/forum/courage";

export type BagScreen = "town" | "road" | "wall" | "floor" | "plain" | "beach" | "maze" | "armillaria";

/** What a screen tells the bag about itself: where the hero stands, and what using a tool does there. */
export interface BagHandlers {
  spot?: () => Spot | null;
  /** Use the hammer or the torch on this screen; returns a line to show, or null. */
  useTool?: (id: ItemId) => string | null;
}

export interface InventoryApi {
  items: ItemId[];
  ground: { id: ItemId; spot: Spot }[];
  /** Things waiting for room in the bag (the first one is the one being offered). */
  pending: ItemId[];
  open: boolean;
  setOpen: (o: boolean) => void;
  screen: BagScreen;
  registerScreen: (screen: BagScreen, handlers: BagHandlers) => () => void;
  dump: (id: ItemId) => string | null;
  use: (id: ItemId) => string | null;
  pickUp: (id: ItemId) => void;
  /** Items lying near the hero on this map (and forgets the ones he has walked away from). */
  near: (map: "f" | "r", hx: number, hy: number) => ItemId[];
  /** The thing the hero holds (shown beside him on the maps), or null for nothing. */
  held: ItemId | null;
  hold: (id: ItemId | null) => void;
  /** How many anchor spikes are left (shown on the spikes in the bag). */
  spikes?: number;
  /** How many things the bag holds (five, and five more with the sloth-bot). */
  capacity?: number;
  /** The distraction carried, and what it can do. */
  power?: PowerApi | null;
}

export const InventoryContext = createContext<InventoryApi | null>(null);
export const useInventory = () => useContext(InventoryContext);

/** A screen registers itself while it is shown, so the bag knows where it is. */
export function useBagScreen(screen: BagScreen, handlers: BagHandlers) {
  const inv = useInventory();
  const h = useRef(handlers);
  h.current = handlers;
  const reg = inv?.registerScreen;
  useEffect(() => {
    if (!reg) return;
    return reg(screen, { spot: () => h.current.spot?.() ?? null, useTool: (id) => h.current.useTool?.(id) ?? null });
  }, [reg, screen]);
}

/** A small picture of an item. */
export function ItemIcon({ id, size = 40 }: { id: ItemId; size?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, 12, 12);
    drawItem(g, id, 0, 0, 1);
  }, [id]);
  return <canvas ref={ref} width={12} height={12} style={{ width: size, height: size, imageRendering: "pixelated" }} aria-hidden="true" />;
}

const btn = "rounded-lg border border-white/50 bg-black/50 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-40";

/** The button that opens the bag. It says how many things are carried, and flags something waiting for room. */
export function BagButton({ className = btn, ocid = "quest.bag.open" }: { className?: string; ocid?: string }) {
  const inv = useInventory();
  const left = useCourageLeft();
  if (!inv) return null;
  return (
    <>
      <button type="button" onClick={() => inv.setOpen(true)} data-ocid={ocid} className={className} aria-label={`Open your bag, ${inv.items.length} of ${inv.capacity ?? BAG_MAX} things`}>
        Bag {inv.items.length}/{inv.capacity ?? BAG_MAX}
        {inv.pending.length > 0 && <span className="ml-1 text-red-300">!</span>}
      </button>
      {left > 0 && inv.screen !== "plain" && (
        // On the plain the meter is part of its own bar.
        <span className="flex items-center gap-1.5 text-xs" data-ocid="quest.courage_meter" aria-label={`Courage ${Math.ceil(left)} seconds`}>
          <span className="text-amber-200">Courage</span>
          <span className="block h-2.5 w-16 overflow-hidden rounded-full border border-amber-200/50 bg-black/50">
            <span className="block h-full bg-amber-300" style={{ width: `${Math.min(100, (left / COURAGE_TIME) * 100)}%` }} />
          </span>
        </span>
      )}
    </>
  );
}

/** Seconds of the Orc horn's courage left, checked a few times a second (0 when there is none). */
function useCourageLeft(): number {
  const [left, setLeft] = useState(courageLeft());
  useEffect(() => {
    const id = window.setInterval(() => setLeft(courageLeft()), 250);
    return () => window.clearInterval(id);
  }, []);
  return left;
}

/** The bag itself: five slots. Tap a thing to use it or to put it down (it lands on the ground where you stand). */
export function BagModal({ children }: { children?: ReactNode }) {
  const inv = useInventory();
  const [sel, setSel] = useState<ItemId | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!inv || !inv.open) return null;
  const pending = inv.pending[0] ?? null;
  const canDump = inv.screen === "town" || inv.screen === "road";
  const slots: (ItemId | null)[] = Array.from({ length: inv.capacity ?? BAG_MAX }, (_, i) => inv.items[i] ?? null);
  const close = () => {
    setSel(null);
    setMsg(null);
    inv.setOpen(false);
  };
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 text-white" data-ocid="quest.bag">
      <div className="max-h-[92dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-lg border border-amber-200/60 bg-stone-950 px-4 py-3">
        <div className="flex items-center justify-between">
          <p className="text-base font-medium text-amber-100">
            Your bag ({inv.items.length}/{inv.capacity ?? BAG_MAX})
          </p>
          <button type="button" onClick={close} data-ocid="quest.bag.close" className={btn}>
            Close
          </button>
        </div>

        {pending && (
          <p className="rounded-lg border border-red-300/50 bg-red-950/70 px-3 py-2 text-sm text-red-100" data-ocid="quest.bag.full">
            Your bag is full. Put one thing down to make room for the {ITEM_INFO[pending].name}.
            {!canDump && " You cannot put things down here; go back to the road or the ghost town first."}
          </p>
        )}

        <div className="grid grid-cols-5 gap-2" data-ocid="quest.bag.slots">
          {slots.map((id, i) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: slots are positions
              key={i}
              type="button"
              disabled={!id}
              onClick={() => {
                setSel(id);
                setMsg(null);
              }}
              data-ocid="quest.bag.slot"
              aria-label={id ? ITEM_INFO[id].name : "Empty slot"}
              className={`relative flex aspect-square items-center justify-center rounded-lg border ${id && sel === id ? "border-amber-300 bg-amber-100/15" : "border-white/30 bg-white/5"}`}
            >
              {id ? <ItemIcon id={id} size={44} /> : <span className="text-xs text-white/30">empty</span>}
              {id && inv.held === id && <span className="absolute bottom-0.5 right-1 text-[10px] text-amber-200">in hand</span>}
              {id === "spikes" && inv.spikes !== undefined && (
                <span className="absolute right-1 top-0.5 text-[11px] text-amber-200" data-ocid="quest.bag.spikes_count">
                  x{inv.spikes}
                </span>
              )}
            </button>
          ))}
        </div>

        {sel && inv.items.includes(sel) ? (
          <div className="space-y-2 rounded-lg border border-white/20 px-3 py-2" data-ocid="quest.bag.detail">
            <p className="text-sm font-medium text-amber-100">
              {ITEM_INFO[sel].name}
              {sel === "spikes" && inv.spikes !== undefined ? `: ${inv.spikes} left` : ""}
            </p>
            <p className="text-sm text-white/80">{ITEM_INFO[sel].blurb}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setMsg(inv.use(sel))} data-ocid="quest.bag.use" className={btn}>
                Use
              </button>
              <button
                type="button"
                onClick={() => {
                  inv.hold(inv.held === sel ? null : sel);
                  setMsg(inv.held === sel ? "Your hands are empty." : `You hold the ${ITEM_INFO[sel].name.toLowerCase()}.`);
                }}
                data-ocid="quest.bag.hold"
                className={btn}
              >
                {inv.held === sel ? "Put away" : "Hold"}
              </button>
              <button
                type="button"
                disabled={!canDump}
                onClick={() => {
                  const r = inv.dump(sel);
                  setMsg(r);
                  setSel(null);
                }}
                data-ocid="quest.bag.dump"
                className={btn}
              >
                Put down
              </button>
            </div>
            {!canDump && <p className="text-xs text-white/60">You cannot put things down here. Anything you put down lies where you stood and can be picked up again.</p>}
          </div>
        ) : (
          <p className="text-xs text-white/60">Tap a thing to use it, hold it or put it down. Things you put down lie on the ground where you stand, and you can pick them up again.</p>
        )}
        <div className="flex items-center justify-between gap-2 text-sm text-white/80">
          <span data-ocid="quest.bag.held">{inv.held ? `In hand: ${ITEM_INFO[inv.held].name}` : "Your hands are empty."}</span>
          {inv.held && (
            <button type="button" onClick={() => inv.hold(null)} data-ocid="quest.bag.hold_none" className={btn}>
              Hold nothing
            </button>
          )}
        </div>
        {inv.power && <PowerCard p={inv.power} onMsg={setMsg} onClose={close} />}
        {msg && (
          <p className="rounded-lg border border-amber-200/40 bg-amber-100/10 px-3 py-2 text-sm text-amber-100" data-ocid="quest.bag.msg">
            {msg}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
