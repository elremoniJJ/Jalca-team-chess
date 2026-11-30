import { describe, expect, it, vi } from "vitest";

// chess-logic imports PieceType/Team as runtime values from @/backend, which
// cannot resolve its own dependencies in jsdom; mock just the enums it needs.
vi.mock("@/backend", () => ({
  PieceType: {
    Bishop: "Bishop",
    King: "King",
    Pawn: "Pawn",
    Rook: "Rook",
    Knight: "Knight",
    Queen: "Queen",
    Paladin: "Paladin",
  },
  Team: { Black: "Black", White: "White" },
}));

import { getLegalMoves, isSquareAttacked } from "@/lib/chess-logic";

type P = { pieceType: string; color: string; summoned: boolean };
const sq = (file: string, rank: number) =>
  (rank - 1) * 8 + "abcdefgh".indexOf(file);
const piece = (pieceType: string, color: string): P => ({
  pieceType,
  color,
  summoned: false,
});

function boardWith(
  pieces: Array<[string, number, string, string]>,
): Array<P | null> {
  const board: Array<P | null> = Array(64).fill(null);
  for (const [file, rank, type, color] of pieces) {
    board[sq(file, rank)] = piece(type, color);
  }
  return board;
}

// Both kings far from the action so check rules never interfere.
const KINGS: Array<[string, number, string, string]> = [
  ["a", 1, "King", "White"],
  ["h", 8, "King", "Black"],
];

describe("Paladin movement (written, not executed)", () => {
  it("moves like a knight and like a bishop, never straight", () => {
    const board = boardWith([...KINGS, ["d", 4, "Paladin", "White"]]);
    const moves = new Set(getLegalMoves(board as never, sq("d", 4)));
    // Knight jumps.
    for (const t of ["e6", "f5", "f3", "e2", "c2", "b3", "b5", "c6"]) {
      expect(moves.has(sq(t[0], Number(t[1])))).toBe(true);
    }
    // Bishop slides.
    for (const t of ["e5", "f6", "g7", "c3", "e3", "c5", "b6"]) {
      expect(moves.has(sq(t[0], Number(t[1])))).toBe(true);
    }
    // Not like a rook or a king.
    for (const t of ["d5", "d6", "e4", "c4", "d3"]) {
      expect(moves.has(sq(t[0], Number(t[1])))).toBe(false);
    }
  });

  it("is blocked by its own pieces on a diagonal but still jumps", () => {
    const board = boardWith([
      ...KINGS,
      ["d", 4, "Paladin", "White"],
      ["e", 5, "Pawn", "White"],
    ]);
    const moves = new Set(getLegalMoves(board as never, sq("d", 4)));
    expect(moves.has(sq("e", 5))).toBe(false);
    expect(moves.has(sq("f", 6))).toBe(false);
    expect(moves.has(sq("e", 6))).toBe(true); // knight jump over the pawn
  });

  it("captures enemy pieces on both its knight and bishop squares", () => {
    const board = boardWith([
      ...KINGS,
      ["d", 4, "Paladin", "White"],
      ["f", 6, "Pawn", "Black"],
      ["e", 6, "Pawn", "Black"],
    ]);
    const moves = new Set(getLegalMoves(board as never, sq("d", 4)));
    expect(moves.has(sq("f", 6))).toBe(true);
    expect(moves.has(sq("e", 6))).toBe(true);
    expect(moves.has(sq("g", 7))).toBe(false); // behind the captured pawn
  });
});

describe("Paladin attacks (written, not executed)", () => {
  it("attacks like a knight and like a bishop", () => {
    const board = boardWith([...KINGS, ["d", 4, "Paladin", "White"]]);
    expect(isSquareAttacked(board as never, sq("e", 6), "White" as never)).toBe(
      true,
    );
    expect(isSquareAttacked(board as never, sq("g", 7), "White" as never)).toBe(
      true,
    );
    expect(isSquareAttacked(board as never, sq("d", 8), "White" as never)).toBe(
      false,
    );
  });

  it("a diagonal attack stops at the first piece in the way", () => {
    const board = boardWith([
      ...KINGS,
      ["d", 4, "Paladin", "White"],
      ["e", 5, "Pawn", "Black"],
    ]);
    expect(isSquareAttacked(board as never, sq("e", 5), "White" as never)).toBe(
      true,
    );
    expect(isSquareAttacked(board as never, sq("f", 6), "White" as never)).toBe(
      false,
    );
  });

  it("a Paladin gives check from a knight's distance", () => {
    const board = boardWith([
      ["a", 1, "King", "White"],
      ["e", 8, "King", "Black"],
      ["f", 6, "Paladin", "White"],
    ]);
    expect(isSquareAttacked(board as never, sq("e", 8), "White" as never)).toBe(
      true,
    );
  });
});
