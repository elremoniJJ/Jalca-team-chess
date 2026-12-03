import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Cover for the summoned-piece glow.
 *
 * The accepted request gives a piece placed by a summon spell (Thayma, Hipsy
 * Titam, Lazarus, Cuoclot Sac Wonmuc Rook, Anne Boleyn) a permanent yellow
 * drop-shadow glow, distinguishing it from every other piece. The backend
 * marks such a piece with `summoned = true`; the Chessboard's single-piece
 * render adds `piece-glow-summoned` when that marker is set.
 *
 * What this file covers, through the real Chessboard component:
 *   - a summoned piece renders with the yellow `piece-glow-summoned` class in
 *     addition to its color glow;
 *   - an ordinary piece of the SAME type does not glow, so the marker never
 *     bleeds onto a sibling;
 *   - the glow lives on the piece's own square span, so it follows the piece
 *     when the board changes (the piece moves) and leaves the old square;
 *   - a captured summoned piece (absent from the board) leaves no glow;
 *   - a promoted piece (summoned = false) never glows, even though a summon
 *     spell may have been cast earlier in the game;
 *   - a fresh game board (all pieces summoned = false) has no glow anywhere.
 *
 * The backend actor is not involved: this is component/integration coverage of
 * the frontend's rendering, not real backend behavior. The real summon path is
 * exercised by the PocketIC lane when it runs. See episode.coverageLimits.
 */

// The Chessboard imports PieceType/Team as runtime values from @/backend, which
// transitively pulls in @caffeineai/object-storage and @caffeineai/core-
// infrastructure. Those packages fail to resolve their own submodules in the
// jsdom test environment (a pre-existing dependency issue), so mock the backend
// module with the enum values the board needs. The render under test is pure
// frontend rendering and never touches the actor.
vi.mock("@/backend", () => ({
  PieceType: {
    Bishop: "Bishop",
    King: "King",
    Pawn: "Pawn",
    Rook: "Rook",
    Knight: "Knight",
    Queen: "Queen",
  },
  BallsColourFamily: {
    Sandy: "Sandy",
    Cloudy: "Cloudy",
    Grassy: "Grassy",
    Fiery: "Fiery",
    Wooden: "Wooden",
  },
  OpponentBoardImage: { Hairy: "Hairy", Veiny: "Veiny", Shiny: "Shiny" },
  Team: { Black: "Black", White: "White" },
  WalletSource: { typed: "typed", none: "none", oisy: "oisy" },
  SpellKind: {
    Balls: "Balls",
    Major: "Major",
    Minor: "Minor",
    SubaoVe: "SubaoVe",
  },
  SpellResolutionOutcome: {
    fired: "fired",
    cancelled: "cancelled",
    legacy: "legacy",
  },
}));

// AdvicePopup -> lib/backend-actor imports createActorWithConfig from
// @caffeineai/core-infrastructure, which also fails to resolve its own
// submodules in jsdom. The board rendering under test never calls the actor.
vi.mock("@caffeineai/core-infrastructure", () => ({
  createActorWithConfig: vi.fn(),
}));

import {
  type BurnAndPlayResult,
  type Piece,
  type PieceType,
  type PlayerInfo,
  SpellKind,
  SpellResolutionOutcome,
  Team,
  WalletSource,
} from "@/backend";
import { Chessboard } from "@/components/Chessboard";

const EMPTY_BOARD: Array<Piece | null> = Array.from({ length: 64 }, () => null);

const WHITE_PLAYER: PlayerInfo = {
  principal: "player-1",
  username: "Ada",
  team: Team.White,
  walletSource: WalletSource.none,
  isMoveMaker: false,
  isFresh: false,
  isInactive: false,
  isBot: false,
};

function piece(pieceType: PieceType, color: Team, summoned = false): Piece {
  return { pieceType, color, summoned };
}

function renderBoard(board: Array<Piece | null>) {
  return render(
    <Chessboard
      board={board}
      turn={Team.White}
      moveMaker="maker-1"
      currentPlayer={WHITE_PLAYER}
      onMove={() => {}}
      orientation={Team.White}
      selectedSquareProp={null}
      destinationSquareProp={null}
      pendingPromotionPieceProp={null}
    />,
  );
}

const FILE_LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h"];

function squareToName(square: number): string {
  return `${FILE_LETTERS[square % 8]}${Math.floor(square / 8) + 1}`;
}

/** The single-piece wrapper span inside a square button. It is the only
 * element carrying a `piece-glow-*` class inside the grid. */
function pieceGlowSpan(square: number): HTMLElement | null {
  const button = screen.getByRole("button", {
    name: new RegExp(`Square ${squareToName(square)}`),
  });
  return button.querySelector<HTMLElement>(
    ".piece-glow-white, .piece-glow-black",
  );
}

/** Every element in the rendered board carrying the summoned glow class. */
function summonedGlowSpans(): HTMLElement[] {
  const board = document.querySelector<HTMLElement>(
    '[data-ocid="chess.board"]',
  );
  if (!board) return [];
  return Array.from(
    board.querySelectorAll<HTMLElement>(".piece-glow-summoned"),
  );
}

describe("Chessboard summoned-piece glow", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders a summoned piece with the yellow glow on its own square", () => {
    const board = [...EMPTY_BOARD];
    board[24] = piece("Rook" as PieceType, Team.White, true); // a4

    renderBoard(board);

    const glow = pieceGlowSpan(24);
    expect(glow).not.toBeNull();
    expect(glow).toHaveClass("piece-glow-summoned");
    // The color glow is still present alongside the summoned marker.
    expect(glow).toHaveClass("piece-glow-white");
  });

  it("does not glow an ordinary piece of the same type as a summoned one", () => {
    const board = [...EMPTY_BOARD];
    board[24] = piece("Rook" as PieceType, Team.White, true); // a4 summoned
    board[25] = piece("Rook" as PieceType, Team.White, false); // b4 ordinary

    renderBoard(board);

    expect(pieceGlowSpan(24)).toHaveClass("piece-glow-summoned");
    expect(pieceGlowSpan(25)).not.toHaveClass("piece-glow-summoned");
    // Exactly one summoned glow on the board.
    expect(summonedGlowSpans()).toHaveLength(1);
  });

  it("moves the glow with the piece and leaves the old square", () => {
    const before = [...EMPTY_BOARD];
    before[24] = piece("Rook" as PieceType, Team.White, true); // a4
    const first = renderBoard(before);
    expect(pieceGlowSpan(24)).toHaveClass("piece-glow-summoned");
    first.unmount();

    const after = [...EMPTY_BOARD];
    after[32] = piece("Rook" as PieceType, Team.White, true); // a5
    renderBoard(after);
    expect(pieceGlowSpan(32)).toHaveClass("piece-glow-summoned");
    // The origin square no longer holds a piece, so it has no glow span.
    expect(pieceGlowSpan(24)).toBeNull();
    expect(summonedGlowSpans()).toHaveLength(1);
  });

  it("removes the glow when the summoned piece is captured", () => {
    // Before the capture the summoned rook sits on a4 and glows.
    const before = [...EMPTY_BOARD];
    before[24] = piece("Rook" as PieceType, Team.White, true); // a4 summoned
    const first = renderBoard(before);
    expect(pieceGlowSpan(24)).toHaveClass("piece-glow-summoned");
    first.unmount();

    // After the capture the rook is gone from the board and the capturing
    // black queen occupies a4. No summoned glow remains anywhere.
    const after = [...EMPTY_BOARD];
    after[24] = piece("Queen" as PieceType, Team.Black, false); // a4 capturer
    renderBoard(after);

    expect(pieceGlowSpan(24)).not.toHaveClass("piece-glow-summoned");
    expect(summonedGlowSpans()).toHaveLength(0);
  });

  it("never glows a promoted piece even after a summon was cast", () => {
    // A promoted piece is an ordinary piece: a White Queen that arrived via
    // promotion carries summoned = false and must not glow, even though a
    // summon spell may have been cast earlier in the game.
    const board = [...EMPTY_BOARD];
    board[56] = piece("Queen" as PieceType, Team.White, false); // a8 promoted

    renderBoard(board);

    const glow = pieceGlowSpan(56);
    expect(glow).not.toBeNull();
    expect(glow).not.toHaveClass("piece-glow-summoned");
    expect(summonedGlowSpans()).toHaveLength(0);
  });

  /**
   * Characterization of the summoned-glow seam ADJACENT to the Newkai Dodan
   * change, taken BEFORE the production edit.
   *
   * The request gives each knight that replaced an enemy queen the summoned
   * glow, driven by a new `transformedSquares` list on the burn-and-play
   * result. That new path is deliberately NOT asserted here. What IS protected
   * is the existing glow contract the new path must not disturb: the glow is
   * driven solely by the piece's own `summoned` flag on the board, so a piece
   * with `summoned = true` glows and a piece with `summoned = false` does not,
   * regardless of any burn result the board is handed.
   */
  it("drives the glow from the piece's own summoned flag, not a burn result", () => {
    const board = [...EMPTY_BOARD];
    board[24] = piece("Knight" as PieceType, Team.Black, true); // a4 summoned
    board[25] = piece("Knight" as PieceType, Team.Black, false); // b4 ordinary

    renderBoard(board);

    expect(pieceGlowSpan(24)).toHaveClass("piece-glow-summoned");
    expect(pieceGlowSpan(25)).not.toHaveClass("piece-glow-summoned");
    expect(summonedGlowSpans()).toHaveLength(1);
  });

  it("shows no glow anywhere on a fresh game board", () => {
    // The standard starting position: every piece summoned = false.
    const board = [...EMPTY_BOARD];
    const backRank: PieceType[] = [
      "Rook",
      "Knight",
      "Bishop",
      "Queen",
      "King",
      "Bishop",
      "Knight",
      "Rook",
    ] as PieceType[];
    for (let file = 0; file < 8; file += 1) {
      board[file] = piece(backRank[file], Team.White, false);
      board[8 + file] = piece("Pawn" as PieceType, Team.White, false);
      board[48 + file] = piece("Pawn" as PieceType, Team.Black, false);
      board[56 + file] = piece(backRank[file], Team.Black, false);
    }

    renderBoard(board);

    expect(summonedGlowSpans()).toHaveLength(0);
  });
});
