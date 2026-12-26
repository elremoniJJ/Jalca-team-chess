import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DistractionId } from "../lib/quest/distractions";
import { AH, AW, ArmillariaScene, SNASSY } from "../lib/quest/forum/armillaria-art";
import { blockHeroFx } from "../lib/quest/forum/art";
import { JUMP_FROM, POST_MAX, isWriteLocked, outcomeText, postDate, setWriteLocked, useArmillariaPage, useWriteArmillaria } from "../lib/quest/armillaria";
import { CanyonFrame, FrameBottom, FrameTop, personBox } from "./CanyonFrame";
import { ComicBubble } from "./ComicBubble";
import { BagButton, useBagScreen } from "./InventoryBag";

interface QuestArmillariaProps {
  /** The distraction the player carries, if any (it makes no difference to reading and writing). */
  carrying?: DistractionId | null;
  /** The bag is open: the clearing holds still. */
  paused?: boolean;
  /** The player is on the Armillaria (step 3 of WebTree's errand). */
  onArrived: () => void;
  /** The zipline home. */
  onZipline: () => void;
}

const HEADER = "What are you looking to achieve? Rescue a princess? Slay a deadly beast? Become a princess-snatching deadly beast? Something else?";

const snassyBox = personBox((SNASSY.x / AW) * 100, (SNASSY.y / AH) * 100, 24, 46, AW, AH);

/** A hand-made sheet of cured fungus: pale leather, dark veins, ragged edges, and ink that has soaked in. */
const SHEET_STYLE: React.CSSProperties = {
  background:
    "radial-gradient(ellipse at 18% 12%, rgba(255,246,206,.55), transparent 46%), radial-gradient(ellipse at 84% 88%, rgba(120,76,34,.38), transparent 52%), url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.045 .09' numOctaves='4' seed='7'/><feColorMatrix values='0 0 0 0 .42  0 0 0 0 .27  0 0 0 0 .12  0 0 0 1.15 -.42'/></filter><rect width='260' height='260' filter='url(%23n)'/></svg>\"), #d6b886",
  borderRadius: "14px 22px 12px 26px / 24px 12px 28px 14px",
  boxShadow: "inset 0 0 38px rgba(92,56,22,.55), 0 6px 18px rgba(0,0,0,.6)",
  color: "#2a1608",
  fontFamily: "Georgia, 'Times New Roman', serif",
};

/**
 * The Armillaria: a small clearing to walk around (see armillaria-art.ts). A giant honey fungus carries the board, a
 * sheet of cured fungus. Snassy the Warlock explains it when tapped, and a zipline post at the edge leads home.
 */
export function QuestArmillaria({ paused = false, onArrived, onZipline }: QuestArmillariaProps) {
  useBagScreen("armillaria", {});
  useEffect(() => blockHeroFx(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scene = useMemo(() => new ArmillariaScene(), []);
  const [banner, setBanner] = useState("");
  const [talk, setTalk] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const cb = useRef({ onArrived, onZipline });
  cb.current = { onArrived, onZipline };
  const overlayOpen = talk !== null || reading;
  scene.paused = paused || overlayOpen;

  useEffect(() => {
    cb.current.onArrived();
  }, []);
  useEffect(() => {
    const cv = canvasRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    let raf = 0;
    let last = performance.now();
    let lastBanner = "";
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      scene.update(dt);
      scene.draw(g);
      const b = scene.hud().banner;
      if (b !== lastBanner) {
        lastBanner = b;
        setBanner(b);
      }
      if (scene.request === "talk") {
        scene.request = "";
        setTalk(0);
      } else if (scene.request === "read") {
        scene.request = "";
        setReading(true);
      }
      if (scene.exit === "zipline") {
        scene.exit = "";
        setWriteLocked(whoRef.current, false);
        cb.current.onZipline();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  const { identity, isAuthenticated } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  const whoRef = useRef(who);
  whoRef.current = who;
  const [center, setCenter] = useState<bigint | null>(null);
  const [focusId, setFocusId] = useState<bigint | null>(null);
  const [jump, setJump] = useState("");
  const { page, unavailable, loading, refetch } = useArmillariaPage(reading, center);
  const posts = page.posts;
  const listRef = useRef<HTMLUListElement | null>(null);
  const { post, remove } = useWriteArmillaria();
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(() => isWriteLocked(who));
  useEffect(() => setLocked(isWriteLocked(who)), [who]);
  useEffect(() => {
    if (reading) void refetch();
  }, [reading, refetch]);
  // Opening the sheet always starts at the newest entries.
  useEffect(() => {
    if (!reading) {
      setCenter(null);
      setFocusId(null);
      setJump("");
    }
  }, [reading]);
  // After a jump, bring the chosen entry to the middle of the list.
  useEffect(() => {
    if (focusId === null || loading) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-entry="${String(focusId)}"]`);
    el?.scrollIntoView({ block: "center" });
  }, [focusId, loading, page]);
  const goTo = () => {
    const n = Number.parseInt(jump.replace(/\D/g, ""), 10);
    if (!Number.isFinite(n)) return;
    // A number above the highest goes to the highest; below 1 goes to 1.
    const want = BigInt(Math.max(1, n));
    const id = want > page.highest ? page.highest : want;
    if (id < 1n) return;
    setCenter(id);
    setFocusId(id);
    setJump(String(id));
  };
  const older = () => {
    const last = posts[posts.length - 1];
    if (!last || last.id <= 1n) return;
    setFocusId(null);
    setCenter(last.id > 21n ? last.id - 20n : 1n);
  };
  const newer = () => {
    const first = posts[0];
    if (!first) return;
    setFocusId(null);
    setCenter(first.id + 21n > page.highest ? null : first.id + 21n);
  };

  const speech = [
    "Welcome, traveller. I am Snassy the Warlock, and this great fungus is the Armillaria.",
    "Players come here from many different dimensions. Each walks a different road, yet you all read and write the same sheet.",
    "Read what the others wrote, and write your own few words. It does not matter what you carry.",
    "When you have had enough, look for the zipline post at the edge of the clearing. It will carry you home.",
  ];

  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    scene.tap(((e.clientX - r.left) / r.width) * AW, ((e.clientY - r.top) / r.height) * AH);
  };

  const submit = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    const r = await post(t);
    setBusy(false);
    setNote(outcomeText[r]);
    if (r === "ok") {
      setText("");
      setCenter(null);
      setFocusId(null);
      setWriteLocked(who, true);
      setLocked(true);
    }
  };

  const canWrite = isAuthenticated && !locked && !unavailable;

  return (
    <CanyonFrame ratio={AW / AH} ocid="quest.armillaria">
      <canvas
        ref={canvasRef}
        width={AW}
        height={AH}
        onPointerDown={tap}
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated" }}
        data-ocid="quest.armillaria.map"
        aria-label="A clearing at dusk with a huge glowing fungus, the Armillaria. Snassy the Warlock stands beside it. Tap the ground to walk."
      />
      <FrameTop>
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs">The Armillaria</span>
        <BagButton ocid="quest.armillaria.bag" />
      </FrameTop>
      {banner && (
        <FrameBottom>
          <div className="flex justify-center">
            <p className="pointer-events-none rounded-full border border-amber-200/50 bg-black/70 px-3 py-1 text-xs text-amber-100" data-ocid="quest.armillaria.banner">
              {banner}
            </p>
          </div>
        </FrameBottom>
      )}
      {talk !== null && (
        <ComicBubble speaker={snassyBox} name="Snassy" onNext={() => setTalk(talk + 1 < speech.length ? talk + 1 : null)} nextLabel={talk + 1 < speech.length ? "Next" : "Done"} ocid="quest.armillaria.snassy">
          {speech[talk]}
        </ComicBubble>
      )}
      {reading && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-2" data-ocid="quest.armillaria.page" onPointerDown={(e) => e.target === e.currentTarget && setReading(false)}>
          <div className="flex max-h-full w-full max-w-xl flex-col gap-2 p-4" style={SHEET_STYLE}>
            <p className="text-[15px] font-bold italic leading-snug">{HEADER}</p>
            {Number(page.count) > JUMP_FROM && (
              <div className="flex items-center gap-2 text-xs" data-ocid="quest.armillaria.jump">
                <label htmlFor="arm-jump" className="italic">Go to entry</label>
                <input
                  id="arm-jump"
                  inputMode="numeric"
                  value={jump}
                  maxLength={6}
                  onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && goTo()}
                  placeholder={`1 - ${String(page.highest)}`}
                  data-ocid="quest.armillaria.jump_input"
                  className="w-24 border-0 border-b-2 border-[#3a2210] bg-[#e8d2a4]/40 px-1 py-0.5 text-[16px] italic focus:outline-none"
                  style={{ color: "#1c0e04" }}
                />
                <button type="button" onClick={goTo} disabled={jump.length === 0} data-ocid="quest.armillaria.jump_go" className="rounded border-2 border-[#3a2210] px-2 py-0.5 font-bold disabled:opacity-40">
                  Go
                </button>
              </div>
            )}
            <ul ref={listRef} className="min-h-0 flex-1 space-y-1.5 overflow-y-auto border-y border-[#5a3a1e]/40 py-2" data-ocid="quest.armillaria.list">
              {posts.length > 0 && posts[0].id < page.highest && (
                <li className="text-center">
                  <button type="button" onClick={newer} data-ocid="quest.armillaria.newer" className="text-xs underline">
                    newer entries
                  </button>
                </li>
              )}
              {loading && <li className="text-sm italic">The ink is still drying...</li>}
              {!loading && unavailable && <li className="text-sm italic">The sheet is blank. Nothing can be written on it yet.</li>}
              {!loading && !unavailable && posts.length === 0 && <li className="text-sm italic">The sheet is bare. Be the first to write on it.</li>}
              {posts.map((p) => (
                <li key={String(p.id)} data-entry={String(p.id)} className={`border-b border-dotted border-[#5a3a1e]/35 pb-1 text-[15px] leading-snug ${focusId === p.id ? "bg-[#c89a50]/35" : ""}`}>
                  <span className="mr-1 text-xs font-bold text-[#5a3a1e]">{`#${String(p.id)}`}</span>
                  <span className="mr-2 text-xs italic text-[#5a3a1e]">{postDate(p.at)}</span>
                  <span className="break-words">{p.text}</span>
                  {p.mine && (
                    <button type="button" onClick={async () => { if (await remove(p.id)) setNote(null); else setNote(outcomeText.error); }} data-ocid="quest.armillaria.delete" className="ml-2 text-xs underline">
                      scratch out
                    </button>
                  )}
                </li>
              ))}
              {posts.length > 0 && posts[posts.length - 1].id > 1n && (
                <li className="text-center">
                  <button type="button" onClick={older} data-ocid="quest.armillaria.older" className="text-xs underline">
                    older entries
                  </button>
                </li>
              )}
            </ul>
            {canWrite ? (
              <div className="space-y-1">
                <textarea
                  value={text}
                  maxLength={POST_MAX}
                  onChange={(e) => setText(e.target.value)}
                  rows={2}
                  placeholder="Write here..."
                  aria-label="Your words for the sheet"
                  data-ocid="quest.armillaria.input"
                  className="w-full resize-none border-0 border-b-2 border-[#3a2210] bg-[#e8d2a4]/40 px-1 py-1 text-[16px] italic leading-6 placeholder:text-[#5a3a1e]/60 focus:outline-none"
                  style={{ fontFamily: "inherit", color: "#1c0e04", backgroundImage: "repeating-linear-gradient(transparent 0 23px, rgba(58,34,16,.3) 23px 24px)" }}
                />
                <div className="flex items-center gap-3 text-xs">
                  <span>{text.length}/{POST_MAX}</span>
                  <button type="button" disabled={busy || text.trim().length === 0} onClick={() => void submit()} data-ocid="quest.armillaria.post" className="rounded border-2 border-[#3a2210] px-3 py-1 font-bold disabled:opacity-40">
                    Burn it in
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm italic" data-ocid="quest.armillaria.cannot_write">
                {unavailable ? "The sheet is not ready yet." : !isAuthenticated ? "Only signed-in players can write on the sheet. You may read all you like." : "You have written your words. Ride the zipline home and come back to write again."}
              </p>
            )}
            {note && <p className="text-xs font-bold text-[#7a1a10]" data-ocid="quest.armillaria.note">{note}</p>}
            <button type="button" onClick={() => setReading(false)} data-ocid="quest.armillaria.close" className="self-end text-sm underline">
              step back
            </button>
          </div>
        </div>
      )}
    </CanyonFrame>
  );
}
