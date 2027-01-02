import { useEffect, useRef, useState } from "react";
import { drawPortrait } from "../lib/quest/draw";
import type { LevelId } from "../lib/quest/level-data";
import { TIER_NAMES, type SpriteLines, tierCap } from "../lib/quest/quiz";
import { type TalkPlan, planTalk, recordStep, type Step } from "../lib/quest/talk-plan";
import { thiefWarning } from "../lib/quest/thief-warnings";
import { QuestPuzzle } from "./QuestPuzzle";

export interface TalkResult {
  /** Spell tier earned, or -1 for none. */
  tier: number;
  helpRight: boolean;
  othersRight: number;
}

interface QuestTalkProps {
  level: LevelId;
  /** Sprite number 1 to 6. */
  spriteNumber: number;
  lines: SpriteLines;
  /** Tier of the spell this sprite already gave and the player still holds, or -1. */
  heldTier: number;
  /** The element holding the map picture, so the chess puzzle can be placed over it. */
  boardHost: HTMLElement | null;
  onResult: (result: TalkResult) => void;
  onClose: () => void;
}

type Phase = "intro" | Step | "result";

const STEP_NAME: Record<Step, string> = { esl: "Question", riddle: "Riddle", puzzle: "Chess puzzle" };

/**
 * The conversation with one sprite: portrait on the left, the talk on the right. An easy English
 * question, then a riddle, then a chess puzzle placed over the map. All three must be right in one go;
 * after a miss the talk starts again with different questions for whatever was already right.
 */
export function QuestTalk(props: QuestTalkProps) {
  const { level, spriteNumber, lines, heldTier } = props;
  const [phase, setPhase] = useState<Phase>("intro");
  const [plan, setPlan] = useState<TalkPlan | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [passed, setPassed] = useState<Step[]>([]);
  const [failedAt, setFailedAt] = useState<Step | null>(null);
  const [granted, setGranted] = useState(false);
  const portrait = useRef<HTMLCanvasElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const timer = useRef<number | null>(null);

  // Never leave a pending "move on" timer behind.
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on every step
  useEffect(() => {
    root.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [phase]);

  useEffect(() => {
    const ctx = portrait.current?.getContext("2d");
    if (ctx) drawPortrait(ctx, level, spriteNumber);
  }, [level, spriteNumber]);

  const start = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    setPlan(planTalk(level, spriteNumber));
    setPicked(null);
    setPassed([]);
    setFailedAt(null);
    setPhase("esl");
  };

  const fail = (step: Step) => {
    setFailedAt(step);
    setPhase("result");
    props.onResult({ tier: -1, helpRight: false, othersRight: passed.length });
  };

  const pass = (step: Step) => {
    const next: Step | "result" = step === "esl" ? "riddle" : step === "riddle" ? "puzzle" : "result";
    const now = [...passed, step];
    setPassed(now);
    setPicked(null);
    if (next === "result") {
      const tier = tierCap(level);
      setGranted(tier > heldTier);
      setPhase("result");
      props.onResult({ tier, helpRight: true, othersRight: 3 });
    } else setPhase(next);
  };

  /** An answer to the English question or the riddle: show right or wrong for a moment, then go on. */
  const choose = (step: "esl" | "riddle", option: number) => {
    if (picked !== null || !plan) return;
    const right = step === "esl" ? plan.esl.answer : plan.riddle.answer;
    const id = step === "esl" ? plan.esl.id : plan.riddle.id;
    setPicked(option);
    recordStep(level, spriteNumber, step, id, option === right);
    timer.current = window.setTimeout(() => (option === right ? pass(step) : fail(step)), option === right ? 900 : 2300);
  };

  const puzzleDone = (ok: boolean) => {
    if (!plan) return;
    recordStep(level, spriteNumber, "puzzle", plan.puzzle.id, ok);
    if (ok) pass("puzzle");
    else fail("puzzle");
  };

  const answered = picked !== null;
  const options: { text: string }[] =
    phase === "esl" && plan
      ? plan.esl.options
      : phase === "riddle" && plan
        ? plan.riddle.options.map((text) => ({ text }))
        : [];
  const rightIndex = phase === "esl" && plan ? plan.esl.answer : plan?.riddle.answer;

  return (
    <div
      ref={root}
      className="space-y-3 rounded-lg border border-border bg-card p-3"
      data-ocid="quest.talk"
    >
      <div className="grid gap-3 sm:grid-cols-[96px_1fr]">
        <div className="flex flex-row items-center gap-3 sm:flex-col sm:items-start">
          <canvas
            ref={portrait}
            width={16}
            height={16}
            aria-hidden="true"
            className="size-16 rounded-lg border border-border bg-muted sm:size-24"
            style={{ imageRendering: "pixelated" }}
          />
          <p className="text-sm font-medium">
            {lines.name}
            <span className="block text-xs font-normal text-muted-foreground">{lines.profession}</span>
          </p>
        </div>

        <div className="min-w-0 space-y-3 text-sm">
          {phase === "intro" && (
            <>
              <p>{lines.intro}</p>
              <p>{lines.ask}</p>
              {heldTier >= 0 && (
                <p className="text-xs text-muted-foreground">
                  You already hold a {TIER_NAMES[heldTier]} spell from {lines.name}. A better result will replace it.
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={start}
                  data-ocid="quest.talk.start"
                  className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
                >
                  Take the test
                </button>
                <button
                  type="button"
                  onClick={props.onClose}
                  data-ocid="quest.talk.skip"
                  className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
                >
                  Not now
                </button>
              </div>
            </>
          )}

          {plan && (phase === "esl" || phase === "riddle") && (
            <>
              <p className="text-xs text-muted-foreground">
                {STEP_NAME[phase]}, part {phase === "esl" ? 1 : 2} of 3
              </p>
              <p className="font-medium" data-ocid="quest.talk.stem">
                {phase === "esl" ? plan.esl.stem : plan.riddle.text}
              </p>
              <ul className="space-y-1.5">
                {options.map((o, i) => {
                  const isAnswer = i === rightIndex;
                  const isPick = picked === i;
                  let tone = "border-border hover:bg-muted/60";
                  if (answered && isAnswer) tone = "border-emerald-500 bg-emerald-500/10";
                  else if (answered && isPick) tone = "border-destructive bg-destructive/10";
                  return (
                    <li key={o.text}>
                      <button
                        type="button"
                        disabled={answered}
                        onClick={() => choose(phase, i)}
                        data-ocid={`quest.talk.option.${i + 1}`}
                        className={`w-full rounded-lg border px-3 py-2 text-left disabled:cursor-default ${tone}`}
                      >
                        {o.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {answered && (
                <p className="text-xs text-muted-foreground" data-ocid="quest.talk.feedback">
                  {picked === rightIndex ? "Correct." : `Not quite. The answer was: ${options[rightIndex ?? 0].text}`}
                </p>
              )}
            </>
          )}

          {plan && phase === "puzzle" && (
            <>
              <p className="text-xs text-muted-foreground">Chess puzzle, part 3 of 3</p>
              <p className="font-medium" data-ocid="quest.talk.stem">
                White to move. Checkmate in {plan.puzzle.mateIn}.
              </p>
              <p className="text-xs text-muted-foreground">
                Tap a piece, tap where it goes, then tap that square again to confirm.
              </p>
              <QuestPuzzle
                key={plan.puzzle.id + passed.length}
                fen={plan.puzzle.fen}
                mateIn={plan.puzzle.mateIn}
                host={props.boardHost}
                onSolved={() => puzzleDone(true)}
                onFailed={() => puzzleDone(false)}
              />
            </>
          )}

          {phase === "result" && (
            <>
              <p data-ocid="quest.talk.result">{failedAt ? lines.fail_line : lines.pass_line}</p>
              {!failedAt && thiefWarning(level, spriteNumber) && (
                <p data-ocid="quest.talk.warning">{thiefWarning(level, spriteNumber)}</p>
              )}
              {failedAt ? (
                <p className="text-xs text-muted-foreground">
                  {failedAt === "esl"
                    ? "The English question was not right."
                    : failedAt === "riddle"
                      ? "The riddle was not right."
                      : "The chess puzzle was not solved."}{" "}
                  You must pass all three, so there is no spell this time. Next time there will be something new to answer.
                </p>
              ) : (
                <p className="font-medium">
                  {granted ? `You receive a ${TIER_NAMES[tierCap(level)]} spell.` : `You keep your ${TIER_NAMES[heldTier]} spell.`}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={start}
                  data-ocid="quest.talk.again"
                  className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={props.onClose}
                  data-ocid="quest.talk.close"
                  className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
                >
                  Continue walking
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
