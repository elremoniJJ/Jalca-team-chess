import { useEffect, useRef, useState } from "react";
import { drawPortrait } from "../lib/quest/draw";
import type { LevelId } from "../lib/quest/level-data";
import {
  type Question,
  type QuestionSet,
  type SpriteLines,
  TIER_NAMES,
  tierFor,
} from "../lib/quest/quiz";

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
  /** Builds a fresh set of four questions. */
  buildQuestions: () => QuestionSet;
  onResult: (result: TalkResult) => void;
  onClose: () => void;
}

type Shown = TalkResult & { granted: boolean };

type Phase = "intro" | "question" | "result";

/**
 * The conversation with one sprite: portrait on the left, the talk on the
 * right. Introduction, the request, four questions (2 regular, 1 statement
 * about the boss, 1 "answer helpfully"), then thanks or "practise more".
 */
export function QuestTalk(props: QuestTalkProps) {
  const { level, spriteNumber, lines, heldTier, buildQuestions } = props;
  const [phase, setPhase] = useState<Phase>("intro");
  const [set, setSet] = useState<QuestionSet | null>(null);
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>([null, null, null, null]);
  const [result, setResult] = useState<Shown | null>(null);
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

  // Keep the whole panel on screen as the talk moves on, so a phone player
  // never has to scroll while answering.
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on every step
  useEffect(() => {
    root.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [phase, index]);

  useEffect(() => {
    const ctx = portrait.current?.getContext("2d");
    if (ctx) drawPortrait(ctx, level, spriteNumber);
  }, [level, spriteNumber]);

  const questions: Question[] = set ? [...set.others, set.help] : [];
  const current = questions[index];
  const picked = picks[index];

  const start = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    setSet(buildQuestions());
    setPicks([null, null, null, null]);
    setIndex(0);
    setResult(null);
    setPhase("question");
  };

  // Pick an answer: show right or wrong for a moment, then go on by itself.
  const choose = (option: number) => {
    if (picked !== null && picked !== undefined) return;
    if (!current) return;
    const nextPicks = picks.map((p, i) => (i === index ? option : p));
    setPicks(nextPicks);
    const wait = option === current.answer ? 900 : 2300;
    timer.current = window.setTimeout(() => advance(nextPicks), wait);
  };

  const advance = (made: (number | null)[]) => {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    const othersRight = questions
      .slice(0, 3)
      .filter((q, i) => made[i] === q.answer).length;
    const helpRight = made[3] === questions[3].answer;
    const r: TalkResult = {
      tier: tierFor(level, othersRight, helpRight),
      helpRight,
      othersRight,
    };
    setResult({ ...r, granted: r.tier > heldTier });
    setPhase("result");
    props.onResult(r);
  };

  const answered = picked !== null && picked !== undefined;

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
            <span className="block text-xs font-normal text-muted-foreground">
              {lines.profession}
            </span>
          </p>
        </div>

        <div className="min-w-0 space-y-3 text-sm">
          {phase === "intro" && (
            <>
              <p>{lines.intro}</p>
              <p>{lines.ask}</p>
              {heldTier >= 0 && (
                <p className="text-xs text-muted-foreground">
                  You already hold a {TIER_NAMES[heldTier]} spell from{" "}
                  {lines.name}. A better result will replace it.
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={start}
                  data-ocid="quest.talk.start"
                  className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
                >
                  Answer the questions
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

          {phase === "question" && current && (
            <>
              <p className="text-xs text-muted-foreground">
                Question {index + 1} of {questions.length}
                {current.type === "help" ? " - choose the reply that is correct and helpful" : ""}
              </p>
              <p className="font-medium" data-ocid="quest.talk.stem">
                {current.stem}
              </p>
              <ul className="space-y-1.5">
                {current.options.map((o, i) => {
                  const isAnswer = i === current.answer;
                  const isPick = picked === i;
                  let tone = "border-border hover:bg-muted/60";
                  if (answered && isAnswer) tone = "border-emerald-500 bg-emerald-500/10";
                  else if (answered && isPick) tone = "border-destructive bg-destructive/10";
                  return (
                    <li key={o.text}>
                      <button
                        type="button"
                        disabled={answered}
                        onClick={() => choose(i)}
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
                <p
                  className="text-xs text-muted-foreground"
                  data-ocid="quest.talk.feedback"
                >
                  {picked === current.answer
                    ? "Correct."
                    : `Not quite. The best answer was: ${current.options[current.answer].text}`}
                </p>
              )}
            </>
          )}

          {phase === "result" && result && (
            <>
              <p data-ocid="quest.talk.result">
                {result.tier >= 0 ? lines.pass_line : lines.fail_line}
              </p>
              <p className="text-xs text-muted-foreground">
                {result.helpRight
                  ? `Helpful answer correct. Other answers right: ${result.othersRight} of 3.`
                  : "The helpful answer was not correct, so there is no spell this time."}
              </p>
              {result.tier >= 0 && (
                <p className="font-medium">
                  {result.granted
                    ? `You receive a ${TIER_NAMES[result.tier]} spell.`
                    : `You keep your ${TIER_NAMES[heldTier]} spell.`}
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
