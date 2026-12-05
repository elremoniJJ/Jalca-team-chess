import "./spell-banner.css";
import { type BurnAndPlayResult, SpellKind, Team } from "../backend";
import { spellTypeLevel } from "../lib/spell-type-level";
import { resolutionText, type BurnPlayToastEntry } from "./BurnPlayToast";

/*
 * SpellBanner — themed spell lettering shown over the middle of the board.
 *
 * Replaces the bottom-of-screen burn-and-play toast. Mounted inside the
 * board's `relative` wrapper so it is centred on the squares. It shows the
 * NEWEST burn only: a large headline (spell name and type) in a lettering
 * style that follows the chosen palette, plus a small plain line with the
 * team and the real result (spell value against shield, before and after,
 * or the Subao Ve / Legacy / Paladin wording). The CSS animation fades it
 * in and out three times and then leaves it invisible, so the pieces
 * underneath stay readable. The element is keyed by the burn id, so each
 * new burn restarts the animation. It never takes pointer events.
 */
interface SpellBannerProps {
  toasts: BurnPlayToastEntry[];
}

function headline(result: BurnAndPlayResult): string {
  const typeLine =
    result.kind === SpellKind.SubaoVe ? null : spellTypeLevel(result.spellName);
  return typeLine ? `${result.spellName} — ${typeLine}` : result.spellName;
}

export function SpellBanner({ toasts }: SpellBannerProps) {
  const latest = toasts.length > 0 ? toasts[toasts.length - 1] : null;
  if (!latest) return null;
  const { result } = latest;
  const team = result.team === Team.White ? "White" : "Black";
  return (
    <div
      key={latest.id}
      className="spell-banner"
      data-ocid="spell_banner"
      role="status"
      aria-live="polite"
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id="sb-flame" x="-10%" y="-30%" width="120%" height="160%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.02 0.08"
              numOctaves="2"
              seed="3"
            >
              <animate
                attributeName="baseFrequency"
                dur="1.2s"
                values="0.02 0.08;0.025 0.12;0.02 0.08"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="7" />
          </filter>
          <filter id="sb-wave" x="-10%" y="-30%" width="120%" height="160%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.01 0.06"
              numOctaves="1"
            >
              <animate
                attributeName="baseFrequency"
                dur="3s"
                values="0.01 0.06;0.015 0.09;0.01 0.06"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="5" />
          </filter>
          <filter id="sb-ghost" x="-10%" y="-30%" width="120%" height="160%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.015 0.03"
              numOctaves="2"
            >
              <animate
                attributeName="baseFrequency"
                dur="4s"
                values="0.015 0.03;0.02 0.05;0.015 0.03"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="6" />
          </filter>
        </defs>
      </svg>
      <div className="spell-banner-scrim" />
      <span className="spell-banner-title">{headline(result)}</span>
      <span className="spell-banner-sub">
        {team} · {resolutionText(result)}
      </span>
    </div>
  );
}
