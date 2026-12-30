/**
 * background-music — one looping-playlist audio element for the whole app.
 *
 * - Off by default. On/off and the chosen track are remembered in localStorage.
 * - Picking a track turns the music on and plays it; when it ends the next
 *   track starts (wrapping round).
 * - Quiet, so the pieces' spoken lines stay clear.
 * - If the browser blocks autoplay (e.g. music was left on last visit), it
 *   waits for the first tap or key press and then starts.
 */
import { MUSIC_TRACKS, trackById, trackFile } from "./music-tracks";

const BASE = "/audio/music/";
const VOLUME = 0.22;
const ON_KEY = "bg-music-on";
const TRACK_KEY = "bg-music-track";
const SHUFFLE_KEY = "bg-music-shuffle";

export interface MusicState {
  enabled: boolean;
  trackId: number;
  shuffle: boolean;
}

function readState(): MusicState {
  let enabled = false;
  let trackId = MUSIC_TRACKS[0]?.id ?? 1;
  let shuffle = false;
  try {
    enabled = localStorage.getItem(ON_KEY) === "1";
    const saved = Number(localStorage.getItem(TRACK_KEY));
    if (trackById(saved)) trackId = saved;
    shuffle = localStorage.getItem(SHUFFLE_KEY) === "1";
  } catch {
    // Storage unavailable: defaults apply for this visit.
  }
  return { enabled, trackId, shuffle };
}

function persist(): void {
  try {
    localStorage.setItem(ON_KEY, state.enabled ? "1" : "0");
    localStorage.setItem(TRACK_KEY, String(state.trackId));
    localStorage.setItem(SHUFFLE_KEY, state.shuffle ? "1" : "0");
  } catch {
    // Storage unavailable: the choice still works for this visit.
  }
}

let state: MusicState = readState();
const listeners = new Set<() => void>();
let audio: HTMLAudioElement | null = null;
let waitingForGesture = false;

function emit(): void {
  state = { ...state };
  for (const l of listeners) l();
}

export function getMusicState(): MusicState {
  return state;
}

export function subscribeMusic(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function ensureAudio(): HTMLAudioElement | null {
  if (audio) return audio;
  if (typeof Audio === "undefined") return null;
  audio = new Audio();
  audio.volume = VOLUME;
  audio.preload = "none";
  audio.addEventListener("ended", () => {
    if (state.enabled) nextTrack();
  });
  return audio;
}

function waitForGesture(): void {
  if (waitingForGesture || typeof window === "undefined") return;
  waitingForGesture = true;
  const events = ["pointerdown", "keydown", "touchstart"] as const;
  const retry = () => {
    for (const e of events) window.removeEventListener(e, retry);
    waitingForGesture = false;
    if (state.enabled) playCurrent();
  };
  for (const e of events) window.addEventListener(e, retry);
}

function playCurrent(): void {
  const a = ensureAudio();
  const t = trackById(state.trackId);
  if (!a || !t) return;
  const src = BASE + trackFile(t.id);
  if (!a.src.endsWith(src)) a.src = src;
  try {
    const p = a.play();
    if (p && typeof p.catch === "function") p.catch(() => waitForGesture());
  } catch {
    waitForGesture();
  }
}

export function setMusicEnabled(value: boolean): void {
  state.enabled = value;
  persist();
  if (value) playCurrent();
  else audio?.pause();
  emit();
}

/** Choose a track; this also switches the music on. */
export function selectTrack(id: number): void {
  if (!trackById(id)) return;
  const same = state.trackId === id && state.enabled;
  state.trackId = id;
  state.enabled = true;
  persist();
  if (!same) playCurrent();
  emit();
}

/** Shuffle: the next song is random instead of the next one in the list. */
export function setShuffle(value: boolean): void {
  state.shuffle = value;
  persist();
  emit();
}

export function nextTrack(): void {
  const i = MUSIC_TRACKS.findIndex((t) => t.id === state.trackId);
  let next = MUSIC_TRACKS[(i + 1) % MUSIC_TRACKS.length];
  if (state.shuffle && MUSIC_TRACKS.length > 1) {
    const others = MUSIC_TRACKS.filter((t) => t.id !== state.trackId);
    next = others[Math.floor(Math.random() * others.length)];
  }
  if (next) selectTrack(next.id);
}

// Music left on from a previous visit starts at the first tap or key press.
if (typeof window !== "undefined" && state.enabled) waitForGesture();

/** The address of a track's audio file (for a short piece of music played on top of the app's own, such as a party). */
export function trackUrl(id: number): string {
  return BASE + trackFile(id);
}

/** The ordinary music rests (without being switched off) while something else plays, and goes on after. */
export function holdMusic(): void {
  audio?.pause();
}
export function releaseMusic(): void {
  if (state.enabled) playCurrent();
}
