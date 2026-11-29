import { ListMusic, Music, Shuffle, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  getMusicState,
  selectTrack,
  setMusicEnabled,
  setShuffle,
  subscribeMusic,
} from "../lib/background-music";
import { MUSIC_TRACKS, shortUrl } from "../lib/music-tracks";

const BTN =
  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const LINK = "underline underline-offset-2 hover:text-foreground";

function useMusic() {
  return useSyncExternalStore(subscribeMusic, getMusicState, getMusicState);
}

/** Music on/off beside the Voices switch, plus a button that opens the track list. */
export function MusicToggle() {
  const { enabled } = useMusic();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setMusicEnabled(!enabled)}
        data-ocid="board_toolbar.music.toggle"
        aria-pressed={enabled}
        aria-label={enabled ? "Turn music off" : "Turn music on"}
        className={`${BTN} ${
          enabled
            ? "bg-primary/10 text-primary border border-primary/30"
            : "bg-background text-muted-foreground border border-border hover:bg-muted"
        }`}
      >
        <Music className="size-3.5" />
        <span>Music</span>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-ocid="board_toolbar.music.tracks_button"
        aria-label="Choose a music track and see credits"
        className={`${BTN} bg-background text-muted-foreground border border-border hover:bg-muted hover:text-foreground`}
      >
        <ListMusic className="size-3.5" />
        <span className="sr-only sm:not-sr-only">Tracks</span>
      </button>
      {open && <MusicPanel onClose={() => setOpen(false)} />}
    </>
  );
}

function MusicPanel({ onClose }: { onClose: () => void }) {
  const { enabled, trackId, shuffle } = useMusic();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-background/70 p-4"
      onClick={onClose}
      data-ocid="music.backdrop"
    >
      <div
        role="dialog"
        aria-label="Music"
        data-ocid="music.panel"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-background p-4 text-foreground shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Music</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close music window"
            data-ocid="music.close_button"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMusicEnabled(!enabled)}
          aria-pressed={enabled}
          data-ocid="music.power.toggle"
          className={`${BTN} ${
            enabled
              ? "bg-primary/10 text-primary border border-primary/30"
              : "bg-background text-muted-foreground border border-border hover:bg-muted"
          }`}
        >
          <Music className="size-3.5" />
          <span>{enabled ? "Music is on" : "Music is off"}</span>
        </button>
        <button
          type="button"
          onClick={() => setShuffle(!shuffle)}
          aria-pressed={shuffle}
          data-ocid="music.shuffle.toggle"
          className={`${BTN} ${
            shuffle
              ? "bg-primary/10 text-primary border border-primary/30"
              : "bg-background text-muted-foreground border border-border hover:bg-muted"
          }`}
        >
          <Shuffle className="size-3.5" />
          <span>{shuffle ? "Shuffle on" : "Shuffle off"}</span>
        </button>
        </div>

        <ol className="mb-4 space-y-1.5" data-ocid="music.track_list">
          {MUSIC_TRACKS.map((t, i) => {
            const active = enabled && t.id === trackId;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => selectTrack(t.id)}
                  aria-current={active ? "true" : undefined}
                  data-ocid={`music.track.${t.id}`}
                  className={`flex w-full items-baseline gap-2 rounded-md border px-3 py-2 text-left text-sm transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <span className="w-5 shrink-0 text-xs text-muted-foreground">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{t.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t.artist}
                      {t.mood ? ` · ${t.mood}` : ""}
                    </span>
                  </span>
                  {active && <span className="text-xs">Playing</span>}
                </button>
              </li>
            );
          })}
        </ol>

        <h3 className="mb-2 text-sm font-semibold">Music credits</h3>
        <table
          className="hidden w-full text-left text-xs sm:table"
          data-ocid="music.credits.table"
        >
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-medium">#</th>
              <th className="py-1 pr-2 font-medium">Track</th>
              <th className="py-1 pr-2 font-medium">Artist</th>
              <th className="py-1 pr-2 font-medium">Licence</th>
              <th className="py-1 font-medium">Source</th>
            </tr>
          </thead>
          <tbody>
            {MUSIC_TRACKS.map((t, i) => (
              <tr key={t.id} className="border-t border-border align-top">
                <td className="py-1.5 pr-2">{i + 1}</td>
                <td className="py-1.5 pr-2">{t.title}</td>
                <td className="py-1.5 pr-2">
                  <a href={t.artistUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {t.artist}
                  </a>
                </td>
                <td className="py-1.5 pr-2">
                  <a href={t.licenceUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {t.licence}
                  </a>
                </td>
                <td className="break-all py-1.5">
                  <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {shortUrl(t.sourceUrl)}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="space-y-2 text-xs sm:hidden" data-ocid="music.credits.cards">
          {MUSIC_TRACKS.map((t, i) => (
            <li key={t.id} className="rounded-md border border-border p-2">
              <div className="font-medium">
                {i + 1}. {t.title}
              </div>
              <div>
                <a href={t.artistUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {t.artist}
                </a>
                {" · "}
                <a href={t.licenceUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {t.licence}
                </a>
              </div>
              <a
                href={t.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`${LINK} break-all`}
              >
                {shortUrl(t.sourceUrl)}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Music from OpenGameArt.org, converted to MP3 for web playback.
        </p>
      </div>
    </div>,
    document.body,
  );
}

export default MusicToggle;
