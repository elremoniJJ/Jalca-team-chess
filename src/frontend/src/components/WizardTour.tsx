/**
 * WizardTour — the narrated, black-veil introduction to the game.
 *
 * A wizard speaks from a lit box at the bottom of the screen, written word by
 * word by an ink quill. The rest of the screen is covered by a near-black veil
 * with one spotlight hole around the real element being discussed; clicks pass
 * through the hole, so the player uses the real buttons and windows.
 *
 * What the wizard says lives in lib/wizard-tour-script.ts. This file is the
 * engine: it shows nodes, paints the veil, watches the real page for the
 * things a node is waiting for, and answers real clicks (toggles, palette).
 *
 * It replaces GuidedTour in routes/game.tsx; GuidedTour itself is untouched.
 */

import {
  type ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  type SpotSpec,
  type TourNode,
  wizardScriptFor,
  chapterIndexOf,
} from "../lib/wizard-tour-script";

export interface WizardTourProps {
  onEnd: () => void;
  /** True for a visitor who is only watching; changes the greeting. */
  spectator?: boolean;
}

const FONT_LINK_ID = "wizard-tour-fonts";
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap";

const CSS = `
.wz-veil{position:fixed;inset:0;z-index:100;background:rgba(5,4,9,.96);transition:clip-path .45s cubic-bezier(.3,.7,.2,1)}
.wz-ring{position:fixed;z-index:101;pointer-events:none;border-radius:14px;border:1px solid #e2b45f88;box-shadow:0 0 0 1px #e2b45f22,0 0 28px #e2b45f44,inset 0 0 24px #e2b45f12;transition:left .45s cubic-bezier(.3,.7,.2,1),top .45s cubic-bezier(.3,.7,.2,1),width .45s cubic-bezier(.3,.7,.2,1),height .45s cubic-bezier(.3,.7,.2,1),opacity .3s}
.wz-bar{position:fixed;z-index:103;top:max(10px,env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));display:flex;gap:8px;font-family:Inter,system-ui,sans-serif}
.wz-bar button{border:1px solid #3a3446;background:#14111bee;border-radius:999px;padding:7px 12px;font-size:13px;color:#b7b0c4;cursor:pointer}
.wz-bar button:hover{color:#ece6d6;border-color:#5a5068}
.wz-menu{position:fixed;z-index:104;top:calc(max(10px,env(safe-area-inset-top,0px)) + 44px);right:max(12px,env(safe-area-inset-right,0px));background:#16131e;border:1px solid #2d2839;border-radius:12px;padding:8px;display:grid;gap:2px;min-width:230px;font-family:Inter,system-ui,sans-serif}
.wz-menu button{text-align:left;border:0;background:none;padding:9px 12px;border-radius:8px;color:#ece6d6;cursor:pointer;font-size:14px}
.wz-menu button:hover,.wz-menu button[aria-current="true"]{background:#1d1927;color:#f2d28e}
.wz-box{position:fixed;z-index:102;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom,0px));width:min(760px,calc(100% - 24px));background:linear-gradient(180deg,#15121d,#0f0d16);border:1px solid #4a3d28;border-radius:16px;padding:16px 18px 14px;display:grid;grid-template-columns:72px minmax(0,1fr);gap:16px;box-shadow:0 -10px 60px #e2b45f14,0 18px 50px #000a;color:#ece6d6}
.wz-avatar{width:72px;height:72px;border-radius:12px;background:radial-gradient(circle at 50% 70%,#3a2a14,#14101a 70%);border:1px solid #4a3d28;overflow:hidden;align-self:start}
.wz-avatar svg{width:100%;height:100%;display:block}
.wz-flame{transform-box:fill-box;transform-origin:50% 100%;animation:wz-flick 2.4s ease-in-out infinite}
@keyframes wz-flick{0%,100%{transform:scale(1,1);opacity:1}30%{transform:scale(.92,1.08);opacity:.9}60%{transform:scale(1.05,.95);opacity:1}}
.wz-name{font-family:"IM Fell English SC","IM Fell English",Georgia,serif;font-size:13px;letter-spacing:.14em;color:#e2b45f;margin-bottom:6px}
.wz-speech{position:relative;font-family:"IM Fell English","Iowan Old Style",Georgia,serif;font-size:clamp(18px,2.6vw,21px);line-height:1.5;min-height:5.2em;cursor:pointer;max-height:38vh;overflow:auto}
.wz-speech p{margin:0 0 .5em}
.wz-w{opacity:0;color:#f2d28e;transition:opacity .3s ease-out,color 2.2s ease-out}
.wz-w.wz-on{opacity:1;color:#ece6d6}
.wz-reply .wz-w.wz-on{color:#cfe7d6}
.wz-quill{position:absolute;left:0;top:0;width:26px;height:26px;margin:-20px 0 0 -2px;pointer-events:none;transition:transform .12s linear}
.wz-quill svg{width:100%;height:100%;display:block;transform-origin:4px 24px;animation:wz-scribble .5s ease-in-out infinite;filter:drop-shadow(0 2px 3px #0008)}
@keyframes wz-scribble{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}
.wz-choices{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;min-height:42px;font-family:Inter,system-ui,sans-serif}
.wz-choices button{font-size:14px;border:1px solid #5a4a2e;background:#1e1913;color:#f2d28e;border-radius:999px;padding:9px 15px;cursor:pointer;animation:wz-rise .4s ease-out both}
.wz-choices button:hover{background:#2b2216;border-color:#e2b45f}
.wz-box button:focus-visible,.wz-bar button:focus-visible,.wz-menu button:focus-visible{outline:2px solid #e2b45f;outline-offset:2px}
@keyframes wz-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (max-width:520px){.wz-box{grid-template-columns:56px minmax(0,1fr);gap:10px;padding:12px}.wz-avatar{width:56px;height:56px;border-radius:10px}.wz-speech{min-height:6.2em;font-size:clamp(16px,4.6vw,18px)}}
@media (prefers-reduced-motion:reduce){.wz-veil,.wz-ring,.wz-w,.wz-quill,.wz-quill svg,.wz-flame,.wz-choices button{animation:none!important;transition-duration:.01ms!important}}
`;

const PORTRAIT = (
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

const QUILL = (
  <svg viewBox="0 0 26 26" aria-hidden="true">
    <path d="M4 24 L8 20" stroke="#e2b45f" strokeWidth="2" strokeLinecap="round" />
    <path d="M8 20C6 12 12 4 24 2c0 10-6 17-16 18z" fill="#e9e1cf" />
    <path d="M8 20C11 14 16 9 22 4" stroke="#8d8466" strokeWidth="1" fill="none" />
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

const q = (selector: string): Element | null => {
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
};
const qa = (selector: string): Element[] => {
  try {
    return Array.from(document.querySelectorAll(selector));
  } catch {
    return [];
  }
};

function resolveSpot(spot: SpotSpec | undefined): string[] {
  if (!spot) return [];
  return typeof spot === "function" ? spot(q) : spot;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Union of every visible element the selectors match, padded. */
function unionRect(selectors: string[]): Rect | null {
  let x1 = Number.POSITIVE_INFINITY;
  let y1 = Number.POSITIVE_INFINITY;
  let x2 = Number.NEGATIVE_INFINITY;
  let y2 = Number.NEGATIVE_INFINITY;
  for (const sel of selectors) {
    for (const el of qa(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      x1 = Math.min(x1, r.left);
      y1 = Math.min(y1, r.top);
      x2 = Math.max(x2, r.right);
      y2 = Math.max(y2, r.bottom);
    }
  }
  if (!Number.isFinite(x1)) return null;
  const pad = 8;
  return { x: x1 - pad, y: y1 - pad, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2 };
}

/** A path with the whole screen filled and a rounded hole (even-odd). */
export function veilPath(r: Rect, width: number, height: number): string {
  const k = Math.max(0, Math.min(14, r.w / 2, r.h / 2));
  const { x, y, w, h } = r;
  return (
    `M0 0H${width}V${height}H0Z` +
    `M${x + k} ${y}h${w - 2 * k}a${k} ${k} 0 0 1 ${k} ${k}v${h - 2 * k}` +
    `a${k} ${k} 0 0 1 ${-k} ${k}h${-(w - 2 * k)}a${k} ${k} 0 0 1 ${-k} ${-k}` +
    `v${-(h - 2 * k)}a${k} ${k} 0 0 1 ${k} ${-k}Z`
  );
}

/** Delay before the next word, in ms: longer words and punctuation linger. */
export function wordDelay(word: string): number {
  return 55 + word.length * 16 + (/[.,;:!?]\s*$/.test(word) ? 230 : 0);
}

interface InkedProps {
  text: string;
  /** Bumping this number completes the line at once. */
  finishNonce: number;
  onDone: () => void;
  onWord: (el: HTMLElement | null) => void;
  className?: string;
}

/** Text written word by word: each word fades from wet ink to dry. */
function Inked({
  text,
  finishNonce,
  onDone,
  onWord,
  className,
}: InkedProps): ReactElement {
  const words = useMemo(() => text.split(" ").filter(Boolean), [text]);
  const instant = useMemo(() => prefersReducedMotion(), []);
  const [n, setN] = useState(instant ? words.length : 0);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const onWordRef = useRef(onWord);
  onWordRef.current = onWord;

  // Finish on request (a click after this line began).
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

  useEffect(() => {
    if (n > 0 && n < words.length) onWordRef.current(refs.current[n - 1] ?? null);
  }, [n, words.length]);

  return (
    <p className={className}>
      {words.map((w, i) => (
        <span
          // The words never reorder, so the index is a stable key.
          // biome-ignore lint/suspicious/noArrayIndexKey: static word list
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`wz-w${i < n ? " wz-on" : ""}`}
        >
          {`${w} `}
        </span>
      ))}
    </p>
  );
}

const VIEWS = ["bet"] as const;
const VIEW_PANELS: Record<(typeof VIEWS)[number], string> = {
  bet: '[data-ocid="prediction_bet_window"]',
};

function closeOpenWindows(): void {
  // The music track list sits over the toolbar and the view buttons.
  (q('[data-ocid="music.close_button"]') as HTMLElement | null)?.click();
  for (const v of VIEWS) {
    if (q(VIEW_PANELS[v])) {
      (q(`[data-ocid="viewbar.${v}.button"]`) as HTMLElement | null)?.click();
    }
  }
  // Spells, Leaderboard and Voting are tabs under the board: leave them by selecting Players.
  if (
    q('[data-ocid="wallet_connection_window"]') ||
    q('[data-ocid="leaderboard_window"]') ||
    q('[data-ocid="voting_window.panel"]')
  ) {
    (
      q('[data-ocid="board_tab_panel.tab.players"]') as HTMLElement | null
    )?.click();
  }
}

export function WizardTour({
  onEnd,
  spectator = false,
}: WizardTourProps): ReactElement | null {
  const script = wizardScriptFor(spectator);
  const [nodeId, setNodeId] = useState<string>(script.chapters[0].start);
  const [mainDone, setMainDone] = useState(false);
  const [finishNonce, setFinishNonce] = useState(0);
  const [reply, setReply] = useState<{ text: string; id: number } | null>(null);
  const [flash, setFlash] = useState<string[] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const node: TourNode | undefined = script.nodes[nodeId];
  const vars = useRef<Record<string, string | number>>({});
  const veilRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const speechRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<HTMLDivElement>(null);
  const choicesRef = useRef<HTMLDivElement>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replyId = useRef(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const nodeRef = useRef(node);
  nodeRef.current = node;

  const go = useCallback(
    (target: string) => {
      if (target === "@leave") {
        onEndRef.current();
        return;
      }
      let id = target;
      if (target === "@next") {
        const cur = chapterIndexOf(script, nodeRef.current?.id ?? "");
        const next = script.chapters[cur + 1];
        if (!next) {
          onEndRef.current();
          return;
        }
        id = next.start;
      }
      const dest = script.nodes[id];
      if (!dest) return;
      if (dest.closeWindows) closeOpenWindows();
      if (dest.openTab) {
        const tab = q(`[data-ocid="board_tab_panel.tab.${dest.openTab}"]`);
        if (tab && tab.getAttribute("aria-selected") !== "true") {
          (tab as HTMLElement).click();
        }
      }
      setMenuOpen(false);
      setFlash(null);
      setReply(null);
      setMainDone(false);
      setFinishNonce(0);
      setNodeId(id);
    },
    [script],
  );

  /* ---- fonts + style ---- */
  useEffect(() => {
    if (document.getElementById(FONT_LINK_ID)) return;
    const link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
    return () => link.remove();
  }, []);

  /* ---- the veil: repaint around the current subject ---- */
  const flashRef = useRef<string[] | null>(null);
  flashRef.current = flash;

  const paint = useCallback(() => {
    const veil = veilRef.current;
    const ring = ringRef.current;
    if (!veil || !ring) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const sels = flashRef.current ?? resolveSpot(nodeRef.current?.spot);
    const hole = unionRect(sels);
    const r: Rect = hole ?? { x: W / 2, y: H * 0.32, w: 0, h: 0 };
    ring.style.opacity = hole ? "1" : "0";
    ring.style.left = `${r.x}px`;
    ring.style.top = `${r.y}px`;
    ring.style.width = `${r.w}px`;
    ring.style.height = `${r.h}px`;
    veil.style.clipPath = `path(evenodd, '${veilPath(r, W, H)}')`;
  }, []);

  useEffect(() => {
    paint();
  }, [paint, nodeId, flash]);

  useEffect(() => {
    const id = window.setInterval(paint, 150);
    window.addEventListener("resize", paint);
    window.addEventListener("scroll", paint, { passive: true, capture: true });
    return () => {
      window.clearInterval(id);
      window.removeEventListener("resize", paint);
      window.removeEventListener("scroll", paint, true);
    };
  }, [paint]);

  /* ---- bring the subject into view when a node starts ---- */
  useEffect(() => {
    const sels = resolveSpot(nodeRef.current?.spot);
    for (const sel of sels) {
      const el = q(sel) as HTMLElement | null;
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const bottomLimit = window.innerHeight - 260;
      if (r.top < 60 || r.bottom > bottomLimit) {
        el.scrollIntoView?.({
          block: r.height > bottomLimit - 60 ? "start" : "center",
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      }
      break;
    }
  }, [nodeId]);

  /* ---- waits: watch the real page for what this node is waiting for ---- */
  useEffect(() => {
    const wait = node?.wait;
    if (!wait) return;
    const mem: Record<string, unknown> = {};
    const id = window.setInterval(() => {
      const outcome = wait.poll({ q, qa, mem, vars: vars.current });
      if (outcome && wait.outcomes[outcome]) {
        window.clearInterval(id);
        go(wait.outcomes[outcome]);
      }
    }, 300);
    return () => window.clearInterval(id);
  }, [node, go]);

  /* ---- auto-continue ---- */
  useEffect(() => {
    if (!mainDone || !node?.autoGo) return;
    const t = setTimeout(() => go(node.autoGo as string), 700);
    return () => clearTimeout(t);
  }, [mainDone, node, go]);

  /* ---- reactions to real clicks ---- */
  useEffect(() => {
    const reactions = node?.react;
    if (!reactions?.length) return;
    const onClick = (e: MouseEvent) => {
      let el = e.target instanceof Element ? e.target : null;
      while (el) {
        const ocid = el.getAttribute("data-ocid");
        if (ocid) {
          const hit = reactions.find((r) => ocid.startsWith(r.ocidStartsWith));
          if (hit) {
            const target = el;
            // Let the app apply the click first, then read the new state.
            window.setTimeout(() => {
              const text = hit.reply({ ocid, el: target });
              if (text) {
                replyId.current += 1;
                setReply({ text, id: replyId.current });
              }
              if (hit.flash) {
                setFlash(hit.flash.spot);
                if (flashTimer.current) clearTimeout(flashTimer.current);
                flashTimer.current = setTimeout(
                  () => setFlash(null),
                  hit.flash.ms,
                );
              }
            }, 80);
            return;
          }
        }
        el = el.parentElement;
      }
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, [node]);

  /* ---- the quill follows the newest word ---- */
  const moveQuill = useCallback((span: HTMLElement | null) => {
    const quill = quillRef.current;
    const speech = speechRef.current;
    if (!quill || !speech || !span) return;
    const a = speech.getBoundingClientRect();
    const b = span.getBoundingClientRect();
    quill.style.transform = `translate(${b.right - a.left + speech.scrollLeft}px,${b.bottom - a.top + speech.scrollTop}px)`;
    quill.hidden = false;
  }, []);

  const onMainDone = useCallback(() => {
    setMainDone(true);
    if (quillRef.current) quillRef.current.hidden = true;
  }, []);

  /* Focus the first choice once the choices appear, for keyboard players. */
  useEffect(() => {
    if (!mainDone) return;
    const first = choicesRef.current?.querySelector("button");
    first?.focus({ preventScroll: true });
  }, [mainDone, nodeId]);

  const sayText = useMemo(() => {
    const n = script.nodes[nodeId];
    if (!n) return "";
    return typeof n.say === "function"
      ? n.say({ vars: vars.current, has: (sel) => q(sel) !== null })
      : n.say;
  }, [script, nodeId]);

  if (!node) return null;

  const text = sayText;
  const chapterIdx = chapterIndexOf(script, node.id);

  return createPortal(
    <div data-ocid="wizard_tour.root">
      <style>{CSS}</style>
      <div ref={veilRef} className="wz-veil" data-ocid="wizard_tour.veil" />
      <div ref={ringRef} className="wz-ring" />

      <div className="wz-bar">
        <button
          type="button"
          data-ocid="wizard_tour.skip_button"
          onClick={() => go("@next")}
        >
          Skip chapter
        </button>
        <button
          type="button"
          data-ocid="wizard_tour.chapters_button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          Chapters
        </button>
        <button
          type="button"
          data-ocid="wizard_tour.leave_button"
          onClick={() => onEndRef.current()}
        >
          Leave tour
        </button>
      </div>
      {menuOpen && (
        <div className="wz-menu" data-ocid="wizard_tour.chapter_menu">
          {script.chapters.map((c, i) => (
            <button
              key={c.id}
              type="button"
              aria-current={i === chapterIdx ? "true" : "false"}
              onClick={() => go(c.start)}
            >
              {c.title}
            </button>
          ))}
        </div>
      )}

      <section
        className="wz-box"
        role="dialog"
        aria-label="The Wizard"
        aria-live="polite"
        data-ocid="wizard_tour.box"
      >
        <div className="wz-avatar" aria-hidden="true">
          {PORTRAIT}
        </div>
        <div>
          <div className="wz-name">The Wizard</div>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: a shortcut; the choices below are the keyboard path */}
          <div
            ref={speechRef}
            className="wz-speech"
            title="Click to finish the line"
            onClick={() => setFinishNonce((v) => v + 1)}
          >
            <Inked
              key={`${node.id}:${text}`}
              text={text}
              finishNonce={finishNonce}
              onDone={onMainDone}
              onWord={moveQuill}
            />
            {reply && (
              <Inked
                key={`reply:${reply.id}`}
                className="wz-reply"
                text={reply.text}
                finishNonce={finishNonce}
                onDone={() => {
                  if (quillRef.current) quillRef.current.hidden = true;
                }}
                onWord={moveQuill}
              />
            )}
            <div ref={quillRef} className="wz-quill" hidden>
              {QUILL}
            </div>
          </div>
          <div ref={choicesRef} className="wz-choices">
            {mainDone &&
              node.choices?.map((c) => (
                <button
                  key={`${node.id}:${c.label}`}
                  type="button"
                  onClick={() => go(c.go)}
                >
                  {c.label}
                </button>
              ))}
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}

export default WizardTour;
