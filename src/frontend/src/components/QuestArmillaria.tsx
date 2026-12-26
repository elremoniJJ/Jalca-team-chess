import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DistractionId } from "../lib/quest/distractions";
import { DISTRACTION_INFO } from "../lib/quest/distractions";
import { AH, AW, HERO_AT, SNASSY_AT, drawArmillaria } from "../lib/quest/forum/armillaria-art";
import {
  POST_MAX,
  isWriteLocked,
  outcomeText,
  postDate,
  setWriteLocked,
  useArmillariaPosts,
  useWriteArmillaria,
  type PostOutcome,
} from "../lib/quest/armillaria";
import { useSaveSpeedRunName, useSpeedRunName } from "../lib/quest/speed-run";
import { CanyonFrame, FrameBottom, FrameTop, frameBtn, frameGold, personBox } from "./CanyonFrame";
import { ComicBubble } from "./ComicBubble";
import { BagButton, useBagScreen } from "./InventoryBag";

interface QuestArmillariaProps {
  /** The distraction the player carries, if any: while it is carried nothing can be read or written. */
  carrying: DistractionId | null;
  /** The player is on the Armillaria (step 3 of WebTree's errand). */
  onArrived: () => void;
  /** The zipline home. */
  onZipline: () => void;
}

const HEADER = "What are you looking to achieve? Rescue a princess? Slay a deadly beast? Become a princess-snatching deadly beast? Something else?";

const snassyBox = personBox((SNASSY_AT.x / AW) * 100, (SNASSY_AT.y / AH) * 100, 10 * SNASSY_AT.s, 19 * SNASSY_AT.s, AW, AH);
const heroBox = personBox((HERO_AT.x / AW) * 100, (HERO_AT.y / AH) * 100, 10 * HERO_AT.s, 14 * HERO_AT.s, AW, AH);

/**
 * The Armillaria: a clearing with a huge honey fungus and Snassy the Warlock, who explains that players from other
 * dimensions all read and write the same page. The page is the board of the backend (see lib/quest/armillaria.ts).
 */
export function QuestArmillaria({ carrying, onArrived, onZipline }: QuestArmillariaProps) {
  useBagScreen("armillaria", {});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arrivedRef = useRef(onArrived);
  arrivedRef.current = onArrived;
  useEffect(() => {
    arrivedRef.current();
  }, []);
  useEffect(() => {
    const cv = canvasRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      drawArmillaria(g, (now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const { identity, isAuthenticated } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  const nameInfo = useSpeedRunName();
  const saveName = useSaveSpeedRunName();
  const [page, setPage] = useState(0);
  const [reading, setReading] = useState(false);
  const { posts, unavailable, loading, refetch } = useArmillariaPosts(reading);
  const { post, remove } = useWriteArmillaria();
  const [text, setText] = useState("");
  const [nameText, setNameText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(() => isWriteLocked(who));
  useEffect(() => setLocked(isWriteLocked(who)), [who]);

  const heavy = carrying ? DISTRACTION_INFO[carrying].name : null;
  const speech = useMemo(
    () => [
      "Welcome, traveller. I am Snassy the Warlock, and this great fungus is the Armillaria.",
      "Players come here from many different dimensions. Each of you walks a different road, yet you all read and write the same page.",
      heavy
        ? `But you are carrying a distraction (${heavy}). While you carry one you cannot read or write. Open your bag and put it down first.`
        : "Tap Read the page to see what the others wrote. You may leave a few words of your own, too.",
    ],
    [heavy],
  );

  const submit = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    const r: PostOutcome = await post(t);
    setBusy(false);
    setNote(outcomeText[r]);
    if (r === "ok") {
      setText("");
      setWriteLocked(who, true);
      setLocked(true);
    }
  };
  const submitName = async () => {
    const n = nameText.trim();
    if (n.length < 2 || n.length > 20 || busy) {
      setNote("A name needs 2 to 20 characters.");
      return;
    }
    setBusy(true);
    const ok = await saveName(n);
    setBusy(false);
    setNote(ok ? null : "That name was not accepted.");
  };

  const canWrite = isAuthenticated && !!nameInfo.name && !heavy && !locked && !unavailable;

  return (
    <CanyonFrame ratio={AW / AH} ocid="quest.armillaria">
      <canvas ref={canvasRef} width={AW} height={AH} className="block w-full" style={{ imageRendering: "pixelated" }} aria-label="A clearing at dusk with a huge glowing fungus, the Armillaria. Snassy the Warlock stands beside it." />
      <FrameTop>
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs">The Armillaria</span>
        <BagButton ocid="quest.armillaria.bag" />
      </FrameTop>
      {!reading && page < speech.length && (
        <ComicBubble speaker={snassyBox} avoid={[heroBox]} name="Snassy" onNext={() => setPage((p) => p + 1)} nextLabel={page < speech.length - 1 ? "Next" : "Done"} ocid="quest.armillaria.snassy">
          {speech[page]}
        </ComicBubble>
      )}
      {!reading && (
        <FrameBottom>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={frameGold} disabled={!!heavy} onClick={() => { setNote(null); setReading(true); void refetch(); }} data-ocid="quest.armillaria.read">
              Read the page
            </button>
            <button type="button" className={frameBtn} onClick={() => setPage(0)} data-ocid="quest.armillaria.talk">
              Talk to Snassy
            </button>
            <button type="button" className={frameBtn} onClick={() => { setWriteLocked(who, false); onZipline(); }} data-ocid="quest.armillaria.zipline">
              Take the zipline home
            </button>
            {heavy && <span className="rounded-full border border-amber-200/50 bg-black/60 px-2 py-0.5 text-xs text-amber-100">You carry a distraction ({heavy}): put it down to read or write.</span>}
          </div>
        </FrameBottom>
      )}
      {reading && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-2" data-ocid="quest.armillaria.page">
          <div className="flex max-h-full w-full max-w-xl flex-col gap-2 rounded-2xl border-4 border-amber-900 bg-amber-50 p-3 text-stone-900 shadow-xl">
            <p className="text-sm font-semibold leading-snug">{HEADER}</p>
            {canWrite ? (
              <div className="space-y-1">
                <textarea
                  value={text}
                  maxLength={POST_MAX}
                  onChange={(e) => setText(e.target.value)}
                  rows={2}
                  placeholder="Write your few words here"
                  aria-label="Your words for the page"
                  data-ocid="quest.armillaria.input"
                  className="w-full rounded-lg border-2 border-stone-900 bg-white px-2 py-1 text-sm"
                />
                <div className="flex items-center gap-2 text-xs">
                  <span>{text.length}/{POST_MAX}</span>
                  <button type="button" disabled={busy || text.trim().length === 0} onClick={() => void submit()} data-ocid="quest.armillaria.post" className="rounded-lg border-2 border-stone-900 bg-amber-200 px-3 py-1 font-semibold disabled:opacity-40">
                    Write it on the page
                  </button>
                </div>
              </div>
            ) : (
              <p className="rounded-lg bg-stone-200 px-2 py-1 text-xs" data-ocid="quest.armillaria.cannot_write">
                {unavailable
                  ? "The page is not ready yet."
                  : !isAuthenticated
                    ? "Only signed-in players can write. You can read as much as you like."
                    : !nameInfo.name
                      ? "Choose the name that goes with your words:"
                      : locked
                        ? "You have written your words. Take the zipline home, then come back to write again."
                        : "You cannot write right now."}
              </p>
            )}
            {isAuthenticated && !nameInfo.name && !nameInfo.loading && !unavailable && (
              <div className="flex items-center gap-2">
                <input value={nameText} maxLength={20} onChange={(e) => setNameText(e.target.value)} aria-label="Your name" data-ocid="quest.armillaria.name" className="min-w-0 flex-1 rounded-lg border-2 border-stone-900 bg-white px-2 py-1 text-sm" />
                <button type="button" disabled={busy} onClick={() => void submitName()} data-ocid="quest.armillaria.save_name" className="rounded-lg border-2 border-stone-900 bg-amber-200 px-3 py-1 text-sm font-semibold">
                  Save name
                </button>
              </div>
            )}
            {note && <p className="text-xs font-semibold text-red-800" data-ocid="quest.armillaria.note">{note}</p>}
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto rounded-lg border-2 border-stone-900 bg-white p-1" data-ocid="quest.armillaria.list">
              {loading && <li className="px-2 py-1 text-xs">Reading the page...</li>}
              {!loading && posts.length === 0 && <li className="px-2 py-1 text-xs">The page is empty. Be the first to write on it.</li>}
              {posts.map((p) => (
                <li key={String(p.id)} className="rounded-md border border-stone-300 px-2 py-1 text-sm">
                  <span className="text-xs text-stone-600">
                    <b>{p.name}</b> · {postDate(p.at)}
                  </span>
                  <p className="break-words">{p.text}</p>
                  {p.mine && (
                    <button type="button" onClick={async () => { if (await remove(p.id)) setNote(null); else setNote(outcomeText.error); }} data-ocid="quest.armillaria.delete" className="mt-0.5 text-xs underline">
                      Delete mine
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setReading(false)} data-ocid="quest.armillaria.close" className="self-end rounded-lg border-2 border-stone-900 bg-white px-3 py-1 text-sm">
              Close the page
            </button>
          </div>
        </div>
      )}
    </CanyonFrame>
  );
}
