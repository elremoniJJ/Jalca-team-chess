import { useEffect, useRef, useState } from "react";
import type { PlayerInfo } from "../backend";
import { Team as TeamEnum } from "../backend";
import "./join-scroll.css";

/**
 * JoinScroll: a quill-written parchment scroll shown ONCE to a player who
 * joins a game that is already underway. It tells them the game is in
 * progress, which team they are on, who is on each team and who the move
 * maker is. If they are (or become) the move maker while it is open, it
 * switches to a loud urgent banner with the countdown.
 *
 * Frontend only: everything comes from the polled roster. Spectators never
 * see it. Shown once per player per game (remembered in localStorage).
 */
interface JoinScrollProps {
  principal: string;
  isSpectator: boolean;
  players: PlayerInfo[];
  currentPlayer: PlayerInfo | undefined;
  moveMaker: string | undefined;
  turn: TeamEnum;
  isLocalMoveMaker: boolean;
  isGameInProgress: boolean;
  gameNumber: bigint | null;
  movesPlayed?: number;
  timerRemainingMs: bigint;
}

const STORE_PREFIX = "jalca.joinScroll.v2.";

function readStored(principal: string): string | null {
  try {
    return window.localStorage.getItem(STORE_PREFIX + principal);
  } catch {
    return null;
  }
}
function writeStored(principal: string, value: string) {
  try {
    window.localStorage.setItem(STORE_PREFIX + principal, value);
  } catch {
    /* storage unavailable: the scroll may simply show again */
  }
}

function clock(ms: bigint): string {
  const total = Math.max(0, Math.ceil(Number(ms) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function RosterColumn({
  label,
  team,
  players,
  moveMaker,
  me,
}: {
  label: string;
  team: TeamEnum;
  players: PlayerInfo[];
  moveMaker: string | undefined;
  me: string;
}) {
  const mine = players.filter((p) => p.team === team);
  return (
    <div className="join-scroll-col">
      <div className="join-scroll-colhead">
        <span
          className={`join-scroll-dot ${team === TeamEnum.White ? "is-white" : "is-black"}`}
        />
        {label} ({mine.length})
      </div>
      <ul>
        {mine.length === 0 && <li className="join-scroll-empty">no one yet</li>}
        {mine.map((p) => (
          <li key={p.principal}>
            <span className="join-scroll-crown">
              {p.principal === moveMaker ? "♛" : ""}
            </span>
            <span className="join-scroll-name">{p.username}</span>
            {p.principal === me && <em className="join-scroll-you">you</em>}
            {p.isBot && <em className="join-scroll-you">bot</em>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function JoinScroll({
  principal,
  isSpectator,
  players,
  currentPlayer,
  moveMaker,
  turn,
  isLocalMoveMaker,
  isGameInProgress,
  gameNumber,
  timerRemainingMs,
}: JoinScrollProps) {
  // Test aid: add ?joinscroll=1 (scroll) or ?joinscroll=urgent (urgent banner)
  // to the address to preview it without a live game.
  const preview =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("joinscroll");
  const [open, setOpen] = useState(preview === "1");
  const [midJoin, setMidJoin] = useState(false);
  const [urgentDone, setUrgentDone] = useState(false);
  const [previewUrgent, setPreviewUrgent] = useState(preview === "urgent");
  const decided = useRef(false);
  const wasUrgent = useRef(false);

  // A "mid-game join" is a player whose FIRST look at this game page already
  // finds a game in progress (not one who sat in the lobby while a game
  // started). The decision is made once, from that first look, and does not
  // depend on how many moves have been played.
  const firstLook = useRef<boolean | null>(null);
  useEffect(() => {
    if (decided.current) return;
    if (isSpectator || !currentPlayer || gameNumber === null) return;
    if (firstLook.current === null) firstLook.current = isGameInProgress;
    if (!firstLook.current) {
      decided.current = true;
      return;
    }
    const game = gameNumber.toString();
    decided.current = true;
    if (readStored(principal) === game) return;
    writeStored(principal, game);
    setMidJoin(true);
    setOpen(true);
  }, [isSpectator, currentPlayer, gameNumber, isGameInProgress, principal]);

  // The urgent banner shows whenever a mid-game joiner is the move maker,
  // whether or not the scroll is still open.
  const realUrgent =
    midJoin && !urgentDone && isLocalMoveMaker && isGameInProgress;
  const urgent = previewUrgent || realUrgent;

  useEffect(() => {
    if (realUrgent && !wasUrgent.current) {
      wasUrgent.current = true;
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {
        /* not supported */
      }
    } else if (midJoin && !isLocalMoveMaker && wasUrgent.current) {
      // The first move maker turn is over: the newcomer rule ends here.
      wasUrgent.current = false;
      setMidJoin(false);
      setOpen(false);
    }
  }, [realUrgent, midJoin, isLocalMoveMaker]);

  // Close if the game ends underneath it.
  useEffect(() => {
    if (open && !isGameInProgress && preview === null) setOpen(false);
  }, [open, isGameInProgress, preview]);

  if (!currentPlayer || (!open && !urgent)) return null;

  const myTeamName = currentPlayer.team === TeamEnum.White ? "White" : "Black";
  const sealClass =
    currentPlayer.team === TeamEnum.White ? "is-white" : "is-black";

  if (urgent) {
    return (
      <div className="join-scroll-layer" data-testid="join-scroll-urgent">
        <div className="join-scroll-urgent" role="alert">
          <div className="join-scroll-urgent-title">IT IS YOUR MOVE!</div>
          <div className="join-scroll-urgent-sub">
            You are the move maker for {myTeamName}. The clock is running:{" "}
            <strong>{clock(timerRemainingMs)}</strong>
          </div>
          <button
            type="button"
            className="join-scroll-urgent-btn"
            onClick={() => {
              setUrgentDone(true);
              setPreviewUrgent(false);
              setOpen(false);
            }}
            data-ocid="join-scroll.take-seat"
          >
            Take my seat and play now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="join-scroll-layer" data-testid="join-scroll">
      <div className="join-scroll" role="dialog" aria-label="Game underway">
        <div className="join-scroll-roll join-scroll-roll-top" />
        <div className="join-scroll-paper">
          <h3 className="join-scroll-line" style={{ ["--i" as string]: 0 }}>
            A game is already underway
          </h3>
          <div className="join-scroll-line" style={{ ["--i" as string]: 1 }}>
            <div className="join-scroll-welcome">
              <span className={`join-scroll-seal ${sealClass}`}>
                {currentPlayer.team === TeamEnum.White ? "♔" : "♚"}
              </span>
              <p>
                You have joined the <strong>{myTeamName}</strong> team. Good
                luck, wizard!
                <br />
                <span className="join-scroll-small">
                  {turn === TeamEnum.White ? "White" : "Black"} is to move
                  · clock {clock(timerRemainingMs)}
                </span>
              </p>
            </div>
          </div>
          <div className="join-scroll-line" style={{ ["--i" as string]: 2 }}>
            <div className="join-scroll-cols">
              <RosterColumn
                label="White"
                team={TeamEnum.White}
                players={players}
                moveMaker={moveMaker}
                me={principal}
              />
              <RosterColumn
                label="Black"
                team={TeamEnum.Black}
                players={players}
                moveMaker={moveMaker}
                me={principal}
              />
            </div>
          </div>
          <p
            className="join-scroll-line join-scroll-warn"
            style={{ ["--i" as string]: 3 }}
          >
            ♛ marks the move maker. When it is your team's turn and you are
            chosen, you must play before the clock runs out.
          </p>
          <button
            type="button"
            className="join-scroll-btn"
            onClick={() => setOpen(false)}
            data-ocid="join-scroll.take-seat"
          >
            Take my seat
          </button>
        </div>
        <div className="join-scroll-roll join-scroll-roll-bottom" />
      </div>
    </div>
  );
}
