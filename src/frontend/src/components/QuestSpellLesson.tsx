import { type CSSProperties, useEffect, useRef, useState } from "react";
import { PieceType, Team } from "../backend";
import { writeLessonDone } from "../lib/quest/lesson-flag";
import {
  type FxPiece,
  type FireParticles,
  classifyBoardChange,
  makeFireParticles,
  summonedSquares,
} from "../lib/spell-fx";
import { MedievalPiece } from "./MedievalPieces";
import { Sprite } from "./Sprite";
import { TypedText } from "./TypedText";
import {
  LESSON_SPELLS,
  LESSON_STEPS,
  type Cell,
  type LessonState,
  TEACHER_OFFER,
  TEACHER_SECRET,
  castSpell,
  enemyTurn,
  lessonOver,
  newLesson,
  teacherTitle,
} from "../lib/quest/spell-lesson";

interface QuestSpellLessonProps {
  /** The teacher's character id, for example "pig". */
  teacher: string;
  onClose: () => void;
}

/** One visual effect on one square, using the Battle arena's own styles. */
interface Fx {
  id: number;
  square: number;
  kind: "fire" | "light" | "flare";
  piece?: FxPiece;
  particles?: FireParticles;
}

/** How long an effect stays on the board, in milliseconds. */
const FX_MS = 1500;

function reducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function pieceOf(cell: Cell): FxPiece | null {
  if (cell === "") return null;
  return {
    pieceType: cell === "wn" ? PieceType.Knight : PieceType.Pawn,
    color: cell === "bp" ? Team.Black : Team.White,
    summoned: cell !== "bp",
  };
}

/** Effects for a board change: flames for a removed piece, light for a summon. */
function effectsFor(prev: Cell[], next: Cell[], firstId: number): Fx[] {
  const a = prev.map(pieceOf);
  const b = next.map(pieceOf);
  const change = classifyBoardChange(a, b);
  const out: Fx[] = [];
  let id = firstId;
  for (const v of change.vanished) {
    out.push({
      id: id++,
      square: v.square,
      kind: "fire",
      piece: v.piece,
      particles: makeFireParticles(),
    });
  }
  for (const sq of summonedSquares(b, change)) {
    out.push({ id: id++, square: sq, kind: "light", piece: b[sq] ?? undefined });
  }
  return out;
}

/**
 * The spell teacher: the offer ("You want to play spell-chess?"), then the
 * tiny 3x3 board where the player casts Tia Lua, Thayma, Hipsy Titam and
 * Subao Ve and sees the shield wear down.
 */
export function QuestSpellLesson(props: QuestSpellLessonProps) {
  const { teacher, onClose } = props;
  const [phase, setPhase] = useState<"offer" | "lesson" | "secret">("offer");
  const [secretReady, setSecretReady] = useState(false);
  // The step whose text has been fully written; the buttons wait for it.
  const [readyStep, setReadyStep] = useState(-1);
  const [lesson, setLesson] = useState<LessonState>(newLesson);
  const [hint, setHint] = useState("");
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(1);
  const root = useRef<HTMLDivElement | null>(null);
  const title = teacherTitle(teacher);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on every step
  useEffect(() => {
    root.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [phase, lesson.step]);

  const step = LESSON_STEPS[lesson.step];
  const over = lessonOver(lesson);

  /** Play the effects for a change, then clear them. */
  const play = (effects: Fx[]) => {
    if (reducedMotion() || effects.length === 0) return;
    fxId.current += effects.length + 1;
    setFx(effects);
    window.setTimeout(() => {
      setFx((cur) => cur.filter((e) => !effects.some((x) => x.id === e.id)));
    }, FX_MS);
  };

  const cast = (id: (typeof LESSON_SPELLS)[number]["id"]) => {
    const res = castSpell(lesson, id);
    setHint(res.hint);
    if (!res.ok) return;
    const effects = effectsFor(lesson.board, res.state.board, fxId.current);
    // Subao Ve does not change the board: it glows around the knight instead.
    if (id === "subao-ve") {
      const knight = res.state.board.indexOf("wn");
      if (knight >= 0) {
        effects.push({ id: fxId.current + 50, square: knight, kind: "flare" });
      }
    }
    setLesson(res.state);
    play(effects);
  };

  const enemy = () => {
    setHint("");
    const next = enemyTurn(lesson);
    const effects = effectsFor(lesson.board, next.board, fxId.current);
    // A blocked spell flashes on the shielded knight.
    const knight = next.board.indexOf("wn");
    if (effects.length === 0 && knight >= 0) {
      effects.push({ id: fxId.current + 50, square: knight, kind: "flare" });
    }
    setLesson(next);
    play(effects);
  };

  const finish = () => {
    writeLessonDone();
    // Before he lets the player go, the teacher drops a hint about the cyclops.
    setPhase("secret");
  };

  const replay = () => {
    setLesson(newLesson());
    setHint("");
    setFx([]);
  };

  // A summoned piece waits for its light before it shows on the board.
  const arriving = new Set(
    fx.filter((e) => e.kind === "light").map((e) => e.square),
  );

  return (
    <div
      ref={root}
      className="space-y-3 rounded-lg border border-border bg-card px-3 py-3"
      data-ocid="quest.lesson"
    >
      <div className="flex items-center gap-3">
        <div className="w-16 shrink-0 rounded-lg border border-border bg-muted/40 p-1">
          <Sprite id={teacher} scale={3} />
        </div>
        <div className="min-w-0">
          <p className="font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">Spell teacher</p>
        </div>
      </div>

      {phase === "offer" && (
        <div className="space-y-3">
          <p data-ocid="quest.lesson.offer">{TEACHER_OFFER}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPhase("lesson")}
              data-ocid="quest.lesson.yes"
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Yes
            </button>
            <button
              type="button"
              onClick={onClose}
              data-ocid="quest.lesson.no"
              className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
            >
              No, thanks
            </button>
          </div>
        </div>
      )}

      {phase === "secret" && (
        <div className="space-y-3">
          <TypedText
            text={TEACHER_SECRET}
            onDone={() => setSecretReady(true)}
            data-ocid="quest.lesson.secret"
          />
          {secretReady && (
            <div className="flex gap-2">
              {["eye do", "I don't."].map((answer) => (
                <button
                  key={answer}
                  type="button"
                  // Whatever the player says, the teacher ignores it.
                  onClick={onClose}
                  data-ocid={`quest.lesson.secret_reply.${answer === "eye do" ? "do" : "dont"}`}
                  className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
                >
                  {answer}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {phase === "lesson" && (
        <div className="space-y-3">
          <TypedText
            key={`step-${lesson.step}`}
            text={step.text}
            onDone={() => setReadyStep(lesson.step)}
            data-ocid="quest.lesson.text"
          />

          <div className="flex items-center gap-4">
            <div
              className="grid shrink-0 grid-cols-3 overflow-hidden rounded-md border border-border"
              role="img"
              aria-label="A small chessboard, three squares by three squares"
              data-ocid="quest.lesson.board"
            >
              {lesson.board.map((cell, i) => {
                const piece = pieceOf(cell);
                return (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: fixed 3x3 grid
                    key={i}
                    className={`relative size-16 ${
                      (Math.floor(i / 3) + (i % 3)) % 2 === 0
                        ? "bg-amber-100 dark:bg-amber-200/30"
                        : "bg-amber-700/60"
                    }`}
                  >
                    {piece && !arriving.has(i) && (
                      <span className="absolute inset-0 flex items-center justify-center p-[6%]">
                        <MedievalPiece
                          pieceType={piece.pieceType as PieceType}
                          color={piece.color as Team}
                        />
                      </span>
                    )}
                    {fx
                      .filter((e) => e.square === i)
                      .map((e) => (
                        <div
                          key={e.id}
                          className="spell-fx-cell"
                          style={
                            {
                              width: "100%",
                              height: "100%",
                              "--fx-delay": "0ms",
                            } as CSSProperties
                          }
                          aria-hidden="true"
                        >
                          {e.kind === "fire" && (
                            <>
                              {e.piece && (
                                <i className="fx-ghost">
                                  <span>
                                    <MedievalPiece
                                      pieceType={e.piece.pieceType as PieceType}
                                      color={e.piece.color as Team}
                                    />
                                  </span>
                                </i>
                              )}
                              {e.particles?.flames.map((f, k) => (
                                <i
                                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed list made once per effect
                                  key={`f${k}`}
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
                              {e.particles?.embers.map((m, k) => (
                                <i
                                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed list made once per effect
                                  key={`e${k}`}
                                  className="fx-ember"
                                  style={
                                    {
                                      left: `${m.left}%`,
                                      "--dx": `${m.dx}%`,
                                      "--d": `${m.delay}s`,
                                    } as CSSProperties
                                  }
                                />
                              ))}
                            </>
                          )}
                          {e.kind === "light" && (
                            <>
                              <i className="fx-burst" />
                              <i className="fx-ring" />
                              {e.piece && (
                                <i className="fx-frontpiece fx-appear">
                                  <span>
                                    <MedievalPiece
                                      pieceType={e.piece.pieceType as PieceType}
                                      color={e.piece.color as Team}
                                    />
                                  </span>
                                </i>
                              )}
                            </>
                          )}
                          {e.kind === "flare" && (
                            <>
                              <i className="fx-flare-beam fx-school-conjuring" />
                              <i className="fx-flare-crown fx-school-conjuring" />
                              <i className="fx-burst" />
                              <i className="fx-ring" />
                            </>
                          )}
                        </div>
                      ))}
                  </div>
                );
              })}
            </div>
            <div className="text-sm" data-ocid="quest.lesson.shield">
              <p className="font-medium">Subao Ve</p>
              <p className="text-2xl leading-none" aria-hidden="true">
                {lesson.shield > 0 ? "🛡".repeat(lesson.shield) : "–"}
              </p>
              <p className="text-xs text-muted-foreground">
                Shield power: {lesson.shield}
              </p>
            </div>
          </div>

          {hint && (
            <TypedText
              key={`hint-${lesson.step}-${hint}`}
              text={hint}
              className="text-sm text-muted-foreground"
            />
          )}

          {step.expect === "next" && readyStep === lesson.step && (
            <button
              type="button"
              onClick={enemy}
              data-ocid="quest.lesson.next"
              className="w-full rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Next
            </button>
          )}

          {!over && step.expect !== "next" && readyStep === lesson.step && (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {LESSON_SPELLS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => cast(s.id)}
                  data-ocid={`quest.lesson.spell.${s.id}`}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-left hover:bg-muted/60"
                >
                  <span className="block font-medium">{s.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {s.blurb}
                  </span>
                </button>
              ))}
            </div>
          )}

          {over && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={finish}
                data-ocid="quest.lesson.finish"
                className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
              >
                Back to the quest
              </button>
              <button
                type="button"
                onClick={replay}
                data-ocid="quest.lesson.replay"
                className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
              >
                Play again
              </button>
            </div>
          )}

          {!over && (
            <button
              type="button"
              onClick={onClose}
              data-ocid="quest.lesson.leave"
              className="text-xs text-muted-foreground underline"
            >
              Leave the lesson
            </button>
          )}
        </div>
      )}
    </div>
  );
}
