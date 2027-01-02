import type { ReactNode } from "react";

/** A small leather folder: the spell-binder. */
export function BinderIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="8" y="6" width="44" height="52" rx="4" fill="#7a4a22" stroke="#2e1a0c" strokeWidth="3" />
      <rect x="8" y="6" width="9" height="52" rx="3" fill="#5a3416" stroke="#2e1a0c" strokeWidth="3" />
      <path d="M21 14h26M21 50h26" stroke="#b98a4e" strokeWidth="1.6" strokeDasharray="3 3" fill="none" />
      <rect x="44" y="26" width="14" height="12" rx="2" fill="#4a2a12" stroke="#2e1a0c" strokeWidth="2.5" />
      <circle cx="51" cy="32" r="2.6" fill="#e3b341" stroke="#7a5a10" strokeWidth="1" />
      <path d="M26 24c4-3 9-3 14 0M26 30c4-3 9-3 14 0" stroke="#c9a06a" strokeWidth="1.4" fill="none" />
      <path d="M12 12l6 4M13 44l5 6M24 8l3 2" stroke="#3a2210" strokeWidth="1" opacity=".6" />
    </svg>
  );
}

/**
 * The bag: a small, well-worn brown leather satchel on a shoulder strap with six slots in two rows of three. The last slot always holds the
 * spell-binder; the other five hold whatever the player carries. Opening it pauses the game (the screen that opens
 * it freezes the world).
 */
export function QuestBag({
  slots,
  spellCount,
  onBinder,
  onClose,
}: {
  /** The first five slots (null for an empty one). */
  slots: (ReactNode | null)[];
  spellCount: number;
  onBinder: () => void;
  onClose: () => void;
}) {
  const five = Array.from({ length: 5 }, (_, i) => slots[i] ?? null);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3" data-ocid="quest.bag">
      <div className="relative w-[300px] max-w-full">
        <svg viewBox="0 0 300 340" className="absolute inset-0 size-full drop-shadow-xl" aria-hidden="true">
          <defs>
            <filter id="bag-wear" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="4" result="n" />
              <feColorMatrix in="n" values="0 0 0 0 0.16  0 0 0 0 0.09  0 0 0 0 0.03  0 0 0 0.5 0" result="t" />
              <feComposite in="t" in2="SourceGraphic" operator="in" />
            </filter>
            <linearGradient id="bag-leather" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#8a5a2c" />
              <stop offset="0.55" stopColor="#6e4522" />
              <stop offset="1" stopColor="#56341a" />
            </linearGradient>
          </defs>
          {/* shoulder strap */}
          <path d="M40 120C20 20 280 20 260 120" fill="none" stroke="#2a190b" strokeWidth="16" strokeLinecap="round" />
          <path d="M40 120C20 24 280 24 260 120" fill="none" stroke="#7a4d26" strokeWidth="9" strokeLinecap="round" />
          <path d="M52 100C48 60 252 60 248 100" fill="none" stroke="#a9773f" strokeWidth="1.6" strokeDasharray="5 5" opacity=".7" />
          {/* body of the satchel */}
          <path d="M22 118h256c8 0 12 6 12 14l-6 178c0 14-8 22-22 22H38c-14 0-22-8-22-22l-6-178c0-8 4-14 12-14z" fill="url(#bag-leather)" stroke="#2a190b" strokeWidth="5" />
          <path d="M22 118h256c8 0 12 6 12 14l-6 178c0 14-8 22-22 22H38c-14 0-22-8-22-22l-6-178c0-8 4-14 12-14z" fill="#000" filter="url(#bag-wear)" opacity=".85" />
          {/* the flap, folded back over the top */}
          <path d="M14 126c0-14 24-22 136-22s136 8 136 22l-8 30c-40 10-216 10-256 0z" fill="#6a4020" stroke="#2a190b" strokeWidth="4" />
          <path d="M28 140c40 8 204 8 244 0" stroke="#c49a5e" strokeWidth="2" strokeDasharray="6 5" fill="none" />
          <rect x="136" y="134" width="28" height="38" rx="5" fill="#4a2a12" stroke="#2a190b" strokeWidth="3" />
          <rect x="143" y="146" width="14" height="10" rx="2" fill="#d8a832" stroke="#6a4a10" strokeWidth="1.5" />
          {/* stitching, scuffs and a patch */}
          <path d="M30 316h240" stroke="#c49a5e" strokeWidth="2" strokeDasharray="6 5" opacity=".8" />
          <path d="M34 200l12 10M252 240l14 8M70 292l10-6M258 178l6 12" stroke="#3a2210" strokeWidth="2" opacity=".55" />
          <path d="M236 284h34v26h-34z" fill="#4e5a3a" stroke="#2a190b" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        <div className="relative px-8 pb-10 pt-[186px]">
          <div className="grid grid-cols-3 grid-rows-2 gap-2" data-ocid="quest.bag.slots">
            {five.map((s, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed slots
                key={i}
                data-ocid={`quest.bag.slot.${i + 1}`}
                className="flex aspect-square items-center justify-center rounded-md border-2 border-[#2a190b] bg-[#3b2412]/85 shadow-inner"
              >
                {s}
              </div>
            ))}
            <button
              type="button"
              onClick={onBinder}
              aria-label={`Spell-binder, ${spellCount} ${spellCount === 1 ? "spell" : "spells"}`}
              data-ocid="quest.bag.binder"
              className="relative flex aspect-square items-center justify-center rounded-md border-2 border-[#e3b341] bg-[#3b2412]/85 shadow-inner hover:bg-[#4a2e16]"
            >
              <BinderIcon className="size-12" />
              <span className="absolute bottom-0.5 right-1 text-xs font-semibold text-[#f1dcae]">{spellCount}</span>
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the bag"
          data-ocid="quest.bag.close"
          className="absolute -right-1 -top-1 z-10 rounded-full border-2 border-[#c7a26a] bg-[#3b2412] px-3 py-1 text-sm text-[#f1dcae] hover:bg-[#4a2e16]"
        >
          Close
        </button>
      </div>
    </div>
  );
}
