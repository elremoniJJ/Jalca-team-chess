import { type ReactElement, useEffect, useMemo, useRef, useState } from "react";

function reduced(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

function delayFor(word: string): number {
  return 45 + word.length * 14 + (/[.,;:!?]$/.test(word) ? 200 : 0);
}

export interface TypedTextProps {
  text: string;
  /** Called once, when every word has appeared. */
  onDone?: () => void;
  className?: string;
  "data-ocid"?: string;
}

/**
 * Words appear one by one, each fading in, so the player can see that a new
 * block of text is being written. Tap the text to show all of it at once.
 * Give it a new key when the text changes.
 */
export function TypedText(props: TypedTextProps): ReactElement {
  const { text, onDone, className } = props;
  const words = useMemo(() => text.split(" ").filter(Boolean), [text]);
  const [n, setN] = useState(() => (reduced() ? words.length : 0));
  const doneRef = useRef(false);
  const cb = useRef(onDone);
  cb.current = onDone;

  useEffect(() => {
    if (n >= words.length) {
      if (!doneRef.current) {
        doneRef.current = true;
        cb.current?.();
      }
      return;
    }
    const wait = n === 0 ? 150 : delayFor(words[n - 1]);
    const t = window.setTimeout(() => setN((v) => Math.min(v + 1, words.length)), wait);
    return () => window.clearTimeout(t);
  }, [n, words]);

  const writing = n < words.length;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: tap to finish is a convenience only
    <p
      className={`${className ?? ""} ${writing ? "cursor-pointer" : ""}`}
      data-ocid={props["data-ocid"]}
      aria-label={text}
      onClick={() => setN(words.length)}
    >
      {words.map((w, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: the words never reorder
          key={i}
          aria-hidden="true"
          style={{
            opacity: i < n ? 1 : 0,
            transition: "opacity 0.3s ease-out",
          }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
      {writing && (
        <span aria-hidden="true" className="animate-pulse text-muted-foreground">
          {" ▍"}
        </span>
      )}
    </p>
  );
}
