import "@testing-library/jest-dom/vitest";
import { cleanup, configure, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MusicToggle } from "@/components/MusicToggle";
import { MUSIC_TRACKS } from "@/lib/music-tracks";

configure({ testIdAttribute: "data-ocid" });

describe("MusicToggle", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() =>
      Promise.resolve(),
    );
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  it("shows the artist of every track and the credits table", async () => {
    const user = userEvent.setup();
    render(<MusicToggle />);
    await user.click(screen.getByTestId("board_toolbar.music.tracks_button"));
    const panel = screen.getByTestId("music.panel");
    for (const t of MUSIC_TRACKS) {
      expect(within(panel).getByTestId(`music.track.${t.id}`)).toHaveTextContent(
        t.artist,
      );
    }
    const table = within(panel).getByTestId("music.credits.table");
    expect(table).toHaveTextContent("opengameart.org/content/itchy");
  });

  it("choosing a track switches the music on", async () => {
    const user = userEvent.setup();
    render(<MusicToggle />);
    await user.click(screen.getByTestId("board_toolbar.music.tracks_button"));
    await user.click(screen.getByTestId(`music.track.${MUSIC_TRACKS[1].id}`));
    expect(screen.getByTestId("board_toolbar.music.toggle")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("closes with the close button", async () => {
    const user = userEvent.setup();
    render(<MusicToggle />);
    await user.click(screen.getByTestId("board_toolbar.music.tracks_button"));
    await user.click(screen.getByTestId("music.close_button"));
    expect(screen.queryByTestId("music.panel")).toBeNull();
  });
});
