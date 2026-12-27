import { pincerSvg } from "../lib/quest/boss/crab-fx";
import "./crab-fx.css";

/** Two crabs clamping the piece on this square. `turns` (3, 2, 1) is how long the clamp has left: it starts high on the piece and slips down to the base. */
export function PincerCrabs({ turns }: { turns: number }) {
  const level = (Math.max(1, Math.min(3, Math.round(turns))) as 1 | 2 | 3);
  return (
    <>
      <span
        key={level}
        className="pincer-fx"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: pincerSvg(level) }}
      />
      <span className="pincer-badge" aria-hidden="true">{turns}</span>
    </>
  );
}
