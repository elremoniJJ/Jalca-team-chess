import "./move-trail.css";

/*
 * MoveTrail — a themed line from the start square to the destination square
 * of the last move, so it is clear what was played. It is an SVG laid over the
 * board (same box as the grid, pointer-events none). The line is trimmed a
 * little at both ends so it never covers the piece standing on the
 * destination. It draws itself in about a second and stays until the next
 * move. Every palette's layers are rendered; CSS shows only the layers for
 * the active palette (move-trail.css), so no theme state is needed here.
 */
interface MoveTrailProps {
  from: number;
  to: number;
  flipped: boolean;
  sizePx: number;
}

function centre(sq: number, flipped: boolean): [number, number] {
  const rank = Math.floor(sq / 8);
  const file = sq % 8;
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  return [col + 0.5, row + 0.5];
}

const DRAW = {
  strokeDasharray: 1,
  strokeDashoffset: 1,
} as const;

function Draw({ dur = "1s" }: { dur?: string }) {
  return (
    <animate
      attributeName="stroke-dashoffset"
      from="1"
      to="0"
      dur={dur}
      fill="freeze"
      begin="0s"
    />
  );
}

export function MoveTrail({ from, to, flipped, sizePx }: MoveTrailProps) {
  const [ax, ay] = centre(from, flipped);
  const [bx, by] = centre(to, flipped);
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len === 0 || sizePx <= 0) return null;
  const trim = Math.min(0.34, len * 0.25);
  const x1 = ax + (dx / len) * trim;
  const y1 = ay + (dy / len) * trim;
  const x2 = bx - (dx / len) * trim;
  const y2 = by - (dy / len) * trim;
  const L = { x1, y1, x2, y2, pathLength: 1 } as const;
  const path = `M${x1} ${y1} L${x2} ${y2}`;
  const embers = (color: string, r: number, n: number) =>
    Array.from({ length: n }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: fixed list
      <circle key={i} r={r} fill={color} opacity="0">
        <animateMotion
          dur={`${1 + i * 0.25}s`}
          begin={`${0.2 + i * 0.18}s`}
          repeatCount="indefinite"
          path={path}
        />
        <animate
          attributeName="opacity"
          values="0;1;0"
          dur={`${1 + i * 0.25}s`}
          begin={`${0.2 + i * 0.18}s`}
          repeatCount="indefinite"
        />
      </circle>
    ));

  return (
    <svg
      className="move-trail"
      viewBox="0 0 8 8"
      preserveAspectRatio="none"
      style={{ width: sizePx, height: sizePx }}
      aria-hidden="true"
      data-ocid="chess.move_trail"
    >
      <defs>
        <filter id="mt-fire" filterUnits="userSpaceOnUse" x="0" y="0" width="8" height="8">
          <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2">
            <animate attributeName="baseFrequency" dur=".8s" values=".5;.7;.5" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale=".28" />
        </filter>
        <filter id="mt-wave" filterUnits="userSpaceOnUse" x="0" y="0" width="8" height="8">
          <feTurbulence type="turbulence" baseFrequency=".3" numOctaves="1">
            <animate attributeName="baseFrequency" dur="2.5s" values=".3;.45;.3" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale=".22" />
        </filter>
        <filter id="mt-blur" filterUnits="userSpaceOnUse" x="0" y="0" width="8" height="8">
          <feGaussianBlur stdDeviation=".12" />
        </filter>
        <filter id="mt-blur2" filterUnits="userSpaceOnUse" x="0" y="0" width="8" height="8">
          <feGaussianBlur stdDeviation=".22" />
        </filter>
        <marker id="mt-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#222" />
        </marker>
      </defs>

      <g className="mt mt-light">
        <line {...L} {...DRAW} stroke="#222" strokeWidth=".07" strokeLinecap="round" markerEnd="url(#mt-arrow)">
          <Draw />
        </line>
        <circle cx={x1} cy={y1} r=".09" fill="#222" />
      </g>

      <g className="mt mt-dark">
        <line {...L} {...DRAW} stroke="#cfe6ff" strokeOpacity=".5" strokeWidth=".3" filter="url(#mt-blur2)">
          <Draw />
        </line>
        <line {...L} {...DRAW} stroke="#eaf4ff" strokeOpacity=".75" strokeWidth=".07" filter="url(#mt-wave)">
          <Draw />
        </line>
        {embers("#dff", 0.04, 4)}
      </g>

      <g className="mt mt-neon">
        <line {...L} {...DRAW} stroke="#ff2bd6" strokeWidth=".3" filter="url(#mt-blur2)">
          <Draw />
        </line>
        <line {...L} {...DRAW} stroke="#0ff" strokeWidth=".12" filter="url(#mt-blur)">
          <Draw />
        </line>
        <line {...L} {...DRAW} stroke="#fff" strokeWidth=".05">
          <Draw />
        </line>
      </g>

      <g className="mt mt-fire">
        <line {...L} {...DRAW} stroke="#ff4a0a" strokeOpacity=".7" strokeWidth=".38" filter="url(#mt-blur2)">
          <Draw />
        </line>
        <line {...L} {...DRAW} stroke="#ff8a1a" strokeWidth=".2" filter="url(#mt-fire)">
          <Draw />
        </line>
        <line {...L} {...DRAW} stroke="#ffe27a" strokeWidth=".07" filter="url(#mt-fire)">
          <Draw />
        </line>
        {embers("#ffb347", 0.05, 6)}
      </g>

      <g className="mt mt-water">
        <line {...L} {...DRAW} stroke="#2a8cff" strokeOpacity=".55" strokeWidth=".34" strokeLinecap="round" filter="url(#mt-wave)">
          <Draw />
        </line>
        <line {...L} stroke="#bfe6ff" strokeWidth=".07" strokeDasharray=".05 .08" strokeLinecap="round" filter="url(#mt-wave)">
          <animate attributeName="stroke-dashoffset" from="0" to="-.26" dur=".7s" repeatCount="indefinite" />
        </line>
        <circle cx={bx} cy={by} r=".1" fill="none" stroke="#bfe6ff" strokeWidth=".03">
          <animate attributeName="r" values=".1;.5" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values=".9;0" dur="1.6s" repeatCount="indefinite" />
        </circle>
      </g>

      <g className="mt mt-bubble">
        <line {...L} stroke="#ff9fc8" strokeWidth=".16" strokeLinecap="round" strokeDasharray=".001 .2" strokeDashoffset="1">
          <animate attributeName="stroke-dashoffset" from="1" to="0" dur="1s" fill="freeze" />
        </line>
        <line {...L} stroke="#b6f0cf" strokeWidth=".07" strokeLinecap="round" strokeDasharray=".001 .2" strokeDashoffset="-.1">
          <animate attributeName="stroke-dashoffset" from=".9" to="-.1" dur="1s" fill="freeze" />
        </line>
        {embers("#fff", 0.06, 4)}
      </g>
    </svg>
  );
}
