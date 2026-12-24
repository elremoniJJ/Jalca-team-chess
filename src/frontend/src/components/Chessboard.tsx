import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { DiseaseMark } from "./DiseaseMark";
import {
  BallsColourFamily,
  type BurnAndPlayResult,
  OpponentBoardImage,
  type Piece,
  PieceType,
  type PlayerInfo,
  Team,
} from "../backend";
import { getLegalMoves, planAnimation } from "../lib/chess-logic";
import type { SpellContext } from "../lib/chess-logic";
import type { AnimationPlan, AnimationTrigger, Move } from "../types/chess";
import {
  FIRE_STAGGER_MS,
  FX_LIFETIME_MS,
  FX_PAIRING_WINDOW_MS,
  FLARE_LEAD_MS,
  type FireParticles,
  classifyBoardChange,
  makeFireParticles,
  revivedSquares,
  summonedSquares,
} from "../lib/spell-fx";
import { MedievalPiece } from "./MedievalPieces";
import { MoveTrail } from "./MoveTrail";
import { WindFx, isWindFxSpell } from "./WindFx";
import { spellTypeLevel } from "../lib/spell-type-level";
import { FearBanner, FearDrops, FearFlash, fearClass, useFearFlash } from "./FearFx";

/**
 * useReducedMotion — JS-side matchMedia hook for
 * `(prefers-reduced-motion: reduce)`. When preferred, the Chessboard skips
 * all slide/fade animations and snaps pieces to their destination instantly.
 * The CSS also has reduced-motion snap rules (defense in depth), but this
 * hook lets us short-circuit the animation overlay entirely so we never
 * mount the overlay pieces or schedule the rAF flip.
 *
 * Returns `true` when the user prefers reduced motion.
 */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    // addEventListener is the modern API; addListener is the deprecated
    // Safari < 14 fallback. Both are guarded.
    if (mql.addEventListener) {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);
  return reduced;
}

export interface ChessboardProps {
  /** 64-element array; index 0 = a1, index 63 = h8. Each entry is null or a Piece. */
  board: Array<Piece | null>;
  /** Whose turn it is. */
  turn: Team;
  /** Principal of the move maker, if any. */
  moveMaker: string | undefined;
  /** The current local player, if logged in. */
  currentPlayer: PlayerInfo | undefined;
  /** Called when the player confirms a move. promotion is [] or [PieceType]. */
  onMove: (
    fromSquare: number,
    toSquare: number,
    promotion: [] | [PieceType],
  ) => void;
  /** Board orientation: White = standard, Black = flipped. */
  orientation: Team;
  /** Most recent derived move (for last-move highlight), or null. */
  lastMove?: Move | null;
  /** Controlled selected SOURCE square (lifted + persisted by the route),
   * or null. The board uses this value directly — it never owns selection
   * state internally so the tap-to-confirm flow survives route unmount. */
  selectedSquareProp: number | null;
  /** Callback when the selected source square changes. */
  onSelectSquare?: (square: number | null) => void;
  /** Controlled DESTINATION-INTENT square (lifted + persisted by the route),
   * or null. When set, this square glows with sq-destination and a second
   * tap on it confirms the move. */
  destinationSquareProp: number | null;
  /** Callback when the destination-intent square changes. */
  onDestinationSquare?: (square: number | null) => void;
  /** Controlled pending promotion piece choice (lifted + persisted by the
   * route), or null. When non-null, the promotion picker is open and the
   * chosen piece is highlighted; confirming requires a second tap on the
   * promotion destination square. */
  pendingPromotionPieceProp: PieceType | null;
  /** Callback when the pending promotion piece choice changes. */
  onPendingPromotionPiece?: (piece: PieceType | null) => void;
  /** Square of the king in check (for the check indicator overlay), or null. */
  checkSquare?: number | null;
  /** Whether to render the a-h file labels and 1-8 rank labels. Default true. */
  showCoordinates?: boolean;
  /** Manual flip toggle (local UI state). When true, the board orientation
   * is XORed with the team-based orientation so the viewer can flip
   * regardless of their team. Does NOT affect the backend or other viewers. */
  manualFlip?: boolean;
  /** Animation trigger for piece-slide + capture-fade. The route sets this
   * to start an animation (local optimistic move, optimistic revert, or a
   * polled move for other players). A new `id` starts a fresh animation;
   * setting it to null cancels any in-flight animation. The Chessboard
   * copies it into internal state and renders the animation overlay. */
  animation?: AnimationTrigger | null;
  /** The selected opening's display name for the current game, or null/
   * undefined when no opening has been announced yet. When present, the
   * Chessboard renders a fixed label just below the board grid (after the
   * board grid div, before the promotion picker modal) reading
   * "Opening: <name>". The label reuses the `brand-wordmark` class so its
   * font-family, font-size, font-weight, and letter-spacing are identical
   * to the top buffer space text. */
  openingName?: string | null;
  /** Optional spell context (Bouvet Hondao blocked squares, Conu Bungno
   * explosive squares). When absent, standard chess rules apply for
   * legal-move highlighting and no explosive 'X' markers render. The page
   * task passes this once the spell state is wired into the frontend. */
  spellContext?: SpellContext;
  /** Pieces carrying a Hex disease: green stink lines on their square, plus
   * a green tile when `spreads` (the Be Hoaitoo carrier). */
  diseasedPieces?: { square: number; spreads: boolean }[];
  /** Whether a move call is currently in flight. While true the board's
   * interaction gate returns false so a further square tap is ignored until
   * the move resolves (success or failure). */
  movePending?: boolean;
  /** The most recent burn-and-play result, or null. When a NEW result arrives
   * (identified by token id + spell name + game number), the board plays its
   * spell effects on the affected squares: fire where a spell removed a piece
   * (`removedSquares`) and light where one was transformed
   * (`transformedSquares`). */
  lastBurnAndPlay?: BurnAndPlayResult | null;
  /** When true, the king of the team whose turn it is wears a calm aura (the
   * team to play). The route turns it off when no game is being played. */
  kingAura?: boolean;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

/** The stable identity of a burn-and-play result: token id + spell name +
 * game number. A repeated poll of the same burn yields the same identity, so
 * the spell-effect latch and the burning sequence can both suppress restarts
 * on a re-poll while still treating a genuinely new burn as new. */
function burnIdentity(burn: BurnAndPlayResult): string {
  return [
    burn.tokenId.toString(),
    burn.spellName,
    burn.gameNumber !== undefined ? burn.gameNumber.toString() : "legacy",
  ].join("|");
}

/** Map a Balls colour family to the design agent's `.board-balls-<family>`
 * family-switch class (which sets the --balls-light/-dark/-flat tokens the
 * `.board-square-balls-*` utilities consume). Returns null for an absent
 * family so no override class is applied. */
function ballsFamilyClass(
  family: BallsColourFamily | null | undefined,
): string | null {
  switch (family) {
    case BallsColourFamily.Sandy:
      return "board-balls-sandy";
    case BallsColourFamily.Cloudy:
      return "board-balls-cloudy";
    case BallsColourFamily.Grassy:
      return "board-balls-grassy";
    case BallsColourFamily.Fiery:
      return "board-balls-fiery";
    case BallsColourFamily.Wooden:
      return "board-balls-wooden";
    default:
      return null;
  }
}

/** Map an OpponentBoardImage slug to the design agent's
 * `.board-square-opponent-image-<slug>` per-square background-image class.
 * Returns null for an absent slug so no image layer is applied. */
function opponentImageClass(
  image: OpponentBoardImage | null | undefined,
): string | null {
  switch (image) {
    case OpponentBoardImage.Hairy:
      return "board-square-opponent-image-hairy";
    case OpponentBoardImage.Veiny:
      return "board-square-opponent-image-veiny";
    case OpponentBoardImage.Shiny:
      return "board-square-opponent-image-shiny";
    default:
      return null;
  }
}

/** square index = rank * 8 + file (0-indexed). */
function squareIndex(rank: number, file: number): number {
  return rank * 8 + file;
}

/** A pawn reaching the last rank triggers promotion. */
function isPromotionMove(
  piece: Piece | null,
  _fromSquare: number,
  toSquare: number,
): boolean {
  if (!piece || piece.pieceType !== PieceType.Pawn) return false;
  const toRank = Math.floor(toSquare / 8);
  return piece.color === Team.White ? toRank === 7 : toRank === 0;
}

export function Chessboard({
  board,
  turn,
  moveMaker,
  currentPlayer,
  onMove,
  orientation,
  lastMove = null,
  selectedSquareProp,
  onSelectSquare,
  destinationSquareProp,
  onDestinationSquare,
  pendingPromotionPieceProp,
  onPendingPromotionPiece,
  checkSquare = null,
  showCoordinates = true,
  manualFlip = false,
  animation = null,
  openingName = null,
  spellContext,
  diseasedPieces = [],
  lastBurnAndPlay = null,
  kingAura = false,
  movePending = false,
}: ChessboardProps) {
  // All selection state is lifted + persisted by the route so the
  // tap-to-confirm flow survives navigation away and back within the
  // 5-minute Move_Maker window. The board never owns this state.
  const selectedSquare = selectedSquareProp;
  const destinationSquare = destinationSquareProp;
  const pendingPromotionPiece = pendingPromotionPieceProp;

  const setSelectedSquare = useCallback(
    (sq: number | null) => {
      onSelectSquare?.(sq);
    },
    [onSelectSquare],
  );
  const setDestinationSquare = useCallback(
    (sq: number | null) => {
      onDestinationSquare?.(sq);
    },
    [onDestinationSquare],
  );
  const setPendingPromotionPiece = useCallback(
    (piece: PieceType | null) => {
      onPendingPromotionPiece?.(piece);
    },
    [onPendingPromotionPiece],
  );

  const canInteract = useMemo(() => {
    if (movePending) return false;
    if (!currentPlayer || !currentPlayer.isMoveMaker) return false;
    if (!moveMaker) return false;
    if (currentPlayer.principal !== moveMaker) return false;
    return currentPlayer.team === turn;
  }, [currentPlayer, moveMaker, turn, movePending]);

  /* ---------------------------------------------------------------- */
  /* Legal-move highlighting                                          */
  /* ---------------------------------------------------------------- */
  // When a piece is selected, compute its legal destination squares so the
  // board can render a dot on each. Only the current player's own pieces are
  // ever selected (handleSquareClick only selects own pieces), so we gate on
  // the selected piece belonging to the current player. The optional spell
  // context (Bouvet Hondao blocked squares, Conu Bungno explosive squares)
  // is threaded through when the page task provides it.
  const legalMoves = useMemo(() => {
    if (selectedSquare === null) return [];
    const piece = board[selectedSquare];
    if (!piece) return [];
    if (!currentPlayer || piece.color !== currentPlayer.team) return [];
    return getLegalMoves(board, selectedSquare, { spell: spellContext });
  }, [board, selectedSquare, currentPlayer, spellContext]);
  const legalMoveSet = useMemo(() => new Set<number>(legalMoves), [legalMoves]);
  // Hex fear spells: turns of fear left for each team (0 = not afraid).
  const fearWhite = spellContext?.fear?.white ?? 0;
  const fearBlack = spellContext?.fear?.black ?? 0;
  const fearFlash = useFearFlash(fearWhite, fearBlack, "White", "Black");
  const selectedForFear = selectedSquare !== null ? board[selectedSquare] : null;
  const selectedAfraid =
    selectedForFear !== null && canInteract
      ? (selectedForFear.color === Team.White ? fearWhite : fearBlack) > 0
      : false;

  // Explosive squares (Conu Bungno) revealed to the current viewer: only the
  // team that played each trap sees its 'X'. Hidden from the opponent.
  const visibleExplosiveSquares = useMemo(() => {
    const visible = new Set<number>();
    if (!spellContext?.explosiveSquares || !currentPlayer) return visible;
    for (const sq of spellContext.explosiveSquares) {
      const owner = spellContext.explosiveOwners?.get(sq);
      if (owner === currentPlayer.team) visible.add(sq);
    }
    return visible;
  }, [spellContext, currentPlayer]);

  // Blocked squares (Bouvet Hondao) revealed to the current viewer: only the
  // team that played the block sees the inner-square indicator. The square
  // itself stays blocked for BOTH teams (getLegalMoves honours
  // spellContext.blockedSquares regardless of viewer) — this set only gates
  // the visual indicator.
  const visibleBlockedSquares = useMemo(() => {
    const visible = new Set<number>();
    if (!spellContext?.blockedSquares || !currentPlayer) return visible;
    for (const sq of spellContext.blockedSquares) {
      const owner = spellContext.blockedSquareOwners?.get(sq);
      if (owner === currentPlayer.team) visible.add(sq);
    }
    return visible;
  }, [spellContext, currentPlayer]);

  // Balls spell board recolour — a PURE VISUAL layer over the board squares.
  // Each team's board is a function only of what was cast on THAT team's
  // board (never the opponent's):
  //  - The viewer's OWN team's family renders with the light/dark distinction
  //    preserved (light squares use the family light tone, dark squares the
  //    dark tone).
  //  - The OPPONENT's family renders flat (both tones use the family mid
  //    tone, no light/dark distinction).
  // The family-switch class goes on the board root; the per-square utility
  // class is chosen below. This never touches board state, piece positions,
  // or legal moves, and only sets background-color so every overlay and
  // piece glyph paints on top unchanged.
  const viewerTeam = currentPlayer?.team;
  const ownBallsFamily =
    viewerTeam === Team.White
      ? spellContext?.whiteBallsColour
      : viewerTeam === Team.Black
        ? spellContext?.blackBallsColour
        : null;
  const opponentBallsFamily =
    viewerTeam === Team.White
      ? spellContext?.blackBallsColour
      : viewerTeam === Team.Black
        ? spellContext?.whiteBallsColour
        : null;
  const ownBallsClass = ballsFamilyClass(ownBallsFamily);
  const opponentBallsClass = ballsFamilyClass(opponentBallsFamily);
  const boardBallsClass = ownBallsClass ?? opponentBallsClass;
  // The viewer's own family takes precedence when both are active; otherwise
  // the opponent's family renders flat.
  const ballsSquareMode: "own" | "opponent" | null = ownBallsClass
    ? "own"
    : opponentBallsClass
      ? "opponent"
      : null;

  // Opponent-board image — a PURE VISUAL layer that paints EVERY square of
  // the OPPONENT's board with the spell's image. The backend sets
  // whiteOpponentImage when BLACK cast the image spell (so it covers White's
  // board) and blackOpponentImage when WHITE cast it. Each viewer therefore
  // sees the image on their OWN board only when the opponent cast it on them,
  // and on the opponent's board when their own team cast it. The viewer's own
  // board is never recoloured or imaged by their own cast. This never touches
  // board state, piece positions, or legal moves — it only sets a
  // background-image on the square, so every overlay and piece glyph paints
  // on top unchanged.
  const opponentImage =
    viewerTeam === Team.White
      ? spellContext?.whiteOpponentImage
      : viewerTeam === Team.Black
        ? spellContext?.blackOpponentImage
        : null;
  const opponentImageSquareClass = opponentImageClass(opponentImage);
  const boardOpponentImageClass = opponentImageSquareClass
    ? "board-opponent-image"
    : null;

  const handleSquareClick = useCallback(
    (square: number) => {
      if (!canInteract) return;
      const piece = board[square];

      // Tapping the SELECTED SOURCE piece again deselects it and clears
      // any destination intent + pending promotion choice.
      if (selectedSquare !== null && square === selectedSquare) {
        setSelectedSquare(null);
        setDestinationSquare(null);
        setPendingPromotionPiece(null);
        return;
      }

      // Tapping a different OWN piece reselects the source and clears
      // any prior destination intent + pending promotion choice.
      if (piece && piece.color === currentPlayer!.team) {
        setSelectedSquare(square);
        setDestinationSquare(null);
        setPendingPromotionPiece(null);
        return;
      }

      // No source selected yet — nothing to do for empty/opponent squares.
      if (selectedSquare === null) return;

      const movingPiece = board[selectedSquare];
      if (!movingPiece) {
        setSelectedSquare(null);
        setDestinationSquare(null);
        setPendingPromotionPiece(null);
        return;
      }

      // Tapping the SAME destination square again CONFIRMS the move.
      if (destinationSquare !== null && square === destinationSquare) {
        const isPromotion = isPromotionMove(
          movingPiece,
          selectedSquare,
          destinationSquare,
        );
        if (isPromotion) {
          // Promotion requires a piece choice before the second tap can
          // confirm. If none chosen yet, ignore the confirm tap (the
          // picker stays open).
          if (pendingPromotionPiece === null) return;
          onMove(selectedSquare, destinationSquare, [pendingPromotionPiece]);
        } else {
          onMove(selectedSquare, destinationSquare, []);
        }
        // The route clears all three pieces of state on resolve/error.
        return;
      }

      // Tapping a DIFFERENT square sets/changes the destination intent.
      // For a promotion destination, open the picker (piece choice is
      // required before the second tap can confirm).
      const isPromotion = isPromotionMove(movingPiece, selectedSquare, square);
      setDestinationSquare(square);
      if (isPromotion) {
        // Reset the piece choice whenever the promotion destination
        // changes so a stale choice from a prior promotion square is
        // never carried over.
        setPendingPromotionPiece(null);
      } else {
        setPendingPromotionPiece(null);
      }
    },
    [
      board,
      canInteract,
      currentPlayer,
      destinationSquare,
      onMove,
      pendingPromotionPiece,
      selectedSquare,
      setDestinationSquare,
      setPendingPromotionPiece,
      setSelectedSquare,
    ],
  );

  const handlePromotionPick = useCallback(
    (type: PieceType) => {
      // Record the choice but DO NOT submit — the player must tap the
      // promotion destination square again to confirm.
      setPendingPromotionPiece(type);
    },
    [setPendingPromotionPiece],
  );

  const handlePromotionCancel = useCallback(() => {
    setPendingPromotionPiece(null);
    setDestinationSquare(null);
  }, [setDestinationSquare, setPendingPromotionPiece]);

  // Effective orientation: XOR the existing team-based flip (board already
  // flips for a Black-team viewer) with the manual flip toggle. This lets a
  // viewer flip the board regardless of their team without affecting the
  // backend or other viewers.
  const teamFlipped = orientation === Team.Black;
  const effectiveFlipped = teamFlipped !== manualFlip; // XOR

  /* ---------------------------------------------------------------- */
  /* Piece-slide + capture-fade animation overlay                     */
  /* ---------------------------------------------------------------- */
  // The animation overlay is a purely visual layer that sits on top of the
  // grid (absolute, inset-0, pointer-events-none). It renders the moving
  // piece(s) at their origin square positioned by `transform: translate()`
  // (one cell = boardPx / 8), then flips to the slide
  // transition on the next animation frame so the browser animates the
  // transform to the destination. The grid hides the destination piece
  // during the slide (hiddenSquares) so it isn't double-rendered. When the
  // slide ends, the overlay unmounts and the grid's authoritative piece is
  // revealed. Animation is visual-only and always yields to polled state:
  // a new poll, a board flip, or a theme toggle cancels any in-flight
  // animation and snaps instantly.
  const prefersReducedMotion = useReducedMotion();

  /* ---------------------------------------------------------------- */
  /* Spell effects: fire (kill), light (summon), rise (revive)         */
  /* ---------------------------------------------------------------- */
  // Purely visual. Each effect plays inside its own square and never touches
  // board state, piece positions, or legal moves. Where an effect plays is
  // decided by comparing the board before and after each poll, so every
  // viewer (both players and spectators) sees it. Fire needs the burn-and-play
  // result too (its `removedSquares`), so a plain capture never burns; the
  // result and the board change can arrive in either order, and the two are
  // paired within a short window so a page reload never replays old spells.
  type FxEntry = {
    id: number;
    square: number;
    kind: "fire" | "light" | "rise" | "flare";
    delayMs: number;
    school?: "necromancy" | "conjuring" | "hex" | "other";
    piece?: Piece;
    particles?: FireParticles;
  };
  const [fxEntries, setFxEntries] = useState<FxEntry[]>([]);
  // Squares whose piece plays an arrival animation (fade in, or rise).
  const [pieceFx, setPieceFx] = useState<Map<number, "appear" | "rise">>(
    new Map(),
  );
  const prevFxBoardRef = useRef<Array<Piece | null> | null>(null);
  // The newest board, so a late spell result can look up the piece now there.
  const latestBoardRef = useRef<Array<Piece | null>>(board);
  latestBoardRef.current = board;
  const recentVanishedRef = useRef<Map<number, { piece: Piece; at: number }>>(
    new Map(),
  );
  const lastBoardChangeAtRef = useRef(0);
  const fxIdRef = useRef(0);
  // Crown flare lead-in: spell effects wait this long so the opponent sees the
  // caster's crown glow first. `burnNewRef` is true while a spell result has
  // arrived but not yet been handled; `leadUntilRef` keeps the lead for a late
  // board change.
  const burnNewRef = useRef(false);
  const leadUntilRef = useRef(0);
  const pendingFlareRef = useRef<{
    team: Team;
    school: "necromancy" | "conjuring" | "hex" | "other";
    at: number;
  } | null>(null);
  const lastFxBurnIdRef = useRef<string | null>(null);
  // Squares a Suphuc Sinh cast brought pieces back to: they play the rise
  // effect, not the summon light.
  const reviveFxRef = useRef<{ squares: Set<number>; at: number } | null>(
    null,
  );
  const lastLightAtRef = useRef<Map<number, number>>(new Map());
  const pendingFxRef = useRef<{
    fire: Set<number>;
    light: Set<number>;
    at: number;
  } | null>(null);
  burnNewRef.current =
    lastBurnAndPlay !== null &&
    burnIdentity(lastBurnAndPlay) !== lastFxBurnIdRef.current;

  const pushFx = useCallback(
    (entries: Array<Omit<FxEntry, "id">>) => {
      if (prefersReducedMotion || entries.length === 0) return;
      const now = Date.now();
      const fresh = entries.filter((e) => {
        if (e.kind !== "light") return true;
        const last = lastLightAtRef.current.get(e.square) ?? 0;
        if (now - last < 1500) return false;
        lastLightAtRef.current.set(e.square, now);
        return true;
      });
      if (fresh.length === 0) return;
      const withIds = fresh.map((e) => ({ ...e, id: ++fxIdRef.current }));
      setFxEntries((prev) => [...prev, ...withIds]);
      window.setTimeout(() => {
        const ids = new Set(withIds.map((e) => e.id));
        setFxEntries((prev) => prev.filter((e) => !ids.has(e.id)));
      }, FX_LIFETIME_MS);
    },
    [prefersReducedMotion],
  );

  const playFlare = useCallback(
    (
      team: Team,
      school: "necromancy" | "conjuring" | "hex" | "other",
    ) => {
      const kingSq = latestBoardRef.current.findIndex(
        (p) => p && p.pieceType === PieceType.King && p.color === team,
      );
      if (kingSq < 0) return;
      pushFx([{ square: kingSq, kind: "flare", delayMs: 0, school }]);
    },
    [pushFx],
  );

  const markPieceFx = useCallback(
    (squares: number[], kind: "appear" | "rise", lead = 0) => {
      if (prefersReducedMotion || squares.length === 0) return;
      setPieceFx((prev) => {
        const next = new Map(prev);
        for (const sq of squares) next.set(sq, kind);
        return next;
      });
      window.setTimeout(() => {
        setPieceFx((prev) => {
          const next = new Map(prev);
          for (const sq of squares) next.delete(sq);
          return next;
        });
      }, 1500 + lead);
    },
    [prefersReducedMotion],
  );

  const burnSquares = useCallback(
    (
      squares: number[],
      vanished: Map<number, { piece: Piece }>,
      lead = 0,
    ) => {
      const sorted = [...squares].sort((a, b) => a - b);
      pushFx(
        sorted.map((square, i) => ({
          square,
          kind: "fire" as const,
          delayMs: lead + i * FIRE_STAGGER_MS,
          piece: vanished.get(square)?.piece,
          particles: makeFireParticles(),
        })),
      );
    },
    [pushFx],
  );

  // (1) Board change: light for summons, rise for revivals, and fire for a
  // removal whose spell result has already arrived.
  useEffect(() => {
    const prev = prevFxBoardRef.current;
    prevFxBoardRef.current = board;
    if (!prev || prev === board) return;
    const change = classifyBoardChange(prev, board);
    if (
      change.vanished.length === 0 &&
      change.appeared.length === 0 &&
      change.changed.length === 0
    ) {
      return;
    }
    const now = Date.now();
    lastBoardChangeAtRef.current = now;
    for (const v of change.vanished) {
      recentVanishedRef.current.set(v.square, { piece: v.piece, at: now });
    }
    for (const [sq, v] of recentVanishedRef.current) {
      if (now - v.at > FX_PAIRING_WINDOW_MS) {
        recentVanishedRef.current.delete(sq);
      }
    }

    const pendingFlare = pendingFlareRef.current;
    const flareWaiting =
      pendingFlare !== null && now - pendingFlare.at <= FX_PAIRING_WINDOW_MS;
    if (pendingFlare && flareWaiting) {
      playFlare(pendingFlare.team, pendingFlare.school);
      leadUntilRef.current = now + FX_PAIRING_WINDOW_MS;
    }
    pendingFlareRef.current = null;
    const lead =
      !prefersReducedMotion &&
      (burnNewRef.current || flareWaiting || now < leadUntilRef.current)
        ? FLARE_LEAD_MS
        : 0;
    const revived = revivedSquares(prev, board, change);
    const summoned = summonedSquares(board, change).filter(
      (sq) => !revived.includes(sq),
    );
    const lightSquares = new Set<number>(summoned);

    const pending = pendingFxRef.current;
    if (pending && now - pending.at <= FX_PAIRING_WINDOW_MS) {
      const fireNow = change.vanished
        .map((v) => v.square)
        .filter((sq) => pending.fire.has(sq));
      if (fireNow.length > 0) {
        for (const sq of fireNow) pending.fire.delete(sq);
        burnSquares(fireNow, recentVanishedRef.current, lead);
      }
      for (const sq of [...change.appeared, ...change.changed]) {
        if (pending.light.has(sq)) {
          pending.light.delete(sq);
          lightSquares.add(sq);
        }
      }
    }

    // Pieces a Suphuc Sinh cast brought back rise out of the ground.
    const rv = reviveFxRef.current;
    const riseSet = new Set<number>(revived);
    if (rv && now - rv.at <= FX_PAIRING_WINDOW_MS) {
      for (const sq of [...lightSquares]) {
        if (rv.squares.has(sq)) {
          lightSquares.delete(sq);
          riseSet.add(sq);
        }
      }
    }
    const reviveList = [...riseSet];
    pushFx([
      ...[...lightSquares].map((square) => ({
        square,
        kind: "light" as const,
        delayMs: lead,
        piece: board[square] ?? undefined,
      })),
      ...reviveList.map((square) => ({
        square,
        kind: "rise" as const,
        delayMs: lead,
        piece: board[square] ?? undefined,
      })),
    ]);
    markPieceFx([...lightSquares], "appear", lead);
    markPieceFx(reviveList, "rise", lead);
  }, [board, burnSquares, markPieceFx, playFlare, prefersReducedMotion, pushFx]);

  // The Hex wind spells sweep gusts, a tornado or a red storm over the board.
  const [windFx, setWindFx] = useState<{ id: number; name: string; black: boolean } | null>(null);
  useEffect(() => {
    if (!windFx) return;
    const t = window.setTimeout(() => setWindFx(null), 3200);
    return () => window.clearTimeout(t);
  }, [windFx]);

  // (2) A new spell result: fire on the squares it removed, light on the
  // squares it transformed. If the board change is already known, play at
  // once; otherwise wait (briefly) for the board to catch up.
  useEffect(() => {
    if (!lastBurnAndPlay) return;
    const id = burnIdentity(lastBurnAndPlay);
    if (id === lastFxBurnIdRef.current) return;
    lastFxBurnIdRef.current = id;
    burnNewRef.current = false;
    if (isWindFxSpell(lastBurnAndPlay.spellName) && !prefersReducedMotion) {
      setWindFx({
        id: Date.now(),
        name: lastBurnAndPlay.spellName,
        black: lastBurnAndPlay.team === Team.Black,
      });
    }
    const now = Date.now();
    // The caster's crown flares first, tinted by the spell's school.
    const typeLevel = spellTypeLevel(lastBurnAndPlay.spellName) ?? "";
    const school: "necromancy" | "conjuring" | "hex" | "other" =
      typeLevel.startsWith("Necromancy")
        ? "necromancy"
        : typeLevel.startsWith("Conjuring")
          ? "conjuring"
          : typeLevel.startsWith("Hex")
            ? "hex"
            : "other";
    const boardJustChanged =
      now - lastBoardChangeAtRef.current <= FX_PAIRING_WINDOW_MS;
    let lead = 0;
    if (!prefersReducedMotion) {
      if (boardJustChanged) {
        playFlare(lastBurnAndPlay.team, school);
        leadUntilRef.current = now + FX_PAIRING_WINDOW_MS;
        lead = FLARE_LEAD_MS;
      } else {
        // The board has not caught up yet: flare when it does.
        pendingFlareRef.current = { team: lastBurnAndPlay.team, school, at: now };
      }
    }
    const toSquares = (raw: Array<bigint> | undefined) =>
      Array.from(
        new Set(
          (raw ?? [])
            .map((v) => Number(v))
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 63),
        ),
      );
    const removed = toSquares(lastBurnAndPlay.removedSquares);
    const transformed = toSquares(lastBurnAndPlay.transformedSquares);

    const fireNow = removed.filter((sq) => {
      const v = recentVanishedRef.current.get(sq);
      return v !== undefined && now - v.at <= FX_PAIRING_WINDOW_MS;
    });
    if (fireNow.length > 0)
      burnSquares(fireNow, recentVanishedRef.current, lead);

    const isRevive = lastBurnAndPlay.spellName === "Suphuc Sinh";
    reviveFxRef.current = isRevive ? { squares: new Set(transformed), at: now } : null;
    const lightNow =
      now - lastBoardChangeAtRef.current <= FX_PAIRING_WINDOW_MS
        ? transformed
        : [];
    if (lightNow.length > 0) {
      pushFx(
        lightNow.map((square) => ({
          square,
          kind: (isRevive ? "rise" : "light") as "rise" | "light",
          delayMs: lead,
          piece: latestBoardRef.current[square] ?? undefined,
        })),
      );
      markPieceFx(lightNow, isRevive ? "rise" : "appear", lead);
    }

    // Anything the board has not shown yet waits for the next board change.
    pendingFxRef.current = {
      fire: new Set(removed.filter((sq) => !fireNow.includes(sq))),
      light: new Set(transformed.filter((sq) => !lightNow.includes(sq))),
      at: now,
    };
  }, [
    lastBurnAndPlay,
    burnSquares,
    markPieceFx,
    playFlare,
    prefersReducedMotion,
    pushFx,
  ]);

  /* ---------------------------------------------------------------- */
  /* Transformed-piece glow                                           */
  /* ---------------------------------------------------------------- */
  // A piece a spell transformed (e.g. a queen turned into a knight) wears the
  // same yellow summoned glow for 6 seconds, so it reads as a summoned piece
  // even before the next poll carries its `summoned` marker. Latched locally so
  // it survives the polled prop going null; purely visual.
  const [latchedTransformed, setLatchedTransformed] = useState<number[]>([]);
  const lastTransformBurnIdRef = useRef<string | null>(null);
  const [revivedGlow, setRevivedGlow] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!lastBurnAndPlay) return;
    const burnId = burnIdentity(lastBurnAndPlay);
    if (burnId === lastTransformBurnIdRef.current) return;
    lastTransformBurnIdRef.current = burnId;
    setLatchedTransformed(
      (lastBurnAndPlay.transformedSquares ?? []).map((n) => Number(n)),
    );
    if (lastBurnAndPlay.spellName === "Suphuc Sinh") {
      const next: Record<number, string> = {};
      for (const n of lastBurnAndPlay.transformedSquares ?? []) {
        next[Number(n)] = "";
      }
      setRevivedGlow((cur) => ({ ...cur, ...next }));
    }
  }, [lastBurnAndPlay]);

  // Pieces Suphuc Sinh brought back keep a green glow until they move or are
  // taken. A square waits (empty key) until its piece shows up on the board,
  // then remembers which piece it is.
  useEffect(() => {
    setRevivedGlow((cur) => {
      let changed = false;
      const next: Record<number, string> = { ...cur };
      for (const k of Object.keys(cur)) {
        const sq = Number(k);
        const p = board[sq];
        const key = p ? `${p.color}-${p.pieceType}` : "";
        if (cur[sq] === "") {
          if (p) {
            next[sq] = key;
            changed = true;
          }
        } else if (cur[sq] !== key) {
          delete next[sq];
          changed = true;
        }
      }
      return changed ? next : cur;
    });
  }, [board, revivedGlow]);

  useEffect(() => {
    if (latchedTransformed.length === 0) return;
    const id = window.setTimeout(() => setLatchedTransformed([]), 6000);
    return () => window.clearTimeout(id);
  }, [latchedTransformed]);

  // The active animation: a resolved AnimationPlan plus the reverse flag
  // and the trigger id. null when no animation is running. We copy the
  // incoming `animation` prop into this state so a prop change starts a
  // fresh animation and so we can cancel independently of the prop.
  type ActiveAnim = {
    plan: AnimationPlan;
    reverse: boolean;
    id: number;
    // A per-render token bumped on each rAF flip so the overlay re-renders
    // from the start (transition:none) state to the end (slide) state.
    phase: "start" | "end";
  };
  const [activeAnim, setActiveAnim] = useState<ActiveAnim | null>(null);

  // Track the last trigger id we processed so we only start a NEW animation
  // when the id actually changes (not on every render that receives the
  // same trigger).
  const lastAnimIdRef = useRef<number | null>(null);

  // Track the board reference and effectiveFlipped value at animation start
  // so we can cancel the animation when either changes mid-flight.
  const animBoardRef = useRef<Array<Piece | null> | null>(null);
  const animFlippedRef = useRef<boolean>(effectiveFlipped);
  // Track the theme (the <html> class list) at animation start so a theme
  // toggle cancels the animation. We read document.documentElement.className
  // — cheap and stable across renders within the same theme.
  const animThemeRef = useRef<string>("");
  const readTheme = useCallback(() => {
    if (typeof document === "undefined") return "";
    return document.documentElement.className;
  }, []);

  // Start effect: when a new animation trigger arrives (id changed), compute
  // the plan and enter the "start" phase. Reduced-motion users skip the
  // overlay entirely (snap instantly — the grid already shows the new state).
  useEffect(() => {
    if (!animation) {
      // Prop cleared — cancel any in-flight animation.
      if (activeAnim !== null) setActiveAnim(null);
      lastAnimIdRef.current = null;
      return;
    }
    if (animation.id === lastAnimIdRef.current) return; // same trigger
    lastAnimIdRef.current = animation.id;

    if (prefersReducedMotion) {
      // Reduced motion: never mount the overlay. Snap instantly.
      setActiveAnim(null);
      return;
    }

    const plan = planAnimation(animation.move, animation.prevBoard);
    if (plan.slides.length === 0 && plan.captures.length === 0) {
      setActiveAnim(null);
      return;
    }
    animBoardRef.current = board;
    animFlippedRef.current = effectiveFlipped;
    animThemeRef.current = readTheme();
    // Enter the "start" phase: overlay pieces render at their origin with
    // transition:none. The rAF effect below flips to "end" (slide) on the
    // next frame.
    setActiveAnim({
      plan,
      reverse: !!animation.reverse,
      id: animation.id,
      phase: "start",
    });
  }, [
    animation,
    prefersReducedMotion,
    board,
    effectiveFlipped,
    readTheme,
    activeAnim,
  ]);

  // rAF flip effect: when activeAnim enters the "start" phase, schedule a
  // DOUBLE requestAnimationFrame that flips it to "end" so the browser
  // animates the transform/opacity transition. The first rAF commits the
  // "start" frame (transition:none at origin) to the DOM; the second rAF
  // flips to "end" (slide to destination). A single rAF is unreliable here
  // because the overlay slide span is freshly mounted in the "start" phase —
  // changing both the transition property and the animated transform value
  // in the very next style recalc frequently snaps instantly, since the
  // browser has no stable "previous value" to transition from on a
  // just-created element. The double rAF guarantees the start frame is
  // painted first, establishing a stable previous value before the
  // transition activates.
  useEffect(() => {
    if (!activeAnim || activeAnim.phase !== "start") return;
    let rafId2 = 0;
    const rafId1 = requestAnimationFrame(() => {
      rafId2 = requestAnimationFrame(() => {
        setActiveAnim((prev) =>
          prev && prev.id === activeAnim.id ? { ...prev, phase: "end" } : prev,
        );
      });
    });
    return () => {
      cancelAnimationFrame(rafId1);
      if (rafId2) cancelAnimationFrame(rafId2);
    };
  }, [activeAnim]);

  // Fallback timeout: clear activeAnim ~250ms after entering the "end" phase
  // in case transitionend does not fire (e.g. prefers-reduced-motion instant
  // snap, an instant cancel, or a transition that the browser skips). This
  // guarantees the overlay unmounts promptly instead of lingering until the
  // next 2s poll. The onTransitionEnd handler on the slide spans is the
  // primary clear path; this timeout is the safety net. Cleared on unmount
  // or when activeAnim changes (a new animation or a cancel).
  useEffect(() => {
    if (!activeAnim || activeAnim.phase !== "end") return;
    const id = activeAnim.id;
    // Must outlast the 700ms slide transition (see .piece-slide-end).
    const timeoutId = window.setTimeout(() => {
      setActiveAnim((prev) => (prev && prev.id === id ? null : prev));
    }, 1100);
    return () => window.clearTimeout(timeoutId);
  }, [activeAnim]);

  // Cancel effect: when the board reference changes (a new poll arrived),
  // OR effectiveFlipped changes (board flip), OR the theme changes, cancel
  // any in-flight animation and snap to the new state instantly. Animation
  // is visual-only and always yields to polled state.
  useEffect(() => {
    if (!activeAnim) return;
    // A poll that brings a new board reference does not cancel the slide (the
    // slide lasts 700ms and polls arrive every 1.5s). It is cancelled only
    // when the board stops showing the moved piece where the slide ends, for
    // example because something captured it.
    for (const sl of activeAnim.plan.slides) {
      const endSq = activeAnim.reverse ? sl.from : sl.to;
      const here = board[endSq];
      if (!here || here.color !== sl.piece.color) {
        setActiveAnim(null);
        lastAnimIdRef.current = null;
        return;
      }
    }
  }, [board, activeAnim]);

  useEffect(() => {
    if (!activeAnim) return;
    if (animFlippedRef.current !== effectiveFlipped) {
      setActiveAnim(null);
      lastAnimIdRef.current = null;
    }
  }, [effectiveFlipped, activeAnim]);

  useEffect(() => {
    if (!activeAnim) return;
    if (animThemeRef.current !== readTheme()) {
      setActiveAnim(null);
      lastAnimIdRef.current = null;
    }
  }, [readTheme, activeAnim]);

  // hiddenSquares: the set of grid squares whose piece should be hidden
  // during the slide so the grid doesn't double-render the destination
  // piece on top of the overlay's sliding piece. For a forward slide we hide
  // the destination (the piece has already "arrived" in the board state but
  // we want the overlay piece to slide into it). For a reverse slide (revert)
  // we hide the origin (the piece is back at its origin in the reverted
  // board but we want the overlay piece to slide back to it). We also hide
  // the origin during a forward slide so the piece doesn't appear to
  // duplicate at the start — the overlay owns the moving piece for the
  // duration of the slide.
  const hiddenSquares = useMemo(() => {
    const hidden = new Set<number>();
    if (!activeAnim) return hidden;
    for (const s of activeAnim.plan.slides) {
      if (activeAnim.reverse) {
        // Reverse: overlay slides from `to` back to `from`. Hide `from`
        // (where the piece will land) so the grid doesn't show it early.
        hidden.add(s.from);
      } else {
        // Forward: overlay slides from `from` to `to`. Hide both `from`
        // (the piece has left) and `to` (the piece is "arriving" via the
        // overlay; the grid's piece would double-render).
        hidden.add(s.from);
        hidden.add(s.to);
      }
    }
    // For captures, hide the captured square too — the overlay renders the
    // captured piece fading out, so the grid's piece (if any) would
    // double-render. (For en passant the captured square differs from `to`.)
    for (const c of activeAnim.plan.captures) {
      hidden.add(c.square);
    }
    return hidden;
  }, [activeAnim]);

  // Board element ref + measured pixel size. The board's width is set by
  // the .chess-board rules in index.css (full width in portrait, 80vw in
  // landscape) with aspect-ratio: 1, so its rendered size is dynamic and
  // can no longer be derived from a CSS variable. We measure it with a
  // ResizeObserver so the animation overlay can position sliding pieces
  // by pixel translate (one cell = measuredSize / 8). The overlay is the
  // only consumer of cellSize; the grid itself sizes its cells via the
  // grid-cols-8 + aspect-square utilities and never reads this value.
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [boardPx, setBoardPx] = useState<number>(0);
  useEffect(() => {
    const el = boardRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => setBoardPx(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // cellSize in pixels for the animation overlay. Falls back to 0 before
  // the first measurement lands; the overlay is only rendered when an
  // animation is active, and an animation only starts after a user
  // interaction (by which point the board has been measured).
  const cellSize = boardPx / 8;
  // Map a square index (0-63, rank-major) to a pixel translate offset
  // respecting effectiveFlipped. Each cell is `cellSize` pixels (measured
  // board width / 8). The overlay is positioned at the board's top-left
  // (0,0); we translate by (file * cell, rank * cell) in the standard
  // orientation, or the mirrored offsets when flipped.
  const squareToTransform = useCallback(
    (square: number): string => {
      const rank = Math.floor(square / 8);
      const file = square % 8;
      // Standard: rank 0 at bottom, file 0 at left. The grid renders
      // rank 7 first (top row) so row index 0 = rank 7. We translate by
      // (file, 7 - rank) cells from the top-left.
      // Flipped: rank 0 at top, file 7 at left. Translate by (7 - file, rank).
      const col = effectiveFlipped ? 7 - file : file;
      const row = effectiveFlipped ? rank : 7 - rank;
      return `translate(${col * cellSize}px, ${row * cellSize}px)`;
    },
    [effectiveFlipped, cellSize],
  );

  // Spell effect geometry: one clipped box per effect, placed exactly like the
  // skull markers (same coordinate system and effective-flip mirroring).
  const fxRects = useMemo(() => {
    if (cellSize <= 0 || fxEntries.length === 0) return [];
    return fxEntries.map((entry) => {
      const rank = Math.floor(entry.square / 8);
      const file = entry.square % 8;
      const col = effectiveFlipped ? 7 - file : file;
      const row = effectiveFlipped ? rank : 7 - rank;
      return { entry, left: col * cellSize, top: row * cellSize };
    });
  }, [cellSize, effectiveFlipped, fxEntries]);

  // Render order: standard (White at bottom): rank 7 (top) -> rank 0
  // (bottom), file 0 (left) -> file 7 (right). Flipped: rank 0 (top) ->
  // rank 7 (bottom), file 7 (left) -> file 0 (right).
  const ranks = effectiveFlipped
    ? [0, 1, 2, 3, 4, 5, 6, 7]
    : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = effectiveFlipped
    ? [7, 6, 5, 4, 3, 2, 1, 0]
    : [0, 1, 2, 3, 4, 5, 6, 7];

  // Pre-compute the set of squares that should carry the last-move highlight.
  // lastMove.from/to are absolute square indices (0-63) and do not need
  // orientation mapping — they reference fixed board positions.
  const lastMoveSquares = new Set<number>();
  if (lastMove) {
    lastMoveSquares.add(lastMove.from);
    lastMoveSquares.add(lastMove.to);
  }

  // The promotion picker is open when a destination is set on a promotion
  // square AND no piece has been chosen yet (or a new promotion destination
  // was just selected, resetting the choice).
  const showPromotionPicker =
    destinationSquare !== null &&
    selectedSquare !== null &&
    board[selectedSquare] !== null &&
    isPromotionMove(board[selectedSquare], selectedSquare, destinationSquare) &&
    pendingPromotionPiece === null;

  return (
    <div className="flex flex-col items-center select-none">
      <FearBanner
        lines={[
          { who: "White", turns: fearWhite },
          { who: "Black", turns: fearBlack },
        ]}
      />
      <div className="relative">
        <FearFlash flash={fearFlash} />
        {/* Coordinate overlays — file labels (a-h) along the top and bottom
         * edges of the board, rank labels (1-8) along the left and right
         * edges. These are absolutely-positioned overlays on top of the
         * board grid, NOT extra grid/flex rows or siblings that add
         * height to the board grid. The board grid is the SOLE sizing
         * element; coordinates never change the grid's height or row
         * spacing whether shown or hidden.
         *
         * Each overlay is a grid-cols-8 (files) or grid-rows-8 (ranks)
         * layer sized to the board via inset-0 + padding so the labels
         * land in the center of each cell. The labels use a small
         * semi-transparent chip so they stay legible over both light and
         * dark squares without obscuring pieces. pointer-events-none so
         * they never block square clicks. */}
        {showCoordinates && (
          <>
            {/* File labels — top edge */}
            <div
              className="absolute top-0 left-0 right-0 grid grid-cols-8 pointer-events-none z-10 px-[2%]"
              aria-hidden="true"
            >
              {files.map((file) => (
                <div
                  key={`file-top-${file}`}
                  className="flex items-start justify-center pt-0.5 text-[clamp(0.6rem,2.6vw,0.8rem)] font-mono font-semibold text-foreground"
                >
                  {FILES[file]}
                </div>
              ))}
            </div>
            {/* File labels — bottom edge */}
            <div
              className="absolute bottom-0 left-0 right-0 grid grid-cols-8 pointer-events-none z-10 px-[2%]"
              aria-hidden="true"
            >
              {files.map((file) => (
                <div
                  key={`file-bottom-${file}`}
                  className="flex items-end justify-center pb-0.5 text-[clamp(0.6rem,2.6vw,0.8rem)] font-mono font-semibold text-foreground"
                >
                  {FILES[file]}
                </div>
              ))}
            </div>
            {/* Rank labels — left edge */}
            <div
              className="absolute top-0 bottom-0 left-0 grid grid-rows-8 pointer-events-none z-10 py-[2%]"
              aria-hidden="true"
            >
              {ranks.map((rank) => (
                <div
                  key={`rank-left-${rank}`}
                  className="flex items-center justify-start pl-0.5 text-[clamp(0.6rem,2.6vw,0.8rem)] font-mono font-semibold text-foreground"
                >
                  {rank + 1}
                </div>
              ))}
            </div>
            {/* Rank labels — right edge */}
            <div
              className="absolute top-0 bottom-0 right-0 grid grid-rows-8 pointer-events-none z-10 py-[2%]"
              aria-hidden="true"
            >
              {ranks.map((rank) => (
                <div
                  key={`rank-right-${rank}`}
                  className="flex items-center justify-end pr-0.5 text-[clamp(0.6rem,2.6vw,0.8rem)] font-mono font-semibold text-foreground"
                >
                  {rank + 1}
                </div>
              ))}
            </div>
          </>
        )}

        {/* Board grid — the SOLE sizing element. width + aspect-ratio:1
         * come from the .chess-board rules in index.css (full width in
         * portrait, 80vw in landscape). The grid-cols-8 + aspect-square
         * cells fill this square exactly. Coordinates render as overlays
         * on top (see above), never as extra rows/siblings. */}
        <div
          ref={boardRef}
          className={`chess-board grid grid-cols-8 rounded-lg overflow-hidden shadow-board-elevated ring-1 ring-border relative${
            boardBallsClass ? ` ${boardBallsClass}` : ""
          }${boardOpponentImageClass ? ` ${boardOpponentImageClass}` : ""}`}
          data-ocid="chess.board"
        >
          {ranks.map((rank) =>
            files.map((file) => {
              const square = squareIndex(rank, file);
              const piece = board[square];
              const isLight = (rank + file) % 2 === 1;
              const isSelected = selectedSquare === square;
              const isDestination =
                destinationSquare !== null && destinationSquare === square;
              const isLegalMove = legalMoveSet.has(square);
              const isExplosive = visibleExplosiveSquares.has(square);
              const isBlocked = visibleBlockedSquares.has(square);
              const sick = diseasedPieces.find((d) => d.square === square);
              const afraidTurns = piece
                ? piece.color === Team.White
                  ? fearWhite
                  : fearBlack
                : 0;
              // A frightened piece may not step toward the enemy side: hatch
              // those squares while it is selected (unless the move is legal,
              // which happens when the fear is lifted for lack of calm moves).
              const forbidden =
                selectedAfraid &&
                selectedSquare !== null &&
                !isLegalMove &&
                (selectedForFear?.color === Team.White
                  ? rank > selectedSquare >> 3
                  : rank < selectedSquare >> 3);
              const isLastMove = lastMoveSquares.has(square);
              const isCheck = checkSquare !== null && checkSquare === square;
              const isOwnPiece =
                canInteract &&
                piece !== null &&
                piece.color === currentPlayer!.team;

              const squareClasses = [
                "aspect-square flex items-center justify-center relative transition-smooth",
                isLight ? "board-square-light" : "board-square-dark",
                ballsSquareMode === "own"
                  ? isLight
                    ? "board-square-balls-light"
                    : "board-square-balls-dark"
                  : ballsSquareMode === "opponent"
                    ? "board-square-balls-flat"
                    : "",
                opponentImageSquareClass ?? "",
                isOwnPiece ? "cursor-pointer" : "",
                canInteract ? "cursor-pointer" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  key={square}
                  type="button"
                  data-ocid={`chess.square.${square}`}
                  aria-label={`Square ${FILES[file]}${rank + 1}${
                    piece ? `, ${piece.color} ${piece.pieceType}` : ", empty"
                  }`}
                  onClick={() => handleSquareClick(square)}
                  className={squareClasses}
                >
                  {/* Highlight overlays — rendered UNDER the piece so the
                      piece SVG stays on top. Order matters: check is the
                      most urgent indicator, then last-move, then selected,
                      then destination-intent. Each overlay is a separate
                      absolutely-positioned span so multiple can stack
                      (e.g. last-move + check). */}
                  {isLastMove && (
                    <span
                      className="sq-last-move absolute inset-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {isCheck && (
                    <span
                      className="sq-check absolute inset-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {isSelected && (
                    <span
                      className="sq-selected absolute inset-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {isDestination && (
                    <span
                      className="sq-destination absolute inset-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {/* Legal-move dot — a centered dot on every legal destination
                      square of the currently-selected piece. Only rendered for
                      the selecting player's own pieces (legalMoves is gated on
                      the selected piece belonging to currentPlayer). */}
                  {isLegalMove && (
                    <span
                      className="sq-legal-move absolute inset-0 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {/* Bouvet Hondao blocked-square indicator — a smaller square
                      drawn inside the blocked square, shown only to the team
                      that played the block (visibleBlockedSquares filters by
                      owner). The square stays blocked for both teams; only the
                      indicator is viewer-gated. Rendered above the piece so it
                      stays legible with a piece or other overlay present. */}
                  {isBlocked && (
                    <span
                      className="sq-blocked absolute inset-0 pointer-events-none z-20"
                      aria-hidden="true"
                    />
                  )}
                  {/* Explosive 'X' (Conu Bungno) — shown only to the team that
                      played each trap (visibleExplosiveSquares filters by
                      owner). Hidden from the opponent. */}
                  {isExplosive && (
                    <span
                      className="sq-explosive absolute inset-0 pointer-events-none"
                      aria-hidden="true"
                    >
                      X
                    </span>
                  )}
                  {forbidden && <span className="sq-fear-forbid" aria-hidden="true" />}
                  {afraidTurns > 0 && <FearDrops turns={afraidTurns} />}
                  {/* Hex disease: a green tile under a Be Hoaitoo carrier, and
                      green stink lines rising from any diseased piece. */}
                  {sick && <DiseaseMark spreads={sick.spreads} />}
                  {/* Selection highlight ring (source square only) */}
                  {isSelected && (
                    <span
                      className={`absolute inset-0 ring-4 ring-inset pointer-events-none ${
                        currentPlayer?.team === Team.Black
                          ? "ring-team-black"
                          : "ring-team-white"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  {isOwnPiece && !isSelected && (
                    <span
                      className="absolute inset-0 hover:bg-foreground/5 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {piece && !hiddenSquares.has(square) && (
                    <span
                      className={`leading-none drop-shadow-sm transition-smooth w-full h-full flex items-center justify-center p-[6%] relative z-10 ${
                        piece.color === Team.White
                          ? "piece-glow-white"
                          : "piece-glow-black"
                      }${revivedGlow[square] !== undefined ? " piece-glow-revived" : piece.summoned || latchedTransformed.includes(square) ? " piece-glow-summoned" : ""}${
                        kingAura &&
                        piece.pieceType === PieceType.King &&
                        piece.color === turn
                          ? ` king-aura ${piece.color === Team.White ? "king-aura-white" : "king-aura-black"}`
                          : ""
                      }${
                        pieceFx.has(square) ? " invisible" : ""
                      }${fearClass(afraidTurns)}`}
                      aria-hidden="true"
                    >
                      <MedievalPiece
                        pieceType={piece.pieceType}
                        color={piece.color}
                      />
                    </span>
                  )}
                </button>
              );
            }),
          )}

          {/* Animation overlay — a purely visual layer that sits on top of
              the grid (absolute, inset-0, pointer-events-none, z-20). It
              renders the moving piece(s) at their origin square positioned
              by `transform: translate()` (one cell = measured board width
              / 8), then flips to the slide transition on the next
              animation frame so the browser animates the transform to the
              destination. The grid hides the destination piece during the
              slide (hiddenSquares) so it isn't double-rendered. When the
              slide ends, the overlay unmounts and the grid's authoritative
              piece is revealed. Animation is visual-only and always yields
              to polled state: a new poll, a board flip, or a theme toggle
              cancels any in-flight animation and snaps instantly. */}
          {activeAnim && (
            <div
              className="absolute inset-0 pointer-events-none z-20 overflow-hidden"
              aria-hidden="true"
            >
              {/* Slide pieces — one per slide descriptor. In the "start"
                  phase the piece is positioned at its origin (or
                  destination for reverse) with transition:none; in the
                  "end" phase it is positioned at its destination (or
                  origin for reverse) with the slide transition. */}
              {activeAnim.plan.slides.map((s, i) => {
                const fromSq = activeAnim.reverse ? s.to : s.from;
                const toSq = activeAnim.reverse ? s.from : s.to;
                const transform =
                  activeAnim.phase === "end"
                    ? squareToTransform(toSq)
                    : squareToTransform(fromSq);
                const slideClass =
                  activeAnim.phase === "end"
                    ? "piece-slide-end"
                    : "piece-slide-start";
                return (
                  <span
                    key={`slide-${activeAnim.id}-${i}`}
                    className={`absolute top-0 left-0 flex items-center justify-center p-[6%] ${slideClass} ${
                      s.piece.color === Team.White
                        ? "piece-glow-white"
                        : "piece-glow-black"
                    }`}
                    style={{
                      transform,
                      width: `${cellSize}px`,
                      height: `${cellSize}px`,
                    }}
                    onTransitionEnd={() => {
                      // Clear the active animation once the slide
                      // transition completes so the overlay unmounts
                      // promptly and the grid's authoritative piece is
                      // revealed. Paired with a 250ms setTimeout fallback
                      // in case transitionend does not fire (e.g.
                      // reduced-motion snap or an instant cancel).
                      setActiveAnim((prev) =>
                        prev && prev.id === activeAnim.id ? null : prev,
                      );
                    }}
                  >
                    <MedievalPiece
                      pieceType={s.piece.pieceType}
                      color={s.piece.color}
                    />
                  </span>
                );
              })}
              {/* Capture pieces — one per capture descriptor. Rendered at
                  the captured square at full opacity in the "start" phase
                  (transition:none), then faded to opacity:0 in the "end"
                  phase via the .piece-capture-fade-end class. */}
              {activeAnim.plan.captures.map((c, i) => (
                <span
                  key={`capture-${activeAnim.id}-${i}`}
                  className={`absolute top-0 left-0 flex items-center justify-center p-[6%] ${
                    activeAnim.phase === "end"
                      ? "piece-capture-fade-end"
                      : "piece-capture-fade-start"
                  } ${
                    c.piece.color === Team.White
                      ? "piece-glow-white"
                      : "piece-glow-black"
                  }`}
                  style={{
                    transform: squareToTransform(c.square),
                    width: `${cellSize}px`,
                    height: `${cellSize}px`,
                  }}
                >
                  <MedievalPiece
                    pieceType={c.piece.pieceType}
                    color={c.piece.color}
                  />
                </span>
              ))}
            </div>
          )}

          {lastMove && cellSize > 0 && (
            <MoveTrail
              key={`trail-${lastMove.from}-${lastMove.to}`}
              from={lastMove.from}
              to={lastMove.to}
              flipped={effectiveFlipped}
              sizePx={boardPx}
            />
          )}

          {/* Spell effects: fire, light and rise. Each is a clipped box the
              size of one square, placed like the skull markers, so an effect
              never leaves its square. pointer-events-none keeps the board
              fully clickable. */}
          {fxRects.map(({ entry, left, top }) => (
            <div
              key={`spell-fx-${entry.id}`}
              className="spell-fx-cell"
              style={
                {
                  transform: `translate(${left}px, ${top}px)`,
                  width: `${cellSize}px`,
                  height: `${cellSize}px`,
                  "--fx-delay": `${entry.delayMs}ms`,
                } as CSSProperties
              }
              data-ocid={`chess.spell_fx.${entry.square}`}
              aria-hidden="true"
            >
              {entry.kind === "fire" && (
                <>
                  {entry.piece && (
                    <i className="fx-ghost">
                      <span>
                        <MedievalPiece
                          pieceType={entry.piece.pieceType}
                          color={entry.piece.color}
                        />
                      </span>
                    </i>
                  )}
                  {entry.particles?.flames.map((f, i) => (
                    <i
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed list made once per effect
                      key={`f${i}`}
                      className="fx-flame"
                      style={
                        {
                          left: `${f.left}%`,
                          height: `${f.height}%`,
                          "--d": `${f.delay}s`,
                        } as CSSProperties
                      }
                    />
                  ))}
                  {entry.particles?.embers.map((e, i) => (
                    <i
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed list made once per effect
                      key={`e${i}`}
                      className="fx-ember"
                      style={
                        {
                          left: `${e.left}%`,
                          "--dx": `${e.dx}%`,
                          "--d": `${e.delay}s`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </>
              )}
              {entry.kind === "flare" && (
                <>
                  <i className={`fx-flare-beam fx-school-${entry.school ?? "other"}`} />
                  <i className={`fx-flare-crown fx-school-${entry.school ?? "other"}`} />
                </>
              )}
              {entry.kind === "light" && (
                <>
                  <i className="fx-burst" />
                  <i className="fx-ring" />
                  {entry.piece && (
                    <i className="fx-frontpiece fx-appear">
                      <span>
                        <MedievalPiece
                          pieceType={entry.piece.pieceType}
                          color={entry.piece.color}
                        />
                      </span>
                    </i>
                  )}
                </>
              )}
              {entry.kind === "rise" && (
                <>
                  {entry.piece && (
                    <i className="fx-frontpiece fx-rise">
                      <span>
                        <MedievalPiece
                          pieceType={entry.piece.pieceType}
                          color={entry.piece.color}
                        />
                      </span>
                    </i>
                  )}
                  <i className="fx-mound" />
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <i
                      key={`d${n}`}
                      className="fx-dirt"
                      style={
                        {
                          left: `${25 + n * 8}%`,
                          "--dx": `${(n - 2.5) * 14}%`,
                          "--d": `${n * 0.05}s`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </>
              )}
            </div>
          ))}
          {windFx && (
            <WindFx
              key={windFx.id}
              spellName={windFx.name}
              casterIsBlack={windFx.black}
              flipped={effectiveFlipped}
            />
          )}
        </div>
      </div>

      {/* Fixed opening label — sits just below the board grid (after the
       * relative board wrapper, before the promotion picker modal). Renders
       * the selected opening's display name for the current game so players
       * see which opening is in play without a top-of-screen toast banner.
       * The openingName string arrives as a single value like
       * 'Ruy Lopez - Zaitsev Variation' (separator ' - '). It is split on
       * the first ' - ' so the main opening family name renders on the top
       * line and the variation name renders on the line below it. When there
       * is no ' - ' separator (e.g. 'Standard Starting Position') only the
       * family name is rendered on a single line. Both lines reuse the
       * `brand-wordmark` class so font-family, font-size, font-weight, and
       * letter-spacing match the top buffer space text exactly. The
       * text-transform: uppercase rule on `.brand-wordmark` uppercases the
       * rendered text regardless of source case. Only rendered when
       * openingName is present (non-null, non-empty). */}
      {openingName &&
        openingName.trim() !== "" &&
        (() => {
          const trimmed = openingName.trim();
          const sepIdx = trimmed.indexOf(" - ");
          const family = (
            sepIdx === -1 ? trimmed : trimmed.slice(0, sepIdx)
          ).trim();
          const variation =
            sepIdx === -1 ? "" : trimmed.slice(sepIdx + 3).trim();
          const ariaText = variation ? `${family}, ${variation}` : family;
          return (
            <div
              className="flex flex-col items-center justify-center gap-1 text-foreground"
              data-ocid="chess.opening_label"
              aria-label={ariaText}
            >
              <span className="brand-wordmark text-foreground">{family}</span>
              {variation && (
                <span className="brand-wordmark text-foreground">
                  {variation}
                </span>
              )}
            </div>
          );
        })()}

      {/* Promotion picker modal — appears after the destination is set on
          a promotion square and BEFORE a piece is chosen. Picking a piece
          does NOT submit; the player must tap the promotion destination
          square again to confirm. */}
      {showPromotionPicker && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          aria-modal="true"
          aria-label="Choose promotion piece"
          data-ocid="chess.promotion.dialog"
          onClick={(e) => {
            if (e.target === e.currentTarget) handlePromotionCancel();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") handlePromotionCancel();
          }}
        >
          <div className="bg-card border border-border rounded-lg shadow-board-elevated p-4 flex flex-col gap-3">
            <p className="text-sm font-display text-foreground text-center">
              Promote pawn to
            </p>
            <div className="flex gap-2">
              {(
                [
                  PieceType.Queen,
                  PieceType.Rook,
                  PieceType.Bishop,
                  PieceType.Knight,
                ] as PieceType[]
              ).map((type) => (
                <button
                  key={type}
                  type="button"
                  data-ocid={`chess.promotion.${type.toLowerCase()}`}
                  aria-label={`Promote to ${type}`}
                  onClick={() => handlePromotionPick(type)}
                  className="aspect-square w-14 h-14 flex items-center justify-center rounded-md border border-border bg-background hover:bg-accent/20 hover:border-accent transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={`leading-none w-8 h-8 flex items-center justify-center ${
                      (currentPlayer?.team ?? Team.White) === Team.White
                        ? "piece-glow-white"
                        : "piece-glow-black"
                    }`}
                    aria-hidden="true"
                  >
                    <MedievalPiece
                      pieceType={type}
                      color={currentPlayer?.team ?? Team.White}
                    />
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Pick a piece, then tap the promotion square again to confirm.
            </p>
            <button
              type="button"
              data-ocid="chess.promotion.cancel_button"
              onClick={handlePromotionCancel}
              className="text-xs text-muted-foreground hover:text-foreground transition-smooth self-center"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Chessboard;
