import type { ReactNode } from "react";
import { BOT_TIERS, bestTierBeaten, parseBotName } from "../lib/bot-tiers";

/**
 * The twelve Jalca bot icons: one identity icon per bot, and one "slain" icon
 * for a player who has delivered checkmate to that bot. The slot order matches
 * the backend rotation (0 unchained, 1 Sir, 2 Juggernaut, 3 Saint, 4 Lady,
 * 5 Peon). Icons use the surrounding text colour; only the spark is gold.
 */

export type BotKey = "unchained" | "knight" | "rook" | "bishop" | "queen" | "pawn";

export const BOT_SLOTS: { key: BotKey; name: string }[] = [
  { key: "unchained", name: "Jalca unchained" },
  { key: "knight", name: "Sir Jalca" },
  { key: "rook", name: "Juggernaut Jalca" },
  { key: "bishop", name: "Saint Jalca" },
  { key: "queen", name: "Lady Jalca" },
  { key: "pawn", name: "Peon Jalca" },
];

const IDENTITY: Record<BotKey, ReactNode> = {
  unchained: <><g fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><rect x="3.5" y="14" width="14" height="8" rx="4" transform="rotate(-24 10.5 18)"/><rect x="13.5" y="10" width="14" height="8" rx="4" transform="rotate(24 20.5 14)" strokeDasharray="29 8.1" strokeDashoffset="-4"/></g><path d="M26 21.4L27.008 23.992L29.6 25L27.008 26.008L26 28.6L24.992 26.008L22.4 25L24.992 23.992Z" fill="var(--spark,#d99a00)"/></>,
  knight: <><mask id="m_knight_b"><rect width="32" height="32" fill="#fff"/><circle cx="17.2" cy="11.6" r="1.25" fill="#000"/></mask><g fill="currentColor" mask="url(#m_knight_b)"><path d="M22.5 28H9.5C9.5 22.5 11 19 14 16.5C12.5 16.2 11 16.6 9.5 18L7 16C8.6 12.6 11.2 10 14.4 8.2L15 4.8L18 7C22.4 8.2 25.2 12 24.8 18C24.6 21.4 23.6 24.6 22.5 28Z"/></g><path d="M26 2L27.12 4.88L30 6L27.12 7.12L26 10L24.88 7.12L22 6L24.88 4.88Z" fill="var(--spark,#d99a00)"/></>,
  rook: <><g fill="currentColor"><path d="M8.5 5H12V8H14.5V5H17.5V8H20V5H23.5V12H8.5Z"/><path d="M10.5 12H21.5L22 22H10Z"/><rect x="7.5" y="22" width="17" height="3" rx="1.2"/><rect x="6.5" y="25" width="19" height="3" rx="1.2"/></g><path d="M26 2L27.12 4.88L30 6L27.12 7.12L26 10L24.88 7.12L22 6L24.88 4.88Z" fill="var(--spark,#d99a00)"/></>,
  bishop: <><mask id="m_bishop_b"><rect width="32" height="32" fill="#fff"/><path d="M13.4 10.8L18.6 14.4" stroke="#000" strokeWidth="1.5" strokeLinecap="round"/></mask><g fill="currentColor" mask="url(#m_bishop_b)"><path d="M16 4C20.6 7.4 21.6 11.6 19.6 14.6C18.9 15.6 17.5 16 16 16C14.5 16 13.1 15.6 12.4 14.6C10.4 11.6 11.4 7.4 16 4Z"/><rect x="11" y="16.2" width="10" height="2.4" rx="1.2"/><path d="M13 18.6C13 21 12 23 10.5 25.2H21.5C20 23 19 21 19 18.6Z"/><rect x="8" y="25.2" width="16" height="2.8" rx="1.4"/></g><path d="M26 2L27.12 4.88L30 6L27.12 7.12L26 10L24.88 7.12L22 6L24.88 4.88Z" fill="var(--spark,#d99a00)"/></>,
  queen: <><g fill="currentColor"><path d="M7 11L10.5 21L11.5 10L14.5 20L16 8.5L17.5 20L20.5 10L21.5 21L25 11L23.6 24.4H8.4Z"/><circle cx="7" cy="9.3" r="1.7"/><circle cx="11.5" cy="8.2" r="1.7"/><circle cx="16" cy="6.6" r="1.7"/><circle cx="20.5" cy="8.2" r="1.7"/><circle cx="25" cy="9.3" r="1.7"/><rect x="8" y="24.4" width="16" height="3.6" rx="1.6"/></g><path d="M26 2L27.12 4.88L30 6L27.12 7.12L26 10L24.88 7.12L22 6L24.88 4.88Z" fill="var(--spark,#d99a00)"/></>,
  pawn: <><g fill="currentColor"><circle cx="16" cy="9.5" r="4.2"/><rect x="11.5" y="14" width="9" height="2.4" rx="1.2"/><path d="M13 16.4C13 20 11 22 9.5 25H22.5C21 22 19 20 19 16.4Z"/><rect x="8" y="25" width="16" height="3" rx="1.5"/></g><path d="M26 2L27.12 4.88L30 6L27.12 7.12L26 10L24.88 7.12L22 6L24.88 4.88Z" fill="var(--spark,#d99a00)"/></>,
};

const SLAIN: Record<BotKey, ReactNode> = {
  unchained: <><line x1="2" y1="29" x2="30" y2="29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55"/><g fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><rect x="2.5" y="19" width="12" height="7" rx="3.5" transform="rotate(-8 8.5 22.5)" strokeDasharray="24 7" strokeDashoffset="-3"/><rect x="17" y="21" width="12" height="7" rx="3.5" transform="rotate(10 23 24.5)" strokeDasharray="24 7" strokeDashoffset="4"/></g><path d="M16 6L17.12 8.879999999999999L20 10L17.12 11.120000000000001L16 14L14.879999999999999 11.120000000000001L12 10L14.879999999999999 8.879999999999999Z" fill="var(--spark,#d99a00)"/></>,
  knight: <><line x1="2" y1="29" x2="30" y2="29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55"/><g transform="translate(0 37) rotate(-90)"><mask id="m_knight_s"><rect width="32" height="32" fill="#fff"/><circle cx="17.2" cy="11.6" r="1.25" fill="#000"/></mask><g fill="currentColor" mask="url(#m_knight_s)"><path d="M22.5 28H9.5C9.5 22.5 11 19 14 16.5C12.5 16.2 11 16.6 9.5 18L7 16C8.6 12.6 11.2 10 14.4 8.2L15 4.8L18 7C22.4 8.2 25.2 12 24.8 18C24.6 21.4 23.6 24.6 22.5 28Z"/></g></g><path d="M16 4.1L16.952 6.548L19.4 7.5L16.952 8.452L16 10.9L15.048 8.452L12.6 7.5L15.048 6.548Z" fill="var(--spark,#d99a00)"/></>,
  rook: <><line x1="2" y1="29" x2="30" y2="29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55"/><g transform="translate(0 37) rotate(-90)"><g fill="currentColor"><path d="M8.5 5H12V8H14.5V5H17.5V8H20V5H23.5V12H8.5Z"/><path d="M10.5 12H21.5L22 22H10Z"/><rect x="7.5" y="22" width="17" height="3" rx="1.2"/><rect x="6.5" y="25" width="19" height="3" rx="1.2"/></g></g><path d="M16 4.1L16.952 6.548L19.4 7.5L16.952 8.452L16 10.9L15.048 8.452L12.6 7.5L15.048 6.548Z" fill="var(--spark,#d99a00)"/></>,
  bishop: <><line x1="2" y1="29" x2="30" y2="29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55"/><g transform="translate(0 37) rotate(-90)"><mask id="m_bishop_s"><rect width="32" height="32" fill="#fff"/><path d="M13.4 10.8L18.6 14.4" stroke="#000" strokeWidth="1.5" strokeLinecap="round"/></mask><g fill="currentColor" mask="url(#m_bishop_s)"><path d="M16 4C20.6 7.4 21.6 11.6 19.6 14.6C18.9 15.6 17.5 16 16 16C14.5 16 13.1 15.6 12.4 14.6C10.4 11.6 11.4 7.4 16 4Z"/><rect x="11" y="16.2" width="10" height="2.4" rx="1.2"/><path d="M13 18.6C13 21 12 23 10.5 25.2H21.5C20 23 19 21 19 18.6Z"/><rect x="8" y="25.2" width="16" height="2.8" rx="1.4"/></g></g><path d="M16 4.1L16.952 6.548L19.4 7.5L16.952 8.452L16 10.9L15.048 8.452L12.6 7.5L15.048 6.548Z" fill="var(--spark,#d99a00)"/></>,
  queen: <><line x1="2" y1="29" x2="30" y2="29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55"/><g transform="translate(0 37) rotate(-90)"><g fill="currentColor"><path d="M7 11L10.5 21L11.5 10L14.5 20L16 8.5L17.5 20L20.5 10L21.5 21L25 11L23.6 24.4H8.4Z"/><circle cx="7" cy="9.3" r="1.7"/><circle cx="11.5" cy="8.2" r="1.7"/><circle cx="16" cy="6.6" r="1.7"/><circle cx="20.5" cy="8.2" r="1.7"/><circle cx="25" cy="9.3" r="1.7"/><rect x="8" y="24.4" width="16" height="3.6" rx="1.6"/></g></g><path d="M16 4.1L16.952 6.548L19.4 7.5L16.952 8.452L16 10.9L15.048 8.452L12.6 7.5L15.048 6.548Z" fill="var(--spark,#d99a00)"/></>,
  pawn: <><line x1="2" y1="29" x2="30" y2="29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55"/><g transform="translate(0 37) rotate(-90)"><g fill="currentColor"><circle cx="16" cy="9.5" r="4.2"/><rect x="11.5" y="14" width="9" height="2.4" rx="1.2"/><path d="M13 16.4C13 20 11 22 9.5 25H22.5C21 22 19 20 19 16.4Z"/><rect x="8" y="25" width="16" height="3" rx="1.5"/></g></g><path d="M16 4.1L16.952 6.548L19.4 7.5L16.952 8.452L16 10.9L15.048 8.452L12.6 7.5L15.048 6.548Z" fill="var(--spark,#d99a00)"/></>,
};

/** The slot (0..5) of a bot by its display name, or -1 when it is not one. */
export function botSlotForName(name: string): number {
  const parts = parseBotName(name);
  return parts ? parts.persona : BOT_SLOTS.findIndex((b) => b.name === name);
}

export function BotIcon({
  slot,
  slain = false,
  className = "size-4",
}: { slot: number; slain?: boolean; className?: string }) {
  const bot = BOT_SLOTS[slot];
  if (!bot) return null;
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label={slain ? `Checkmated ${bot.name}` : bot.name}
    >
      {slain ? SLAIN[bot.key] : IDENTITY[bot.key]}
    </svg>
  );
}

/** The slain icons a player has earned: one per Jalca checkmated, with a small
 * letter for the highest level beaten (E, T, C or N). */
export function SlainIcons({ counts }: { counts: number[] | undefined }) {
  if (!counts) return null;
  const best = bestTierBeaten(counts);
  const earned = best
    .map((tier, slot) => ({ tier, slot }))
    .filter((x) => x.tier >= 0 && BOT_SLOTS[x.slot]);
  if (earned.length === 0) return null;
  return (
    <span className="flex shrink-0 items-center gap-0.5" data-ocid="player_list.slain_icons">
      {earned.map(({ tier, slot }) => {
        const total = counts.reduce((sum, n, i) => (i % 6 === slot ? sum + n : sum), 0);
        return (
          <span
            key={slot}
            className="flex items-end text-accent-foreground/80"
            title={`Checkmated ${BOT_SLOTS[slot].name} (best: ${BOT_TIERS[tier].name})${total > 1 ? ` x${total}` : ""}`}
          >
            <BotIcon slot={slot} slain className="size-4" />
            <span className="text-[9px] font-bold leading-none">{BOT_TIERS[tier].short}</span>
          </span>
        );
      })}
    </span>
  );
}
