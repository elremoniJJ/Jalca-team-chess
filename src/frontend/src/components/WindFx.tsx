import type { CSSProperties, ReactElement } from "react";
import { tidalWaveSvg } from "../lib/quest/boss/crab-fx";
import "./crab-fx.css";

/**
 * Board effects for the eight Hex wind spells, drawn over the chessboard grid.
 *  - Zotu / Zomantu / Conbaotu (Benfy from the right, Benchai from the left):
 *    white gust streaks sweep across the ranks the wind blows through.
 *  - Luc Swhy: a grey funnel of spinning rings crosses the middle of the board.
 *  - Vet Dolin Sao Moc: a red storm spot swells over the board and spins.
 * The pieces themselves are lit on the squares they landed on by the board's
 * usual spell effect.
 */

/** Ranks (1..8, from White's side) each wind blows through, and its strength. */
const WIND_RANKS: Record<string, { ranks: number[]; strength: 1 | 2 | 3 }> = {
  "Zotu Benfy": { ranks: [4, 5], strength: 1 },
  "Zoto Benchai": { ranks: [4, 5], strength: 1 },
  "Zomantu Benfy": { ranks: [3, 4, 5, 6], strength: 2 },
  "Zomantu Benchai": { ranks: [3, 4, 5, 6], strength: 2 },
  "Conbaotu Benfy": { ranks: [2, 3, 4, 5, 6, 7], strength: 3 },
  "Conbaotu Benchai": { ranks: [2, 3, 4, 5, 6, 7], strength: 3 },
  "Tidal wave": { ranks: [2, 3, 4, 5, 6], strength: 3 },
};

export const WIND_FX_NAMES = [
  ...Object.keys(WIND_RANKS),
  "Luc Swhy",
  "Vet Dolin Sao Moc",
];

export function isWindFxSpell(name: string): boolean {
  return WIND_FX_NAMES.includes(name);
}

interface WindFxProps {
  spellName: string;
  /** True when Black cast the spell (Black's left and right are swapped). */
  casterIsBlack: boolean;
  /** True when the board is shown from Black's side. */
  flipped: boolean;
  /** Tidal wave: each piece that was washed, as [from, to] squares. */
  moves?: [number, number][];
}

function Gust({ top, delay, dir, strong }: { top: number; delay: number; dir: 1 | -1; strong: boolean }) {
  const style = {
    top: `${top}%`,
    "--wd": `${delay}s`,
    "--wx": dir === 1 ? "130%" : "-130%",
    "--wx0": dir === 1 ? "-130%" : "130%",
  } as CSSProperties;
  return (
    <svg
      className={`wind-gust${strong ? " wind-gust-strong" : ""}`}
      style={style}
      viewBox="0 0 200 20"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g transform={dir === 1 ? undefined : "translate(200 0) scale(-1 1)"}>
        <path d="M0 10 C30 2 60 18 100 10 S160 4 182 10 q12 4 6 -4 q-6 -8 -14 -1" />
      </g>
    </svg>
  );
}

/**
 * The Crab-man's Tidal wave: real seawater, not gusts. The water shows only on the squares the spell
 * affects: for each piece it washed, a lane of sea along the squares it slid across, with a foaming crest
 * rolling the same way the piece went.
 */
function TidalWave({ moves, flipped }: { moves?: [number, number][]; flipped: boolean }) {
  const colOf = (sq: number) => (flipped ? 7 - (sq & 7) : sq & 7);
  const rowOf = (sq: number) => (flipped ? sq >> 3 : 7 - (sq >> 3));
  // With no list of moves (should not happen), fall back to the ranks the wave can reach.
  const lanes: { from: number; to: number }[] =
    moves && moves.length > 0
      ? moves.map(([from, to]) => ({ from, to }))
      : [1, 2, 3, 4, 5].map((r) => ({ from: r * 8, to: r * 8 + 7 }));
  return (
    <div className="tidal-fx" aria-hidden="true">
      {lanes.map((l, i) => {
        const c0 = colOf(l.from);
        const c1 = colOf(l.to);
        const left = Math.min(c0, c1);
        const right = Math.max(c0, c1);
        const dir = c1 >= c0 ? 1 : -1;
        const style = {
          left: `${left * 12.5}%`,
          width: `${(right - left + 1) * 12.5}%`,
          top: `${rowOf(l.to) * 12.5}%`,
          height: "12.5%",
          "--ld": `${(i % 4) * 0.12}s`,
        } as CSSProperties;
        const drops: ReactElement[] = [];
        for (let k = 0; k < 6; k++) {
          const dstyle = {
            "--x": `${8 + ((k * 37 + i * 11) % 84)}%`,
            "--y": `${20 + ((k * 29) % 50)}%`,
            "--d": `${0.25 + k * 0.22}s`,
            "--dx": `${(k % 2 ? 1 : -1) * (4 + (k % 3) * 3)}px`,
            "--dy": `${-8 - (k % 3) * 5}px`,
          } as CSSProperties;
          drops.push(<span key={k} className="tidal-drop" style={dstyle} />);
        }
        return (
          <div key={i} className="tidal-lane" style={style}>
            <div className="tidal-flip" style={dir === -1 ? { transform: "scaleX(-1)" } : undefined}>
              <div className="tidal-wave" dangerouslySetInnerHTML={{ __html: tidalWaveSvg() }} />
              {drops}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function WindFx({ spellName, casterIsBlack, flipped, moves }: WindFxProps) {
  if (spellName === "Tidal wave") return <TidalWave moves={moves} flipped={flipped} />;
  const wind = WIND_RANKS[spellName];
  if (wind) {
    // Benfy blows from the caster's right to the caster's left. For White that
    // is towards the a-file; Black is seated opposite, so it is reversed.
    const fromRight = spellName.endsWith("Benfy") || spellName === "Tidal wave";
    const towardsA = casterIsBlack ? !fromRight : fromRight;
    // On a board shown from White's side the a-file is on the left.
    const visualDir: 1 | -1 = towardsA === !flipped ? -1 : 1;
    const gusts: ReactElement[] = [];
    let k = 0;
    for (const rank of wind.ranks) {
      // Rank 1 is at the bottom of an unflipped board, at the top when flipped.
      const rowFromTop = flipped ? rank - 1 : 8 - rank;
      for (let g = 0; g < wind.strength + 1; g++) {
        gusts.push(
          <Gust
            key={`${rank}-${g}`}
            top={rowFromTop * 12.5 + 1.5 + g * (9 / (wind.strength + 1))}
            delay={(k++ % 5) * 0.09 + g * 0.12}
            dir={visualDir}
            strong={wind.strength === 3}
          />,
        );
      }
    }
    return (
      <div className="wind-fx absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
        <div className="wind-tint" />
        {gusts}
      </div>
    );
  }
  if (spellName === "Luc Swhy") {
    return (
      <div className="wind-fx absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
        <div className="tornado-tint" />
        <svg className="tornado-funnel" viewBox="0 0 100 100" preserveAspectRatio="none">
          {[0, 1, 2, 3, 4, 5, 6].map((n) => (
            <ellipse
              key={n}
              className="tornado-ring"
              cx={50}
              cy={14 + n * 12}
              rx={42 - n * 5.2}
              ry={4.5 - n * 0.35}
              style={{ "--td": `${n * 0.07}s` } as CSSProperties}
            />
          ))}
        </svg>
        <svg className="tornado-spin" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 50 m0 -4 a4 4 0 1 1 -4 4 a10 10 0 1 1 10 10 a18 18 0 1 1 -18 -18 a28 28 0 1 1 28 28 a40 40 0 1 1 -40 -40" />
        </svg>
      </div>
    );
  }
  if (spellName === "Vet Dolin Sao Moc") {
    return (
      <div className="wind-fx absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
        <div className="redspot-wash" />
        <div className="redspot-eye" />
        <svg className="redspot-swirl" viewBox="0 0 100 100">
          <path d="M50 50 m0 -3 a3 3 0 1 1 -3 3 a8 8 0 1 1 8 8 a15 15 0 1 1 -15 -15 a24 24 0 1 1 24 24 a34 34 0 1 1 -34 -34 a46 46 0 1 1 46 46" />
        </svg>
      </div>
    );
  }
  return null;
}
