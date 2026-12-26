import { useEffect, useMemo, useRef, useState } from "react";
import { Typed } from "./Typewriter";
import { drawChefPortrait } from "../lib/quest/draw";
import type { ChefInfo, Dish } from "../lib/quest/chef";

interface QuestChefProps {
  chef: ChefInfo;
  /** The player ate a dish; `good` is false for a bad dish. */
  onEat: (good: boolean) => void;
  /** The player walked away without eating. */
  onClose: () => void;
}

/** The chef: offers two dishes to a hurt player. */
export function QuestChef(props: QuestChefProps) {
  const { chef, onEat, onClose } = props;
  const [eaten, setEaten] = useState<Dish | null>(null);
  const portrait = useRef<HTMLCanvasElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  // The dishes are shown in a random order, so a trap is not always second.
  const dishes = useMemo(
    () => (Math.random() < 0.5 ? chef.dishes : [chef.dishes[1], chef.dishes[0]]),
    [chef],
  );

  useEffect(() => {
    const ctx = portrait.current?.getContext("2d");
    if (ctx) drawChefPortrait(ctx);
  }, []);

  useEffect(() => {
    root.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [eaten]);

  return (
    <div
      ref={root}
      className="space-y-3 rounded-lg border border-border bg-card px-3 py-3"
      data-ocid="quest.chef"
    >
      <div className="flex items-center gap-3">
        <canvas
          ref={portrait}
          width={16}
          height={16}
          className="size-16 shrink-0 rounded-lg border border-border bg-muted/40"
          style={{ imageRendering: "pixelated" }}
          role="img"
          aria-label={chef.name}
        />
        <div className="min-w-0">
          <p className="font-medium">{chef.name}</p>
          <p className="text-xs text-muted-foreground">Chef</p>
        </div>
      </div>

      {eaten === null && (
        <div className="space-y-3">
          <Typed><p data-ocid="quest.chef.text">
            You look hurt. Please, eat something. Which dish would you like?
          </p></Typed>
          <div className="grid grid-cols-1 gap-1.5">
            {dishes.map((d) => (
              <button
                key={d.name}
                type="button"
                onClick={() => setEaten(d)}
                data-ocid="quest.chef.dish"
                className="rounded-lg border border-border bg-background px-3 py-2 text-left hover:bg-muted/60"
              >
                <span className="block font-medium">{d.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {d.note}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            data-ocid="quest.chef.leave"
            className="text-xs text-muted-foreground underline"
          >
            Not now
          </button>
        </div>
      )}

      {eaten !== null && (
        <div className="space-y-3">
          <Typed><p data-ocid="quest.chef.result">
            {eaten.good
              ? `Delicious! The ${eaten.name} makes you feel strong again. Thank you, ${chef.name}!`
              : `Oh no! The ${eaten.name} was bad. You feel very, very sick...`}
          </p></Typed>
          <button
            type="button"
            onClick={() => onEat(eaten.good)}
            data-ocid="quest.chef.continue"
            className="w-full rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
          >
            {eaten.good ? "Back to the quest" : "Continue"}
          </button>
        </div>
      )}
    </div>
  );
}
