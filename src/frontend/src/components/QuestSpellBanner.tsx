import "./spell-banner.css";
import { spellTypeLevel } from "../lib/spell-type-level";

/** Spell lettering over the Quest chessboard, as in the battle arena. */
export interface QuestBanner {
  id: number;
  name: string;
  sub: string;
}

export function QuestSpellBanner({ banner }: { banner: QuestBanner | null }) {
  if (!banner) return null;
  const typeLine = spellTypeLevel(banner.name);
  return (
    <div
      key={banner.id}
      className="spell-banner"
      data-ocid="quest.spell_banner"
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
      <span className="spell-banner-title">
        {typeLine ? `${banner.name} — ${typeLine}` : banner.name}
      </span>
      <span className="spell-banner-sub">{banner.sub}</span>
    </div>
  );
}
