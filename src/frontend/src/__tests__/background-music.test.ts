import { beforeEach, describe, expect, it, vi } from "vitest";
import { MUSIC_TRACKS, shortUrl, trackFile } from "@/lib/music-tracks";

describe("music tracks", () => {
  it("has at most 24 tracks with unique ids and complete credits", () => {
    expect(MUSIC_TRACKS.length).toBeGreaterThan(0);
    expect(MUSIC_TRACKS.length).toBeLessThanOrEqual(24);
    expect(new Set(MUSIC_TRACKS.map((t) => t.id)).size).toBe(
      MUSIC_TRACKS.length,
    );
    for (const t of MUSIC_TRACKS) {
      expect(t.title).not.toBe("");
      expect(t.artist).not.toBe("");
      expect(t.licence).not.toBe("");
      expect(t.sourceUrl).toMatch(/^https:\/\/opengameart\.org\/content\//);
      expect(trackFile(t.id)).toBe(`track-${t.id}.mp3`);
    }
  });
  it("shortens links for display", () => {
    expect(shortUrl("https://opengameart.org/content/itchy")).toBe(
      "opengameart.org/content/itchy",
    );
  });
});

describe("background music state", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() =>
      Promise.resolve(),
    );
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  it("is off by default and starts on the first track", async () => {
    const m = await import("@/lib/background-music");
    expect(m.getMusicState()).toEqual({
      enabled: false,
      trackId: MUSIC_TRACKS[0].id,
      shuffle: false,
    });
  });

  it("selecting a track switches music on and remembers it", async () => {
    const m = await import("@/lib/background-music");
    const id = MUSIC_TRACKS[2].id;
    m.selectTrack(id);
    expect(m.getMusicState()).toEqual({
      enabled: true,
      trackId: id,
      shuffle: false,
    });
    expect(localStorage.getItem("bg-music-on")).toBe("1");
    expect(localStorage.getItem("bg-music-track")).toBe(String(id));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it("turns off and ignores unknown tracks", async () => {
    const m = await import("@/lib/background-music");
    m.setMusicEnabled(true);
    m.selectTrack(999);
    expect(m.getMusicState().trackId).toBe(MUSIC_TRACKS[0].id);
    m.setMusicEnabled(false);
    expect(m.getMusicState().enabled).toBe(false);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it("next track wraps round the list", async () => {
    const m = await import("@/lib/background-music");
    m.selectTrack(MUSIC_TRACKS[MUSIC_TRACKS.length - 1].id);
    m.nextTrack();
    expect(m.getMusicState().trackId).toBe(MUSIC_TRACKS[0].id);
  });

  it("shuffle picks a different track and is remembered", async () => {
    const m = await import("@/lib/background-music");
    m.setShuffle(true);
    expect(localStorage.getItem("bg-music-shuffle")).toBe("1");
    const from = m.getMusicState().trackId;
    m.setMusicEnabled(true);
    for (let i = 0; i < 20; i++) {
      const before = m.getMusicState().trackId;
      m.nextTrack();
      expect(m.getMusicState().trackId).not.toBe(before);
    }
    expect(from).toBeDefined();
  });
});
