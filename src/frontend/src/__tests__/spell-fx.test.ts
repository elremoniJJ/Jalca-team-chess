import { describe, expect, it } from "vitest";
import {
  classifyBoardChange,
  revivedSquares,
  summonedSquares,
  type FxPiece,
} from "../lib/spell-fx";

const P = (t: string, c: string, summoned = false, revived = false): FxPiece => ({
  pieceType: t,
  color: c,
  summoned,
  revived,
});
const empty = (): Array<FxPiece | null> => Array(64).fill(null);

describe("spell-fx board diff", () => {
  it("reports a removed piece as vanished", () => {
    const a = empty();
    const b = empty();
    a[10] = P("Pawn", "Black");
    const c = classifyBoardChange(a, b);
    expect(c.vanished.map((v) => v.square)).toEqual([10]);
    expect(c.appeared).toEqual([]);
  });

  it("treats a summoned piece arriving on an empty square as a summon", () => {
    const a = empty();
    const b = empty();
    b[20] = P("Knight", "White", true);
    const c = classifyBoardChange(a, b);
    expect(summonedSquares(b, c)).toEqual([20]);
  });

  it("does not treat a summoned piece that walked as a summon", () => {
    const a = empty();
    const b = empty();
    a[20] = P("Knight", "White", true);
    b[37] = P("Knight", "White", true);
    const c = classifyBoardChange(a, b);
    expect(summonedSquares(b, c)).toEqual([]);
  });

  it("ignores an ordinary piece moving", () => {
    const a = empty();
    const b = empty();
    a[12] = P("Pawn", "White");
    b[28] = P("Pawn", "White");
    const c = classifyBoardChange(a, b);
    expect(summonedSquares(b, c)).toEqual([]);
    expect(revivedSquares(a, b, c)).toEqual([]);
  });

  it("flags a revived piece", () => {
    const a = empty();
    const b = empty();
    b[5] = P("Bishop", "Black", false, true);
    const c = classifyBoardChange(a, b);
    expect(revivedSquares(a, b, c)).toEqual([5]);
  });
});
