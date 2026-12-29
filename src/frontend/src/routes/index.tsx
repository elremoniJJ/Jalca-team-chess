import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { LoginWall } from "../components/login/LoginArt";
import { BattleSetupPage, FrontPage, IdentityPage, QuestHeroPage } from "../components/login/LoginPages";
import { loginTod } from "../lib/login-scene";
import { spriteSetOf, readChosenSprite } from "../lib/sprites";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { type GameStateSnapshot, WalletSource } from "../backend";
import { MusicToggle } from "../components/MusicToggle";
import { OpenChatIcon } from "../components/OpenChatIcon";
import { Wordmark } from "../components/Wordmark";
import { type HeroGender, readHeroGender } from "../lib/quest/hero-gender";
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

type LoginPage = "front" | "battle-setup" | "battle-id" | "quest-hero" | "quest-id";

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
  // Pages: front (two archways) -> battle-setup (name + champion) -> battle-id
  // (guest or Internet Identity); front -> quest-hero -> quest-id. Spectating
  // goes straight from the front page. The browser's back button steps back.
  const [page, setPageState] = useState<LoginPage>("front");
  const tod = useMemo(() => loginTod(), []);
  const goPage = (next: LoginPage) => {
    setError(null);
    window.history.pushState({ loginPage: next }, "");
    setPageState(next);
  };
  const backPage = (to: LoginPage) => {
    setError(null);
    if (window.history.state?.loginPage) window.history.back();
    else setPageState(to);
  };
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      setError(null);
      setPageState((e.state?.loginPage as LoginPage | undefined) ?? "front");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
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

  // "Play Battle arena": opens the name and champion page.
  const pressBattle = () => {
    unlockAudio();
    if (loading) return;
    goPage("battle-setup");
  };

  // Page 2 of Battle: needs a username, then asks guest or ranked.
  const continueBattle = () => {
    unlockAudio();
    if (loading) return;
    if (!username.trim()) {
      setError("Enter a username first.");
      return;
    }
    goPage("battle-id");
  };

  // "Play Quest": no username needed, then asks guest or sign in to save.
  const pressQuest = () => {
    unlockAudio();
    goPage("quest-hero");
  };

  const questGuest = () => {
    enterQuest();
  };

  const questSignIn = () => {
    unlockAudio();
    if (isAuthenticated) {
      enterQuest();
      return;
    }
    setQuestPending(true);
    login();
  };

  const battleGuest = () => {
    void runGuestLogin();
  };

  const battleRanked = () => {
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

  const busy = loading || spectating;
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#14110c]" data-ocid="login.page" data-tod={tod}>
      <LoginWall tod={tod} />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center gap-5 px-3 py-6">
        <header className="flex flex-col items-center text-center">
          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <OpenChatIcon data-ocid="login.openchat_link" />
            <Wordmark
              as="h1"
              className="login-wordmark min-w-0 max-w-full text-4xl !uppercase !tracking-[0.18em] ![font-family:Cinzel,Palatino,Georgia,serif] !font-bold !text-[#f3d98a] [text-shadow:0_2px_0_#3a2a08,0_0_3px_#000,0_0_14px_rgba(0,0,0,.7)]"
              data-theme={theme}
              data-ocid="login.wordmark"
            />
          </div>
          <span
            data-ocid="login.online_count"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#4a5a3a] bg-[rgba(18,22,16,.8)] px-3 py-1 text-xs font-medium text-[#e6ead8]"
          >
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            {onlineCount} {onlineCount === 1 ? "wizard" : "wizards"} inside
          </span>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2" data-ocid="login.music_controls">
            <MusicToggle />
          </div>
        </header>

        {page === "front" && (
          <FrontPage
            tod={tod}
            onQuest={pressQuest}
            onBattle={pressBattle}
            onSpectate={handleSpectate}
            busy={busy}
            loading={loading}
            spectating={spectating}
            showGuide={showGuide}
            onToggleGuide={handleToggleGuide}
            error={error}
          />
        )}
        {page === "battle-setup" && (
          <BattleSetupPage
            tod={tod}
            username={username}
            setUsername={setUsername}
            sprite={sprite}
            setSprite={setSprite}
            spriteSet={spriteSet}
            setSpriteSet={setSpriteSet}
            onContinue={continueBattle}
            onBack={() => backPage("front")}
            error={error}
            showGuide={showGuide}
            onToggleGuide={handleToggleGuide}
          />
        )}
        {page === "quest-hero" && (
          <QuestHeroPage
            tod={tod}
            heroGender={heroGender}
            setHeroGender={setHeroGender}
            onContinue={() => goPage("quest-id")}
            onBack={() => backPage("front")}
            showGuide={showGuide}
            onToggleGuide={handleToggleGuide}
          />
        )}
        {page === "battle-id" && (
          <IdentityPage
            kind="battle"
            tod={tod}
            onGuest={battleGuest}
            onIdentity={battleRanked}
            onBack={() => backPage("battle-setup")}
            busy={loading}
            signingIn={isLoggingIn || rankedPending}
            error={error}
            loginError={loginError ? loginError.message.trim() || "Sign-in failed. Please try again." : null}
          />
        )}
        {page === "quest-id" && (
          <IdentityPage
            kind="quest"
            tod={tod}
            onGuest={questGuest}
            onIdentity={questSignIn}
            onBack={() => backPage("quest-hero")}
            busy={false}
            signingIn={isLoggingIn || questPending}
            error={error}
            loginError={loginError ? loginError.message.trim() || "Sign-in failed. Please try again." : null}
          />
        )}
      </div>
    </div>
  );
}
