#!/usr/bin/env bash
# Download the background-music tracks from OpenGameArt and convert them to
# 96 kbps MP3 in src/frontend/public/audio/music/track-<id>.mp3.
# Run from the repo root:  bash tools/music/get_music.sh
# Tracks already converted are skipped, so reruns only fetch new ones.
# Track ids match src/frontend/src/lib/music-tracks.ts.
set -u
OUT=src/frontend/public/audio/music
BASE=https://opengameart.org/sites/default/files
mkdir -p "$OUT"
TMP=$(mktemp -d)
ok=0; bad=0

get() { # id remote-file-name (url-encoded)
  local id=$1 name=$2 src
  src="$TMP/src-$id"
  if [ -s "$OUT/track-$id.mp3" ]; then echo "== track $id: already there"; ok=$((ok+1)); return; fi
  echo "== track $id: $name"
  if curl -fsSL "$BASE/$name" -o "$src" \
     && ffmpeg -loglevel error -y -i "$src" -vn -ac 2 -ar 44100 -b:a 96k "$OUT/track-$id.mp3"; then
    ok=$((ok+1)); ls -lh "$OUT/track-$id.mp3" | awk '{print "   saved", $5}'
  else
    bad=$((bad+1)); echo "   FAILED"
  fi
}

get 1 "gone_fishin_by_memoraphile_CC0_0.mp3"
get 2 "MrMalice%20-%20Itchy.mp3"
get 3 "amm_shadow-protocol_track_1.mp3"
get 4 "Ala%20Flair.ogg"
get 5 "3am.ogg"
get 6 "01_indigo_dreams_0.mp3"
get 7 "MiddelWeie.ogg"
get 8 "Zander%20Noriega%20-%20Dragged%20Through%20Hellfire.mp3"
get 9 "Zander%20Noriega%20-%20Abelian.mp3"
get 10 "song.mp3.mp3"
get 11 "WeHaveTimeO.ogg"
get 12 "S31-On%20Patrol.ogg"
get 13 "S31-Heavy%20Steroid%20Use.ogg"
get 14 "Don%27t%20Ever%20Say%20I%20Didn%27t%20Do%20Nothing.wav"
get 15 "nananeigh.wav"
get 16 "the_tuna.wav"
get 17 "Village_Music_Isolated.mp3"
get 18 "Midnight.mp3"
get 19 "found_you_-_andynope.mp3"

rm -rf "$TMP"
echo "done: $ok saved, $bad failed"
du -sh "$OUT"
