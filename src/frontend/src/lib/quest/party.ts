/**
 * The dopamine party. A shot turns the place where it is drunk into a party for as long as one song lasts: the song
 * is one of the app's own tracks, the picture is washed in colour waves that follow the song's mood, everybody
 * dances (even what normally hunts the hero), and nothing can hurt him.
 */
import { holdMusic, releaseMusic, trackUrl } from "../background-music";
import { MUSIC_TRACKS, trackById } from "../music-tracks";
import { type PartyMood, endParty, partyActive, startParty, subscribePowers } from "./powers";

/** Which waves a song gets, by the mood label it carries in the track list. */
export function moodOf(label?: string): PartyMood {
  switch (label) {
    case "Upbeat":
    case "Poppy":
    case "Happy":
    case "Chiptune":
    case "Medieval":
      return "happy";
    case "Electronic":
    case "Lo-fi":
    case "Short loop":
      return "neon";
    case "Heavy metal":
    case "Dark":
    case "Suspense":
      return "metal";
    default:
      // Relaxed, Calm, Peaceful, and the tracks with no label.
      return "chill";
  }
}

let audio: HTMLAudioElement | null = null;
let last = 0;

/** A random song, never the one before. */
export function pickParty(): number {
  const ids = MUSIC_TRACKS.map((t) => t.id).filter((i) => i !== last);
  const id = ids[Math.floor(Math.random() * ids.length)] ?? MUSIC_TRACKS[0].id;
  last = id;
  return id;
}

/** Start the party with a song (a random one when none is given). Returns the song's title. */
export function drinkParty(id: number = pickParty()): string {
  stopParty();
  const t = trackById(id);
  const mood = moodOf(t?.mood);
  // Until the file says how long it is, the party lasts two minutes (and is cut to the real length then).
  startParty({ trackId: id, mood, seconds: 120, title: t?.title ?? "A song" });
  if (typeof Audio === "undefined") return t?.title ?? "A song";
  holdMusic();
  const a = new Audio(trackUrl(id));
  a.volume = 0.6;
  audio = a;
  a.addEventListener("loadedmetadata", () => {
    if (audio === a && Number.isFinite(a.duration) && a.duration > 1) startParty({ trackId: id, mood, seconds: a.duration, title: t?.title ?? "A song" });
  });
  a.addEventListener("ended", () => {
    if (audio === a) stopParty();
  });
  // The party can also end without the song (a new life, or a silent party whose clock ran out): then the song stops too.
  const off = subscribePowers(() => {
    if (audio !== a) off();
    else if (!partyActive()) {
      off();
      stopParty();
    }
  });
  a.addEventListener("error", () => {
    // No sound (the file is missing or blocked): the party still lasts, on the silent clock.
  });
  try {
    const p = a.play();
    if (p && typeof p.catch === "function") p.catch(() => undefined);
  } catch {
    // Autoplay was refused: the colours and the dancing go on without sound.
  }
  return t?.title ?? "A song";
}

/** End the party now (the song stops, the ordinary music goes on). */
export function stopParty(): void {
  const a = audio;
  audio = null;
  if (a) {
    a.pause();
    a.src = "";
    releaseMusic();
  }
  endParty();
}
