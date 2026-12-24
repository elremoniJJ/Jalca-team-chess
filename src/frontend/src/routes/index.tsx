import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Sprite } from "../components/Sprite";
import {
  SPRITES,
  SPRITE_SETS,
  spriteSetOf,
  readChosenSprite,
  writeChosenSprite,
} from "../lib/sprites";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createRoute, useNavigate } from "@tanstack/react-router";
import { Compass, Eye, LogIn, Swords } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type GameStateSnapshot, WalletSource } from "../backend";
import { MusicToggle } from "../components/MusicToggle";
import { OpenChatIcon } from "../components/OpenChatIcon";
import { HeroPortrait } from "../components/HeroPortrait";
import { Wordmark } from "../components/Wordmark";
import { type HeroGender, readHeroGender, writeHeroGender } from "../lib/quest/hero-gender";
import {
  clearRankedIdentity,
  clearRankedSession,
  generateRankedKey,
  readRankedIdentity,
  setRankedIdentity,
  setRankedSession,
  startSpectating,
  useGuestIdentity,
} from "../hooks/use-guest-identity";
import { useTheme } from "../hooks/use-theme";
import { unlockAudio } from "../lib/audio-unlock";
import { getActor, useActorState } from "../lib/backend-actor";
import {
  readGuidePref,
  writeGuidePending,
  writeGuidePref,
} from "../lib/guide-preference";
import { getGamePollMs } from "../lib/poll-interval";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LoginRoute,
});

/**
 * Translates a ranked-login failure into plain words for the player.
 *
 * The backend traps (Runtime.trap) rather than returning a typed rejection, so
 * the caught error is a generic Error whose `message` is the trap string. We
 * match the known rejection reasons and return a plain-language explanation;
 * any unrecognised reason falls back to a clear generic message so the failure
 * is never silent.
 */
export function describeRankedLoginError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const message = raw.toLowerCase();

  if (message.includes("already in use by a guest")) {
    return "That name is already in use by a guest. Sign in as a guest or pick another name.";
  }
  if (message.includes("bound to a different internet identity")) {
    return "That name is already linked to a different Internet Identity account. Pick another name.";
  }
  if (message.includes("bound to an internet identity account")) {
    return "That name is linked to an Internet Identity account. Sign in with Internet Identity to use it.";
  }
  if (message.includes("invalid roster key")) {
    return "This sign-in key is not valid. Please try again.";
  }
  if (message.includes("requires a signed-in internet identity")) {
    return "Ranked play needs a signed-in Internet Identity. Please sign in and try again.";
  }
  return "Could not join the game. Please try again.";
}

function LoginRoute() {
  // The guest key: the guest pseudo-principal from the guest slot
  // (`team-chess-principal`), which `useGuestIdentity()` returns for a
  // non-spectator. Guest login must use this key — never the ranked key from
  // the ranked slot — so a guest join never reuses a ranked identity. The
  // ranked path mints its own key and writes it to the ranked slot separately.
  const guestKey = useGuestIdentity();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    actor,
    isLoading: actorLoading,
    error: actorError,
    retry,
  } = useActorState();
  const { theme } = useTheme();

  // Live "players online" count. Polls getGameState every 1500ms (the same
  // cadence and query key as useGameState on the game route, so the cache is
  // shared). The backend's cleanupStalePlayers removes idle players (lastPing
  // older than 15s) from the players array on every getGameState, so
  // players.length reflects currently-online players. We deliberately count
  // the full array rather than filtering by isFresh: isFresh is a
  // game-readiness flag (a player becomes stale at game conclusion but is
  // still online), so filtering on it would undercount online players.
  const onlineQuery = useQuery({
    queryKey: ["gameState", guestKey],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not initialized");
      return actor.getGameState(guestKey) as Promise<GameStateSnapshot>;
    },
    enabled: !!actor,
    refetchInterval: getGamePollMs(),
  });
  const onlineCount = onlineQuery.data?.players.length ?? 0;
  const [username, setUsername] = useState("");
  const [sprite, setSprite] = useState<string>(() => readChosenSprite());
  const [spriteSet, setSpriteSet] = useState<string>(() =>
    spriteSetOf(readChosenSprite()),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Three entry buttons: Play Battle arena, Spectate Battle arena, Play Quest.
  // Spectating starts at once. The other two open a short "how do you want to
  // play" step (guest or Internet Identity), so there is no separate sign-in
  // button on the page and the character picker never appears or disappears.
  // Quest mode never calls login()/loginRanked(): it runs in the browser and
  // only uses Internet Identity, optionally, to save progress.
  const [entryStep, setEntryStep] = useState<null | "battle" | "quest">(null);
  const [questPending, setQuestPending] = useState(false);
  const [spectating, setSpectating] = useState(false);
  // Which hero Quest mode is played as (male by default).
  const [heroGender, setHeroGender] = useState<HeroGender>(() => readHeroGender());

  // "Show guide" toggle — on by default (an absent tco-guide-pref means true).
  // Persisted to localStorage as a JSON boolean using the same read/write
  // pattern as LeaderboardWindow. When on, a successful guest or ranked login
  // sets tco-guide-pending so the /game route auto-starts the tour.
  const [showGuide, setShowGuide] = useState<boolean>(() => readGuidePref());
  const handleToggleGuide = () => {
    setShowGuide((current) => {
      const next = !current;
      writeGuidePref(next);
      return next;
    });
  };

  // Internet Identity sign-in for ranked play. The player enters a username,
  // taps the Internet Identity option, and signs in with the SAME flow the
  // Story window uses (useInternetIdentity().login()). Once the identity is
  // available we mint a fresh ranked key, write it into the ranked slot, and
  // call loginRanked through the Internet Identity-authenticated actor.
  const { identity, isAuthenticated, isLoggingIn, login, loginError } =
    useInternetIdentity();
  // Set when the player taps the Internet Identity option, so the effect below
  // only runs the ranked login for a deliberate ranked sign-in — never for a
  // restored session or a Story-window sign-in.
  const [rankedPending, setRankedPending] = useState(false);
  // Guards against the effect firing twice for the same sign-in (e.g. a
  // re-render while the identity is already available).
  const rankedStartedRef = useRef(false);

  // Spectator entry point. Persists the spectator flag plus a stable suffix
  // and navigates straight to /game — no actor.login, no cache seeding. The
  // guide is armed when the tour toggle is on. The /game route reads the flag
  // and renders the live game read-only.
  const handleSpectate = () => {
    unlockAudio();
    if (loading) return;
    setError(null);
    setSpectating(true);
    startSpectating();
    // The wizard greets a spectator too when the tour toggle is on.
    if (showGuide) writeGuidePending(true);
    navigate({ to: "/game" });
  };

  // Quest entry: straight to /quest, no game login of any kind.
  const enterQuest = () => {
    unlockAudio();
    navigate({ to: "/quest" });
  };

  // Quest sign-in: after the player taps "Sign in to save progress" and the
  // Internet Identity flow completes, continue into Quest mode.
  useEffect(() => {
    if (!questPending || !isAuthenticated) return;
    setQuestPending(false);
    navigate({ to: "/quest" });
  }, [questPending, isAuthenticated, navigate]);

  // "Play Battle arena": needs a username, then asks guest or ranked.
  const pressBattle = () => {
    unlockAudio();
    if (loading) return;
    if (!username.trim()) {
      setError("Enter a username first.");
      return;
    }
    setError(null);
    setEntryStep("battle");
  };

  // "Play Quest": no username needed, then asks guest or sign in to save.
  const pressQuest = () => {
    unlockAudio();
    setError(null);
    setEntryStep("quest");
  };

  const questGuest = () => {
    setEntryStep(null);
    enterQuest();
  };

  const questSignIn = () => {
    setEntryStep(null);
    unlockAudio();
    if (isAuthenticated) {
      enterQuest();
      return;
    }
    setQuestPending(true);
    login();
  };

  const battleGuest = () => {
    setEntryStep(null);
    void runGuestLogin();
  };

  const battleRanked = () => {
    setEntryStep(null);
    handleRankedLogin();
  };

  // The actual guest login, unchanged. Split out so the confirm step can run it
  // only after the user chooses "Continue as guest".
  const runGuestLogin = async () => {
    // Unlock audio synchronously within this user gesture (the earliest,
    // most reliable one in the app). Must run BEFORE any await so it
    // executes inside the click's microtask window. The window-level
    // listeners in audio-unlock.ts also catch this, but calling
    // unlockAudio() here guarantees the unlock even if the listeners
    // somehow missed the event.
    unlockAudio();
    const trimmed = username.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      // A guest session must never inherit a leftover ranked identity: clear
      // the ranked slot and the ranked session flag BEFORE the guest login, so
      // the guest key is the only identity in play and a stale ranked key can
      // never make this guest session play under it.
      clearRankedIdentity();
      clearRankedSession();
      const actor = await getActor();
      // No wallet address is collected on the login page, so the backend
      // receives null with walletSource=#none.
      const result = await actor.login(
        guestKey,
        trimmed,
        null,
        WalletSource.none,
      );
      // Seed the React Query cache with the post-login snapshot so the game
      // route renders immediately instead of waiting for the first poll.
      // The query key MUST match useGameState's key exactly: guestKey is the
      // same guest key from useGuestIdentity() used in routes/game.tsx.
      if (result?.gameState) {
        queryClient.setQueryData(["gameState", guestKey], result.gameState);
      }
      // Arm the guided tour only when the toggle is on. The flag is read by
      // the /game route, which starts the tour once the board is ready.
      if (showGuide) writeGuidePending(true);
      navigate({ to: "/game" });
    } catch (e) {
      console.error(e);
      setError("Could not join the game. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Ranked sign-in: the player taps the Internet Identity option, which opens
  // the Internet Identity flow. This effect runs the ranked login once the
  // identity becomes available. It mirrors the guest path exactly — same
  // cache seeding, same navigation — but calls loginRanked with the ranked key
  // held in the ranked slot.
  //
  // The key is minted ONLY when the ranked slot is empty, and it is written to
  // the slot BEFORE the login attempt. A failed attempt therefore leaves the
  // slot intact, so a retry reuses the exact same key instead of minting a
  // fresh one. The session flag — not the mere presence of the ranked slot —
  // is what marks this session as ranked, and it is still written only after
  // the backend accepts the login.
  useEffect(() => {
    if (!rankedPending || !isAuthenticated || !identity) return;
    if (rankedStartedRef.current) return;
    const trimmed = username.trim();
    if (!trimmed) return;
    rankedStartedRef.current = true;
    setLoading(true);
    setError(null);
    // Reuse the key already in the ranked slot; mint and persist one only when
    // the slot is empty. Persisting before the attempt is what lets a retry
    // send the same key after a failure.
    const existingKey = readRankedIdentity();
    const rankedKey = existingKey ?? generateRankedKey();
    if (existingKey === null) setRankedIdentity(rankedKey);
    void (async () => {
      try {
        const actor = await getActor();
        const result = await actor.loginRanked(
          rankedKey,
          trimmed,
          null,
          WalletSource.none,
        );
        // The backend accepted the login: mark this session as ranked. The
        // session flag is set only here, after acceptance, so a failed call
        // never marks the session ranked. The ranked slot itself was already
        // written above and is left intact on failure so a retry reuses it.
        setRankedSession();
        if (result?.gameState) {
          queryClient.setQueryData(["gameState", rankedKey], result.gameState);
        }
        // Arm the guided tour only when the toggle is on (same as guest).
        if (showGuide) writeGuidePending(true);
        navigate({ to: "/game" });
      } catch (e) {
        console.error(e);
        setError(describeRankedLoginError(e));
        // The ranked slot is deliberately left intact so the next attempt
        // reuses the same minted key. Reset the guard so a second tap of the
        // Internet Identity option can retry the ranked login in the same
        // session. Without this the effect's `if (rankedStartedRef.current)
        // return;` guard would short-circuit every subsequent attempt until a
        // page reload.
        rankedStartedRef.current = false;
        setRankedPending(false);
      } finally {
        setLoading(false);
      }
    })();
  }, [
    rankedPending,
    isAuthenticated,
    identity,
    username,
    navigate,
    queryClient,
    showGuide,
  ]);

  const handleRankedLogin = () => {
    unlockAudio();
    const trimmed = username.trim();
    if (!trimmed || loading) return;
    setError(null);
    setRankedPending(true);
    login();
  };


  // While the actor initializes, show a minimal connecting state so the user
  // never sees a blank or non-functional form.
  if (actorLoading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center bg-background px-4 gap-4"
        data-ocid="login.loading_state"
      >
        <span
          className="block w-8 h-8 rounded-full border-2 border-primary/30 border-t-primary motion-safe:animate-spin"
          aria-hidden="true"
        />
        <p className="text-sm font-body text-muted-foreground">
          Connecting to the game server…
        </p>
      </div>
    );
  }

  // If the actor failed to initialize, surface the error with a retry path
  // instead of a login form that would silently fail on submit.
  if (actorError) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center bg-background px-4 gap-4 text-center"
        data-ocid="login.error_state"
      >
        <div
          className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive text-2xl"
          aria-hidden="true"
        >
          !
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-display font-semibold text-foreground">
            Failed to connect to the game server
          </h1>
          <p className="text-sm font-body text-muted-foreground max-w-md">
            The app could not reach its backend. This usually means the
            deployment configuration is missing or invalid. You can retry, or
            reload the page if the problem persists.
          </p>
          <p className="text-xs font-mono text-muted-foreground/80 break-words max-w-md pt-1">
            {actorError.message}
          </p>
        </div>
        <button
          type="button"
          onClick={retry}
          data-ocid="login.retry_button"
          className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring transition-smooth"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm bg-card rounded-xl shadow-lg p-8 border border-border">
        <div className="flex flex-col items-center text-center mb-8">
          <div
            className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center mb-4 shadow-sm"
            aria-hidden="true"
          >
            <span className="text-3xl text-primary-foreground">♞</span>
          </div>
          {/* Shared Wordmark component — renders `jalca v<version>` from
           * the single JALCA_VERSION constant in lib/version.ts. Rendered
           * as an <h1> for page-heading semantics; the `.login-wordmark`
           * class preserves the login card's existing per-theme CSS
           * treatment (text-transform:none so the version renders
           * verbatim). The data-theme hook lets `.login-wordmark`'s
           * per-theme variants apply; data-ocid keeps the deterministic
           * test marker. */}
          {/* OpenChat channel icon — sits immediately LEFT of the wordmark
           * and scales with the header font size (em-based sizing). */}
          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <OpenChatIcon data-ocid="login.openchat_link" />
            <Wordmark
              as="h1"
              className="login-wordmark min-w-0 max-w-full text-2xl text-foreground"
              data-theme={theme}
              data-ocid="login.wordmark"
            />
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Pick a name and join the board.
          </p>
          <span
            data-ocid="login.online_count"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground"
          >
            <span
              className="size-1.5 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            {onlineCount} {onlineCount === 1 ? "wizard" : "wizards"} inside
          </span>
          {/* Music on/off and track list, so players can start or stop
           * the music outside the game too. */}
          <div
            className="mt-3 flex flex-wrap items-center justify-center gap-2"
            data-ocid="login.music_controls"
          >
            <MusicToggle />
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="username"
              className="text-sm font-medium text-foreground"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              autoComplete="off"
              maxLength={24}
              aria-label="Username"
              data-ocid="login.input"
              className="w-full px-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-smooth"
              onKeyDown={(e) => {
                if (e.key === "Enter") pressBattle();
              }}
            />
          </div>

          {/* Quest mode, and which hero to play it as (male is the default; the choice is kept in this browser). */}
          <div className="flex items-stretch gap-2" data-ocid="login.quest_row">
            <button
              type="button"
              onClick={pressQuest}
              disabled={loading || spectating}
              data-ocid="login.play_quest_button"
              className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-3 font-medium text-foreground transition-smooth hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Compass className="size-4" aria-hidden="true" />
              Play Quest
            </button>
            <div className="flex shrink-0 gap-1" role="group" aria-label="Quest hero" data-ocid="login.quest_hero">
              {(["male", "female"] as HeroGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setHeroGender(g);
                    writeHeroGender(g);
                  }}
                  aria-pressed={heroGender === g}
                  aria-label={g === "male" ? "Male hero" : "Female hero"}
                  data-ocid={`login.quest_hero.${g}`}
                  className={`flex flex-col items-center rounded-lg border px-1.5 pb-0.5 pt-0.5 transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    heroGender === g ? "border-accent bg-accent/15" : "border-border bg-background hover:bg-muted"
                  }`}
                >
                  <HeroPortrait female={g === "female"} scale={2} />
                  <span className="text-[10px] text-muted-foreground">{g === "male" ? "Male" : "Female"}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Battle arena: play, and spectate, side by side. */}
          <div className="grid grid-cols-2 gap-2" data-ocid="login.entry_buttons">
            <button
              type="button"
              onClick={pressBattle}
              disabled={loading || spectating}
              data-ocid="login.play_battle_button"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-2 py-3 text-center text-sm font-medium leading-tight text-primary-foreground transition-smooth hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Swords className="size-4 shrink-0" aria-hidden="true" />
              {loading ? "Joining…" : "Play Battle arena"}
            </button>
            <button
              type="button"
              onClick={handleSpectate}
              disabled={loading || spectating}
              data-ocid="login.spectate_button"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-2 py-3 text-center text-sm font-medium leading-tight text-foreground transition-smooth hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Eye className="size-4 shrink-0" aria-hidden="true" />
              {spectating ? "Entering…" : "Spectate Battle arena"}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              data-ocid="login.error_state"
              className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          {/* "Show guide" toggle — on by default, remembered in localStorage.
           * When on, a successful login arms the guided tour on /game. It is
           * a button-based switch (not a checkbox input) so the username
           * field stays the only text input on the page. */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
            <span
              id="show-guide-label"
              className="text-sm font-medium text-foreground"
            >
              Tour guide
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showGuide}
              aria-labelledby="show-guide-label"
              onClick={handleToggleGuide}
              data-ocid="login.guide_toggle"
              className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-muted transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-checked:bg-primary"
            >
              <span
                aria-hidden="true"
                className={`size-4 rounded-full bg-background shadow-sm transition-smooth ${
                  showGuide ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {(
            <div className="space-y-2" data-ocid="login.sprite_picker">
              <span className="text-sm font-medium text-foreground">
                Your character
              </span>
              <div className="flex flex-wrap justify-center gap-1.5">
                {SPRITE_SETS.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSpriteSet(group.id)}
                    aria-pressed={spriteSet === group.id}
                    data-ocid={`login.sprite_set.${group.id}`}
                    className={`rounded-md border px-3 py-1 text-xs font-medium transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      spriteSet === group.id
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {group.name}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {(
                  SPRITE_SETS.find((g) => g.id === spriteSet) ?? SPRITE_SETS[0]
                ).ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSprite(id);
                      writeChosenSprite(id);
                    }}
                    aria-pressed={sprite === id}
                    aria-label={SPRITES[id].name}
                    title={SPRITES[id].name}
                    data-ocid={`login.sprite.${id}`}
                    className={`flex flex-col items-center rounded-lg border px-1 pb-1 pt-0.5 transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      sprite === id
                        ? "border-accent bg-accent/15"
                        : "border-border bg-background hover:bg-muted"
                    }`}
                  >
                    <Sprite id={id} scale={3} stale={sprite !== id} />
                    <span className="text-[10px] text-muted-foreground">
                      {SPRITES[id].name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loginError && (
            <p
              role="alert"
              data-ocid="login.internet_identity_error"
              className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2"
            >
              {loginError.message.trim() || "Sign-in failed. Please try again."}
            </p>
          )}
        </div>

        <p className="text-xs text-muted-foreground text-center mt-6">
          Guest mode · no account needed · wins do not count for the competition
          or the prize
        </p>
      </div>

      {/* How do you want to play: shown after Play Battle arena or Play Quest. */}
      {entryStep && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm px-4"
          data-ocid="login.entry_step"
        >
          <div
            // biome-ignore lint/a11y/useSemanticElements: overlay requires div for fixed positioning
            role="dialog"
            aria-modal="true"
            aria-labelledby="entry-step-title"
            className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-lg"
          >
            <h2
              id="entry-step-title"
              className="text-base font-display font-semibold text-foreground"
            >
              {entryStep === "battle"
                ? "How do you want to play?"
                : "Save your quest progress?"}
            </h2>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={entryStep === "battle" ? battleRanked : questSignIn}
                disabled={isLoggingIn}
                data-ocid="login.entry_step.internet_identity"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground transition-smooth hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <LogIn className="size-4" aria-hidden="true" />
                {entryStep === "battle"
                  ? "Internet Identity (ranked)"
                  : "Sign in with Internet Identity"}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                {entryStep === "battle"
                  ? "Your wins count for the competition and the prize."
                  : "Your progress is saved to your account."}
              </p>
              <button
                type="button"
                onClick={entryStep === "battle" ? battleGuest : questGuest}
                data-ocid="login.entry_step.guest"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 font-medium text-foreground transition-smooth hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring"
              >
                Continue as guest
              </button>
              <p className="text-center text-xs text-muted-foreground">
                {entryStep === "battle"
                  ? "Your wins do not count for the competition or the prize."
                  : "Your progress is kept in this browser only."}
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
