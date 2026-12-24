/**
 * Hit points as little drawn hearts. The "♥" character is turned into a coloured emoji heart by many phones, which
 * ignores the text colour: a lost heart then still looked red and full. These are drawn shapes, so a lost heart is
 * always plainly grey and empty.
 */
export function Heart({ on, full = "#f87171" }: { on: boolean; full?: string }) {
  return (
    <svg viewBox="0 0 16 14" width="1em" height="0.875em" aria-hidden="true" className="inline-block shrink-0 align-[-0.1em]" shapeRendering="crispEdges">
      <path
        d="M2 1h4v1h1v1h2V2h1V1h4v1h1v5h-1v1h-1v1h-1v1h-1v1h-1v1H7v-1H6v-1H5V9H4V8H3V7H2z"
        fill={on ? full : "rgba(255,255,255,0.14)"}
        stroke={on ? "none" : "rgba(255,255,255,0.35)"}
        strokeWidth="1"
      />
    </svg>
  );
}

export function HeartRow({ hp, max, full, className = "" }: { hp: number; max: number; full?: string; className?: string }) {
  const n = Math.max(0, Math.min(max, Math.round(hp)));
  return (
    <span className={`inline-flex items-center gap-0.5 text-base leading-none ${className}`}>
      {Array.from({ length: max }, (_, i) => (
        <Heart key={i} on={i < n} full={full} />
      ))}
    </span>
  );
}
