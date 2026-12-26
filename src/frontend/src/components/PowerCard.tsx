import { useSyncExternalStore } from "react";
import { DISTRACTION_INFO, type DistractionId } from "../lib/quest/distractions";
import { ROBOT_BAG, SPELL_PRICES, godLeft, powersVersion, spinRest, spinning, subscribePowers } from "../lib/quest/powers";

/** What the carried distraction does, and what the player can do with it. Shown in the bag. */
export interface PowerApi {
  id: DistractionId;
  coins: number;
  shots: number;
  /** Drink a shot (godhood for ten minutes). */
  drink: () => string | null;
  /** Start the whirlwind spin. */
  spin: () => string | null;
  /** The robot is under the player's control (he sends it by tapping the map). Only offered in the ghost town. */
  robotControl: { available: boolean; on: boolean; toggle: () => void };
  /** Put the distraction down (only offered in the mazes). */
  drop?: () => string | null;
}

const btn = "rounded-lg border border-white/50 bg-black/50 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-40";

function mmss(s: number): string {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export function PowerCard({ p, onMsg, onClose }: { p: PowerApi; onMsg: (m: string | null) => void; onClose: () => void }) {
  useSyncExternalStore(subscribePowers, powersVersion);
  const info = DISTRACTION_INFO[p.id];
  const god = godLeft();
  const rest = spinRest();
  return (
    <div className="space-y-2 rounded-lg border border-fuchsia-300/40 bg-fuchsia-950/40 px-3 py-2" data-ocid="quest.bag.power">
      <p className="text-sm font-medium text-fuchsia-100">
        You carry: {info.name}
      </p>
      {p.drop && (
        <button
          type="button"
          onClick={() => {
            const r = p.drop?.() ?? null;
            onMsg(r);
            onClose();
          }}
          data-ocid="quest.bag.drop_distraction"
          className={btn}
        >
          Put it down here
        </button>
      )}
      {p.id === "money" && (
        <>
          <p className="text-sm text-white/85" data-ocid="quest.bag.coins">
            {p.coins} Yoxa coins left. Anyone in the ghost town who plays spell chess will sell you spells: {SPELL_PRICES.map((s) => `${s.level} ${s.price}`).join(", ")}. Talk to them.
          </p>
        </>
      )}
      {p.id === "lust" && (
        <p className="text-sm text-white/85">
          The Hex instrument. In a chess game against the people, a button appears: pick one of your pieces, and an enemy piece standing next to it joins your side. It costs your turn, and it never runs out.
        </p>
      )}
      {p.id === "dopamine" && (
        <>
          <p className="text-sm text-white/85" data-ocid="quest.bag.shots">
            {p.shots} of 3 shots left. One shot makes you twice as big and godlike for ten minutes: nothing can hurt you, and whatever you touch that means you harm falls.
          </p>
          {god > 0 && <p className="text-sm text-amber-200">Godlike for {mmss(god)} more (it counts only while you play).</p>}
          <button
            type="button"
            disabled={p.shots <= 0 || god > 0}
            onClick={() => {
              const r = p.drink();
              onMsg(r);
              onClose();
            }}
            data-ocid="quest.bag.drink"
            className={btn}
          >
            {god > 0 ? "You are already godlike" : p.shots <= 0 ? "No shots left" : "Drink a shot"}
          </button>
        </>
      )}
      {p.id === "sloth" && (
        <>
          <p className="text-sm text-white/85">
            The sloth-bot follows you, carries {ROBOT_BAG} more things for you (your bag holds {5 + ROBOT_BAG}), and will draw enemies to itself when it can.
          </p>
          {p.robotControl.available ? (
            <button
              type="button"
              onClick={() => {
                p.robotControl.toggle();
                onClose();
              }}
              data-ocid="quest.bag.robot_control"
              className={btn}
            >
              {p.robotControl.on ? "Take it back to follow you" : "Control the robot"}
            </button>
          ) : (
            <p className="text-xs text-white/60">You can send the robot ahead from the ghost town map.</p>
          )}
        </>
      )}
      {p.id === "rage" && (
        <>
          <p className="text-sm text-white/85">
            Spin for five seconds: nothing can hurt you, and whatever is close falls. Then you must stand still for a minute before you can spin again.
          </p>
          <button
            type="button"
            disabled={rest > 0 || spinning()}
            onClick={() => {
              const r = p.spin();
              onMsg(r);
              if (!r) onClose();
            }}
            data-ocid="quest.bag.spin"
            className={btn}
          >
            {spinning() ? "Spinning..." : rest > 0 ? `Stand still for ${Math.ceil(rest)} s` : "Spin!"}
          </button>
        </>
      )}
    </div>
  );
}
