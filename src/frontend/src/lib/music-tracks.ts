/**
 * music-tracks — the background-music tracks players can choose from, with the
 * credit details shown in the Music window. The audio files live in
 * /audio/music/track-<id>.mp3 and are made by tools/music/get_music.sh.
 *
 * Ids 1-6 match the file names; to swap a track, change its entry here and its
 * line in tools/music/get_music.sh, then run the script again.
 *
 * Licences (all allow commercial use):
 *  - CC0 needs no credit; we show it anyway.
 *  - CC-BY needs the artist, the licence and a link to the source.
 */
export interface MusicTrack {
  id: number;
  title: string;
  artist: string;
  /** Artist page or site, shown as the artist's name link. */
  artistUrl: string;
  licence: string;
  licenceUrl: string;
  /** Short mood label shown in the track list (optional). */
  mood?: string;
  /** The OpenGameArt page the track came from. */
  sourceUrl: string;
}

const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const BY3 = "https://creativecommons.org/licenses/by/3.0/";
const BY4 = "https://creativecommons.org/licenses/by/4.0/";

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 1,
    mood: "Relaxed",
    title: "Gone Fishin'",
    artist: "Memoraphile (You're Perfect Studio)",
    artistUrl: "https://opengameart.org/users/youre-perfect-studio",
    licence: "CC0",
    licenceUrl: CC0,
    sourceUrl: "https://opengameart.org/content/gone-fishin",
  },
  {
    id: 2,
    mood: "Upbeat",
    title: "MrMalice - Itchy",
    artist: "alleycat",
    artistUrl: "https://opengameart.org/users/alleycat",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl: "https://opengameart.org/content/itchy",
  },
  {
    id: 3,
    mood: "Suspense",
    title: "Shadow Protocol (track 1)",
    artist: "IndieDevs",
    artistUrl: "https://opengameart.org/users/indiedevs",
    licence: "CC-BY 3.0",
    licenceUrl: BY3,
    sourceUrl:
      "https://opengameart.org/content/shadow-protocol-free-royalty-free-10-track-stealth-thriller-ost",
  },
  {
    id: 4,
    mood: "Medieval",
    title: "Ala Flair",
    artist: "Alexandr Zhelanov",
    artistUrl: "https://soundcloud.com/alexandr-zhelanov",
    licence: "CC-BY 3.0",
    licenceUrl: BY3,
    sourceUrl: "https://opengameart.org/content/from-flare-project",
  },
  {
    id: 5,
    title: "3am",
    artist: "Yubatake",
    artistUrl: "https://opengameart.org/users/yubatake",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl: "https://opengameart.org/content/3am",
  },
  {
    id: 6,
    mood: "Lo-fi",
    title: "Indigo Dreams (track 1)",
    artist: "purrplecat",
    artistUrl: "https://opengameart.org/users/purrplecat",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl:
      "https://opengameart.org/content/purrple-cat-indigo-dreams-lofi-album",
  },
  {
    id: 7,
    mood: "Medieval",
    title: "Middel Weie",
    artist: "Yubatake",
    artistUrl: "https://opengameart.org/users/yubatake",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl: "https://opengameart.org/content/middel-weie",
  },
  {
    id: 8,
    mood: "Heavy metal",
    title: "Dragged Through Hellfire",
    artist: "Zander Noriega",
    artistUrl: "https://soundcloud.com/zander-noriega",
    licence: "CC-BY 3.0",
    licenceUrl: BY3,
    sourceUrl: "https://opengameart.org/content/dragged-through-hellfire",
  },
  {
    id: 9,
    mood: "Heavy metal",
    title: "Abelian",
    artist: "Zander Noriega",
    artistUrl: "https://soundcloud.com/zander-noriega",
    licence: "CC-BY 3.0",
    licenceUrl: BY3,
    sourceUrl: "https://opengameart.org/content/abelian",
  },
  {
    id: 10,
    mood: "Poppy",
    title: "Chippey",
    artist: "Den Chaser",
    artistUrl: "https://chasersgaming.itch.io/",
    licence: "CC0",
    licenceUrl: CC0,
    sourceUrl: "https://opengameart.org/content/chippey",
  },
  {
    id: 11,
    mood: "Short loop",
    title: "Clocktower",
    artist: "KiluaBoy",
    artistUrl: "https://soundcloud.com/kilua-boy",
    licence: "CC0",
    licenceUrl: CC0,
    sourceUrl: "https://opengameart.org/content/clocktower-clockwise-clockwork-time-passing-loop",
  },
  {
    id: 12,
    mood: "Calm",
    title: "On Patrol",
    artist: "Section 31-Tech",
    artistUrl: "http://s31tech.org",
    licence: "CC0",
    licenceUrl: CC0,
    sourceUrl: "https://opengameart.org/content/on-patrol",
  },
  {
    id: 13,
    mood: "Electronic",
    title: "Heavy Steroid Use",
    artist: "Section 31-Tech",
    artistUrl: "http://s31tech.org",
    licence: "CC0",
    licenceUrl: CC0,
    sourceUrl: "https://opengameart.org/content/heavy-steroid-use",
  },
  {
    id: 14,
    mood: "Chiptune",
    title: "Don't Ever Say I Didn't Do Nothing",
    artist: "Chance de la Soul",
    artistUrl: "https://opengameart.org/users/chance-de-la-soul",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl: "https://opengameart.org/content/dont-ever-say-i-didnt-do-nothing",
  },
  {
    id: 15,
    title: "Nananeigh",
    artist: "Chance de la Soul (Amiga Deluxe)",
    artistUrl: "https://amigadeluxe.bandcamp.com/album/epilogue",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl: "https://opengameart.org/content/nananeigh",
  },
  {
    id: 16,
    title: "The Tuna",
    artist: "Chance de la Soul (Amiga Deluxe)",
    artistUrl: "https://amigadeluxe.bandcamp.com/album/epilogue",
    licence: "CC-BY 4.0",
    licenceUrl: BY4,
    sourceUrl: "https://opengameart.org/content/the-tuna",
  },
  {
    id: 17,
    mood: "Peaceful",
    title: "Village Music Isolated",
    artist: "HitCtrl",
    artistUrl: "https://soundcloud.com/hitctrl",
    licence: "CC-BY 3.0",
    licenceUrl: BY3,
    sourceUrl: "https://opengameart.org/content/villagemusicisolated",
  },
  {
    id: 18,
    mood: "Dark",
    title: "Midnight",
    artist: "Anton Revin",
    artistUrl: "https://opengameart.org/users/ar",
    licence: "CC0",
    licenceUrl: CC0,
    sourceUrl: "https://opengameart.org/content/midnight",
  },
  {
    id: 19,
    mood: "Happy",
    title: "Found You (Game Version)",
    artist: "AndyNope",
    artistUrl: "https://opengameart.org/users/andynope",
    licence: "CC-BY 3.0",
    licenceUrl: BY3,
    sourceUrl: "https://opengameart.org/content/found-you-game-version-andynope",
  },
];

export function trackFile(id: number): string {
  return `track-${id}.mp3`;
}

export function trackById(id: number): MusicTrack | undefined {
  return MUSIC_TRACKS.find((t) => t.id === id);
}

/** "https://opengameart.org/content/itchy" -> "opengameart.org/content/itchy" */
export function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
