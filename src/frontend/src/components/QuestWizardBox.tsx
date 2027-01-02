import {
  type ReactElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  WIZARD_END,
  WIZARD_NODES,
  wizardTarget,
  type WizardNode,
} from "../lib/quest/intro-script";

/**
 * The wizard's talk in Quest mode: a lit box at the bottom of the screen with
 * the wizard's portrait, the words written one by one, and the player's
 * choices as buttons. It follows the look of the Battle arena wizard tour, but
 * it does not darken the page and it needs none of the tour's machinery.
 * The words live in lib/quest/intro-script.ts.
 */
export interface QuestWizardBoxProps {
  /** The first node of the talk. */
  start: string;
  /** Called when the talk finishes or the player skips it. */
  onEnd: () => void;
  /** The level being played; lines about the witch are said on level 1 only. */
  level?: number;
}

const FONT_LINK_ID = "wizard-tour-fonts";
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap";

const CSS = `
.qw-box{position:fixed;z-index:60;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom,0px));width:min(760px,calc(100% - 24px));background:linear-gradient(180deg,#15121d,#0f0d16);border:1px solid #4a3d28;border-radius:16px;padding:16px 18px 14px;display:grid;grid-template-columns:72px minmax(0,1fr);gap:16px;box-shadow:0 -10px 60px #e2b45f14,0 18px 50px #000a;color:#ece6d6}
.qw-avatar{width:72px;height:72px;border-radius:12px;background:radial-gradient(circle at 50% 70%,#3a2a14,#14101a 70%);border:1px solid #4a3d28;overflow:hidden;align-self:start}
.qw-avatar svg{width:100%;height:100%;display:block}
.qw-flame{transform-box:fill-box;transform-origin:50% 100%;animation:qw-flick 2.4s ease-in-out infinite}
@keyframes qw-flick{0%,100%{transform:scale(1,1);opacity:1}30%{transform:scale(.92,1.08);opacity:.9}60%{transform:scale(1.05,.95);opacity:1}}
.qw-name{font-family:"IM Fell English SC","IM Fell English",Georgia,serif;font-size:13px;letter-spacing:.14em;color:#e2b45f;margin-bottom:6px}
.qw-speech{font-family:"IM Fell English","Iowan Old Style",Georgia,serif;font-size:clamp(18px,2.6vw,21px);line-height:1.5;min-height:4.6em;cursor:pointer;max-height:34vh;overflow:auto}
.qw-speech p{margin:0}
.qw-w{opacity:0;color:#f2d28e;transition:opacity .3s ease-out,color 2.2s ease-out}
.qw-w.qw-on{opacity:1;color:#ece6d6}
.qw-choices{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;min-height:42px;font-family:Inter,system-ui,sans-serif}
.qw-choices button{font-size:14px;border:1px solid #5a4a2e;background:#1e1913;color:#f2d28e;border-radius:999px;padding:9px 15px;cursor:pointer;animation:qw-rise .4s ease-out both;text-align:left}
.qw-choices button:hover{background:#2b2216;border-color:#e2b45f}
.qw-skip{position:absolute;top:8px;right:12px;border:0;background:none;color:#8d8499;font:12px Inter,system-ui,sans-serif;cursor:pointer;padding:4px 6px}
.qw-skip:hover{color:#ece6d6}
.qw-box button:focus-visible{outline:2px solid #e2b45f;outline-offset:2px}
@keyframes qw-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (max-width:520px){.qw-box{grid-template-columns:56px minmax(0,1fr);gap:10px;padding:12px}.qw-avatar{width:56px;height:56px;border-radius:10px}.qw-speech{min-height:6em;font-size:clamp(16px,4.6vw,18px)}}
@media (prefers-reduced-motion:reduce){.qw-w,.qw-flame,.qw-choices button{animation:none!important;transition-duration:.01ms!important}}
`;

const WIZARD_PORTRAIT = (
  <svg viewBox="0 0 72 72" aria-hidden="true">
    <path d="M4 72c2-13 13-19 32-19s30 6 32 19z" fill="#2a2140" />
    <path
      d="M23.5 35c-2 7-.5 13 1.5 17.5l-1.2 5.2 3.2-2.6 1.8 8 2.6-5.4 2.1 8.4 2.8-7.2 2.3 7.6 2.2-8.2 2.7 6.4 1.7-7.4 3 3.6-.6-5.2c2.4-4.6 3.4-10.6 1.4-17.5z"
      fill="#e4dfee"
    />
    <path
      d="M29 44.5l-1.6 9M33.5 47l-.6 11M38.5 47.5l.9 11M43.2 44.5l1.4 8.5M26.5 41l-1.2 6M46.8 41l1.2 5.5"
      stroke="#b9b2cc"
      strokeWidth=".9"
      strokeLinecap="round"
      fill="none"
    />
    <ellipse cx="36" cy="36" rx="11.5" ry="6" fill="#0d0a13" />
    <circle cx="31.5" cy="36" r="1.6" fill="#f2d28e" />
    <circle cx="40.5" cy="36" r="1.6" fill="#f2d28e" />
    <ellipse cx="36" cy="30" rx="31" ry="6.5" fill="#3b2f5e" />
    <path
      d="M22 28C24 17 30 9 40 3c3-1.4 6-2 8-1.4-2 .6-3.2 2-3 4.4.4 5 3.4 10.4 6 14.6 1.2 2 2 4.4 2 7.4-8 3.6-26 3.6-31 0z"
      fill="#4b3b7c"
    />
    <path
      d="M22.4 27.4c8 3.4 22 3.4 31.2 0l.4 3.2c-9 3.8-23 3.8-32 0z"
      fill="#e2b45f"
    />
    <ellipse cx="60" cy="66" rx="7" ry="2.4" fill="#6b4b22" />
    <rect x="57.4" y="52" width="5.2" height="14" rx="1" fill="#efe6cf" />
    <path d="M60 52v-2" stroke="#3a2a14" strokeWidth="1" />
    <g className="wz-flame">
      <path
        d="M60 49.6c-3.6-4-2.6-7.4 0-10.6 2.6 3.2 3.6 6.6 0 10.6z"
        fill="#f2b84a"
      />
      <path
        d="M60 48.4c-1.6-2-1.2-3.6 0-5 1.2 1.4 1.6 3 0 5z"
        fill="#fff1c4"
      />
    </g>
  </svg>
);

function prefersReducedMotion(): boolean {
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

/** Delay before the next word, in ms: longer words and punctuation linger. */
function wordDelay(word: string): number {
  return 55 + word.length * 16 + (/[.,;:!?]\s*$/.test(word) ? 230 : 0);
}

interface InkProps {
  text: string;
  /** Bumping this number completes the line at once. */
  finishNonce: number;
  onDone: () => void;
}

/** Text written word by word: each word fades from wet ink to dry. */
function Ink({ text, finishNonce, onDone }: InkProps): ReactElement {
  const words = useMemo(() => text.split(" ").filter(Boolean), [text]);
  const instant = useMemo(() => prefersReducedMotion(), []);
  const [n, setN] = useState(instant ? words.length : 0);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const startNonce = useRef(finishNonce);

  useEffect(() => {
    if (finishNonce !== startNonce.current) setN(words.length);
  }, [finishNonce, words.length]);

  useEffect(() => {
    if (n >= words.length) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDoneRef.current();
      }
      return;
    }
    const delay = n === 0 ? 120 : wordDelay(`${words[n - 1]} `);
    const t = setTimeout(() => setN((v) => Math.min(v + 1, words.length)), delay);
    return () => clearTimeout(t);
  }, [n, words]);

  return (
    <p>
      {words.map((w, i) => (
        <span
          // The words never reorder, so the index is a stable key.
          // biome-ignore lint/suspicious/noArrayIndexKey: static word list
          key={i}
          className={`qw-w${i < n ? " qw-on" : ""}`}
        >
          {`${w} `}
        </span>
      ))}
    </p>
  );
}

export function QuestWizardBox({
  start,
  onEnd,
  level = 1,
}: QuestWizardBoxProps): ReactElement | null {
  const [nodeId, setNodeId] = useState(start);
  const [lineDone, setLineDone] = useState(false);
  const [finishNonce, setFinishNonce] = useState(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  const node: WizardNode | undefined = WIZARD_NODES[nodeId];

  useEffect(() => {
    if (document.getElementById(FONT_LINK_ID)) return;
    const link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);

  const go = (raw: string) => {
    const target = wizardTarget(WIZARD_NODES, raw, level);
    if (target === WIZARD_END || !WIZARD_NODES[target]) {
      onEndRef.current();
      return;
    }
    setLineDone(false);
    setNodeId(target);
  };

  const advance = () => {
    if (!node) return;
    if (!lineDone) {
      setFinishNonce((n) => n + 1);
      return;
    }
    if (!node.choices) go(node.next ?? WIZARD_END);
  };

  // Enter or Space finishes the line, then continues (when there are no
  // choices). Escape skips the talk.
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEndRef.current();
        return;
      }
      if (e.key !== "Enter" && e.key !== " ") return;
      if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return;
      e.preventDefault();
      advanceRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!node) return null;

  return (
    <div
      className="qw-box"
      role="dialog"
      aria-label="The wizard"
      data-ocid="quest.wizard"
    >
      <style>{CSS}</style>
      <button
        type="button"
        className="qw-skip"
        onClick={() => onEndRef.current()}
        data-ocid="quest.wizard.skip"
      >
        Skip talk
      </button>
      <div className="qw-avatar">{WIZARD_PORTRAIT}</div>
      <div>
        <div className="qw-name">The Wizard</div>
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: Enter and Space are handled on the window */}
        <div
          className="qw-speech"
          onClick={advance}
          aria-live="polite"
          data-ocid="quest.wizard.speech"
        >
          <Ink
            key={nodeId}
            text={node.say}
            finishNonce={finishNonce}
            onDone={() => setLineDone(true)}
          />
        </div>
        <div className="qw-choices">
          {lineDone &&
            node.choices?.map((ch, i) => (
              <button
                key={ch.text}
                type="button"
                onClick={() => go(ch.next)}
                data-ocid={`quest.wizard.choice.${i + 1}`}
              >
                {ch.text}
              </button>
            ))}
          {lineDone && !node.choices && (
            <button
              type="button"
              onClick={() => go(node.next ?? WIZARD_END)}
              data-ocid="quest.wizard.continue"
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
