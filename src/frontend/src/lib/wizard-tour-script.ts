/**
 * The Wizard's Welcome — script for the narrated tour.
 *
 * The tour is plain data: chapters made of nodes. A node is one thing the
 * wizard says, optionally with a spotlight on real UI, choices for the player,
 * a "wait" that watches the real UI (for example until the Vote window is
 * open), and "reactions" that answer real clicks (a toggle, a palette swatch).
 *
 * The engine in components/WizardTour.tsx knows nothing about chess; all of the
 * words live here, so editing the script never touches the engine.
 *
 * Special `go` targets:
 *   "@next"  the first node of the next chapter
 *   "@leave" end the tour
 */

export type SayText = string | ((ctx: SayContext) => string);

export interface SayContext {
  /** True when something matching this selector is on the page right now. */
  has: (selector: string) => boolean;
  /** Free-form values set by a wait's poll (e.g. how many spells). */
  vars: Record<string, string | number>;
}

export interface TourChoice {
  label: string;
  go: string;
}

/** Tools handed to a wait's poll function to look at the real page. */
export interface PollContext {
  q: (selector: string) => Element | null;
  qa: (selector: string) => Element[];
  /** Scratch space that lives as long as the node is on screen. */
  mem: Record<string, unknown>;
  /** Values the poll may publish for the node's `say` text. */
  vars: Record<string, string | number>;
}

export interface TourWait {
  /** Return an outcome key (a key of `outcomes`) or null to keep waiting. */
  poll: (ctx: PollContext) => string | null;
  outcomes: Record<string, string>;
}

export interface ReactContext {
  ocid: string;
  el: Element;
}

export interface TourReaction {
  /** Matches when the clicked element's data-ocid starts with this. */
  ocidStartsWith: string;
  /** The wizard's answer; null stays silent. */
  reply: (ctx: ReactContext) => string | null;
  /** Briefly light only these elements (selectors), then go back. */
  flash?: { spot: string[]; ms: number };
}

export type SpotSpec = string[] | ((q: (s: string) => Element | null) => string[]);

export interface TourNode {
  id: string;
  say: SayText;
  spot?: SpotSpec;
  choices?: TourChoice[];
  wait?: TourWait;
  react?: TourReaction[];
  /** Continue to this node by itself once the line has been written. */
  autoGo?: string;
  /** Close the Vote / Spells / Bet windows on entering this node. */
  closeWindows?: boolean;
  /** Show this tab of the panel under the board on entering this node. */
  openTab?: "players" | "moves" | "captured";
}

export interface TourChapter {
  id: string;
  title: string;
  start: string;
}

export interface TourScript {
  chapters: TourChapter[];
  nodes: Record<string, TourNode>;
}

const oc = (id: string) => `[data-ocid="${id}"]`;

/* ---------- helpers that build the "Does that make sense?" checks ---------- */

/**
 * A check with three strikes. "No" gives an explanation; the player can say
 * "Yes", ask for it again (a rephrased version), and after the third "no" the
 * wizard gives up gracefully and offers to move on or leave.
 */
function check(
  prefix: string,
  ask: string,
  explain: [string, string?, string?],
  onYes: string,
  spot?: SpotSpec,
): TourNode[] {
  const [e1, e2, e3] = explain;
  const second = e2 ?? `Once more, slowly. ${e1}`;
  const third = e3 ?? `Let me put it plainly. ${e1}`;
  const nodes: TourNode[] = [
    {
      id: prefix,
      say: ask,
      spot,
      choices: [
        { label: "Yes.", go: onYes },
        { label: "No.", go: `${prefix}.x1` },
      ],
    },
    {
      id: `${prefix}.x1`,
      say: `${e1} Is that clearer?`,
      spot,
      choices: [
        { label: "Yes.", go: onYes },
        { label: "Say it again.", go: `${prefix}.x2` },
      ],
    },
    {
      id: `${prefix}.x2`,
      say: `${second} Is that clearer?`,
      spot,
      choices: [
        { label: "Yes.", go: onYes },
        { label: "Still no.", go: `${prefix}.x3` },
      ],
    },
    {
      id: `${prefix}.x3`,
      say: `${third} Is that clearer?`,
      spot,
      choices: [
        { label: "Yes.", go: onYes },
        { label: "No.", go: `${prefix}.esc` },
      ],
    },
    {
      id: `${prefix}.esc`,
      say: "Hm. My words do not seem to reach you, and a wise wizard knows when to stop. You may move on regardless, and the knowledgeable ones in the OpenChat portal will gladly help you.",
      choices: [
        { label: "Move on", go: onYes },
        { label: "Leave the tour", go: "@leave" },
      ],
    },
  ];
  return nodes;
}

/* ---------- reading the real page ---------- */

const NFT_ITEM = '[data-ocid^="oisy_burn.nft_item."]';

/** Outcome of watching the real wallet panel. */
function pollWallet(ctx: PollContext): string | null {
  const btn = ctx.q(oc("oisy_burn.connect_button"));
  if (!btn) return null;
  const connected = btn.getAttribute("data-connected") === "true";
  const connecting = (btn.textContent ?? "").includes("Connecting");
  if (connecting) ctx.mem.sawConnecting = true;
  if (!connected) {
    // A connection attempt that ended with the button back at "Connect".
    if (ctx.mem.sawConnecting && !connecting) return "fail";
    if (ctx.q(".oisy-burn-error")) return "fail";
    return null;
  }
  // Connected: wait for the owned-spell list to finish loading.
  if (ctx.q(oc("oisy_burn.nfts_loading_state"))) return null;
  const ready = ((ctx.mem.ready as number) ?? 0) + 1;
  ctx.mem.ready = ready;
  if (ready < 3) return null; // let the list settle for a moment
  const n = ctx.qa(NFT_ITEM).length;
  ctx.vars.count = n;
  return n === 0 ? "none" : n === 1 ? "one" : n === 2 ? "couple" : "some";
}

const THEME_LINES: Record<string, string> = {
  "1": "Ah, sunshine and calm.",
  "2": "Dark as a moonless night. A classic.",
  "3": "Bright and loud. A wizard who wishes to be seen.",
  "4": "Careful. Fire has burned wiser wizards than you.",
  "5": "Deep waters, and deeper thoughts.",
  "6": "Hm. I did not expect that. How delightful.",
};

function indexOf(ocid: string): string {
  return ocid.slice(ocid.lastIndexOf(".") + 1);
}

/* ---------- the script ---------- */

const nodes: TourNode[] = [
  /* 1. Welcome */
  {
    id: "welcome",
    say: "Young wizard, stay a while and listen. This isn't just a simple game of chess, you know.",
    choices: [
      { label: "I know. I don't need your help, thanks.", go: "welcome.skip" },
      { label: "What is it?", go: "welcome.go" },
      { label: "This is a mistake. I should go.", go: "welcome.bye" },
    ],
  },
  {
    id: "welcome.skip",
    say: "Venture forth! Cast and play!",
    choices: [
      { label: "Hear the wizard anyway", go: "welcome.go" },
      { label: "Let me play", go: "@leave" },
    ],
  },
  { id: "welcome.go", say: "Let me tell you.", autoGo: "@next" },
  {
    id: "welcome.bye",
    say: "Good luck!",
    choices: [
      { label: "Hear the wizard anyway", go: "welcome.go" },
      { label: "Close", go: "@leave" },
    ],
  },

  /* 2. Palette */
  {
    id: "palette",
    say: "First, choose a palette that suits your style. Every wizard has a style. Press the palette button and try a few.",
    spot: [oc("header.theme_selector"), oc("header.theme_popover")],
    react: [
      {
        ocidStartsWith: "header.theme_swatch.",
        reply: ({ ocid }) => THEME_LINES[indexOf(ocid)] ?? null,
        flash: { spot: [oc("chess.board")], ms: 2600 },
      },
    ],
    choices: [{ label: "Next", go: "@next" }],
  },

  /* 3. Sound */
  {
    id: "sound",
    say: "Next, decide if you want music, and if you want to hear what the pieces have to say. The Tracks button lets you choose a song, or let them shuffle.",
    spot: (q) =>
      q(oc("music.panel"))
        ? [oc("music.panel")]
        : [oc("board_toolbar.panel")],
    react: [
      {
        ocidStartsWith: "board_toolbar.music.toggle",
        reply: ({ el }) =>
          el.getAttribute("aria-pressed") === "true"
            ? "Yes, that's nice."
            : "Not to your taste, then?",
      },
      {
        ocidStartsWith: "board_toolbar.voices.toggle",
        reply: ({ el }) =>
          el.getAttribute("aria-pressed") === "true"
            ? "Ok, let them jabber."
            : "Yes, silence them!",
      },
      {
        ocidStartsWith: "board_toolbar.music.tracks_button",
        reply: () => "Choose a song, or let them shuffle.",
      },
    ],
    choices: [{ label: "Next, time to vote", go: "@next" }],
  },

  /* 4. The vote */
  {
    id: "vote",
    say: "Now we choose how the next game is played. Open the Voting tab under the board, and the ballot will open.",
    spot: [oc("board_tab_panel.tab.voting")],
    closeWindows: true,
    wait: {
      poll: (c) => (c.q(oc("voting_window.panel")) ? "open" : null),
      outcomes: { open: "vote.window" },
    },
    choices: [{ label: "I'll do this later", go: "vote.check" }],
  },
  {
    id: "vote.window",
    say: "This is where the wizards vote on what kind of game they want. Majority rules. Press the options, and see what I think of them.",
    spot: [oc("voting_window.panel")],
    react: [
      {
        ocidStartsWith: "voting_window.spell_toggle.",
        reply: ({ ocid }) =>
          indexOf(ocid) === "2" ? "That's the spirit!" : "What are you afraid of?",
      },
      {
        ocidStartsWith: "voting_window.position_toggle.",
        reply: ({ ocid }) =>
          indexOf(ocid) === "1"
            ? "Straightforward. That's fine."
            : "Nice and spicy!",
      },
      {
        ocidStartsWith: "voting_window.turn_toggle.",
        reply: ({ ocid }) =>
          indexOf(ocid) === "1"
            ? "Gives us time. I don't need it, but I have been playing a long time."
            : indexOf(ocid) === "2"
              ? "That's reasonable."
              : "Not much time to think.",
      },
    ],
    choices: [{ label: "Next", go: "vote.check" }],
  },
  ...check(
    "vote.check",
    "Everyone on the roster casts a vote on each of these. Whatever most wizards choose is how the game is played. Does that make sense?",
    [
      "Your vote is only one voice, but it is a voice. The wizards vote, and the majority decides.",
      "Think of a village council. Each of you says what you would like. Whichever choice has the most voices becomes the rule of the game.",
    ],
    "@next",
  ),

  /* 5. Spells and the wallet */
  {
    id: "spells",
    say: "Now, the spells. Listen well, for the word means two things. A spell is a scroll you keep, in your account or in your wallet. And a spell is also what happens on the board when you use that scroll. Once used, the scroll is gone for good.",
    spot: [oc("board_tab_panel.tab.spells")],
    closeWindows: true,
    choices: [{ label: "Continue", go: "spells.open" }],
  },
  {
    id: "spells.open",
    say: "Spells are the substitute for poor skill. Or they strengthen a skilled player into a true wizard! Open the Spells tab under the board, and let us see what you have.",
    spot: [oc("board_tab_panel.tab.spells")],
    wait: {
      poll: (c) => (c.q(oc("wallet_connection_window")) ? "open" : null),
      outcomes: { open: "spells.connect" },
    },
    choices: [{ label: "I'll do this later", go: "spells.check" }],
  },
  {
    id: "spells.connect",
    say: "See the two buttons. II spells keeps your scrolls in your Internet Identity account. No wallet is needed. Wallet spells sends them to your Oisy wallet, as real scrolls you can own and trade. Whichever button you pressed last is where your next scroll will be sent when a game ends.",
    spot: [oc("spell_source.account_button"), oc("spell_source.wallet_button")],
    choices: [{ label: "Next", go: "spells.guest" }],
  },
  {
    id: "spells.guest",
    say: "One warning. If you are a guest, your scrolls are kept only while you stay. When you leave, they vanish. Sign in with Internet Identity, and they are yours for good.",
    spot: [oc("spell_source.account_button")],
    choices: [{ label: "Next", go: "spells.check" }],
  },
  {
    id: "spells.none",
    say: "That's good. You don't have any spells yet. But every time you finish a game, there is a coin flip to see whether you get one.",
    spot: [oc("wallet_connection_window")],
    choices: [{ label: "Next", go: "spells.check" }],
  },
  {
    id: "spells.one",
    say: "That's good. And you have a spell already! Finish more games for the coin flip to see if you can get more.",
    spot: [oc("wallet_connection_window")],
    choices: [{ label: "Next", go: "spells.check" }],
  },
  {
    id: "spells.couple",
    say: "That's good. And you have a couple of spells already! Finish more games for the coin flip to see if you can get more.",
    spot: [oc("wallet_connection_window")],
    choices: [{ label: "Next", go: "spells.check" }],
  },
  {
    id: "spells.some",
    say: "That's good. And you have some spells already! Finish more games for the coin flip to see if you can get more.",
    spot: [oc("wallet_connection_window")],
    choices: [{ label: "Next", go: "spells.check" }],
  },
  {
    id: "spells.fail",
    say: "That's a pity. And you say you have an Oisy wallet?",
    spot: [oc("wallet_connection_window")],
    choices: [
      { label: "Yes.", go: "spells.fail.yes" },
      { label: "No.", go: "spells.fail.no" },
    ],
  },
  {
    id: "spells.fail.yes",
    say: "Sounds like a problem. You should tell the knowledgeable ones in the OpenChat portal.",
    spot: [oc("wallet_connection_window")],
    choices: [
      { label: "Try again", go: "spells.connect" },
      { label: "Continue", go: "spells.check" },
    ],
  },
  {
    id: "spells.fail.no",
    say: "You need to keep your spells somewhere. Get an Oisy wallet, so you can get yourself some spells.",
    spot: [oc("wallet_connection_window")],
    choices: [
      { label: "Try again", go: "spells.connect" },
      { label: "Continue", go: "spells.check" },
    ],
  },
  ...check(
    "spells.check",
    "Does that make sense?",
    [
      "A scroll in your account or your wallet is a spell. Use it in a game, and it works on the board. One scroll, one use. And when a game is over, the coin is flipped, and you may be given a new scroll.",
    ],
    "@next",
  ).map((n) => ({ ...n, closeWindows: n.id === "spells.check" ? true : undefined })),

  /* 6. The board and its pieces */
  {
    id: "board",
    say: "Let us look at the board. The battleground. The playground. The squares that make room for positions, opportunities, threats, and spells. Do you know how the pieces move?",
    spot: [oc("chess.board")],
    closeWindows: true,
    choices: [
      { label: "Yes.", go: "board.labels" },
      { label: "No.", go: "board.moves" },
      { label: "Yes, but refresh my memory.", go: "board.moves" },
    ],
  },
  {
    id: "board.moves",
    say: "Pawns march forward, one square at a time, and capture sideways. Knights leap in an L. Bishops slide on the diagonals, rooks along the lines, and the queen does both. The king steps one square, and the king is the piece you must protect.",
    spot: [oc("chess.board")],
    choices: [{ label: "Next", go: "board.labels" }],
  },
  {
    id: "board.labels",
    say: "Spells also shape the board. Each spell carries a label such as Necromancy, Advanced. The first part is the category, the kind of magic. The second is the level, how powerful it is.",
    spot: [oc("chess.board")],
    choices: [{ label: "Show me an example", go: "board.ex1" }],
  },
  {
    id: "board.ex1",
    say: "Take Mua Lua, Necromancy, Advanced. It means rain of fire. It removes up to five random enemy Pawns. A mighty spell.",
    spot: [oc("chess.board")],
    choices: [{ label: "And another?", go: "board.ex2" }],
  },
  {
    id: "board.ex2",
    say: "Now Hipsy Titam, Conjuring, Skilled. It summons a friendly Knight on the safe square closest to the centre, whether or not one was captured. Smaller, but it can turn a game.",
    spot: [oc("chess.board")],
    choices: [{ label: "Next", go: "board.levels" }],
  },
  {
    id: "board.levels",
    say: "Levels run from Basic to Skilled, Advanced, Mastery, and OP. A Basic spell gives the caster a little advantage. An OP spell will end the game, if the opponent cannot retaliate quickly enough. And there are Hex spells, which disorient the opponent. Those are still being brewed.",
    spot: [oc("chess.board")],
    choices: [{ label: "Next", go: "board.check" }],
  },
  ...check(
    "board.check",
    "Does that make sense?",
    [
      "Category is the kind of magic. Level is the strength: Basic is a small advantage, and OP can end the game.",
    ],
    "@next",
    [oc("chess.board")],
  ),

  /* 7. The turn: who casts, and when */
  {
    id: "rules",
    say: "Up here you will see whose turn it is, and who the Move Maker is. The others on the team watch, plan, and discuss, but only the Move Maker may cast spells.",
    spot: [oc("board_status_header")],
    choices: [{ label: "Next", go: "rules.order" }],
  },
  {
    id: "rules.order",
    say: "A spell must be cast before the move, never after. And on the very first move of the game, only the defensive Subao Ve may be cast.",
    spot: [oc("board_status_header")],
    choices: [{ label: "Next", go: "rules.shield" }],
  },
  {
    id: "rules.shield",
    say: "The Subao Ve is a shield. When a scroll is used, it is burned first, always. Then its effect lands only if its power beats the shield standing against it.",
    spot: [oc("board_status_header")],
    choices: [{ label: "Next", go: "rules.check" }],
  },
  ...check(
    "rules.check",
    "Does that make sense?",
    [
      "Only the Move Maker casts, and before the move. The Subao Ve is the shield. A spell burns first, and works only if it is stronger than the shield.",
    ],
    "@next",
    [oc("board_status_header")],
  ),

  /* 8. The bot */
  {
    id: "bot",
    say: "A bot may take a seat among the wizards. Six bots take turns, one for each game, and each has its own habits. They only play when spells are switched on. In almost every turn, the bot casts a spell first, and only then makes its move. If it is down a lot of material, it casts more powerful spells than if it were down just a pawn.",
    openTab: "players",
    spot: (q) =>
      q('[data-ocid^="player_list.bot_badge"]')
        ? ['[data-ocid^="player_list.bot_badge"]']
        : [oc("board_status_header")],
    choices: [{ label: "Next", go: "bot.resign" }],
  },
  {
    id: "bot.resign",
    say: (ctx) =>
      ctx.has(oc("resign.panel"))
        ? "The bot is no gentle opponent, and you may well lose. When a game is hopeless, you can resign here, and start afresh."
        : "The bot is no gentle opponent, and you may well lose. When a game is hopeless, you can resign and start afresh. The Resign button sits under the board, but only while a game is being played, so you cannot see it just now.",
    spot: (q) =>
      q(oc("resign.panel")) ? [oc("resign.panel")] : [oc("chess.board")],
    choices: [{ label: "Next", go: "bot.resign2" }],
  },
  {
    id: "bot.resign2",
    say: "But resigning is a team effort. More than half of the wizards on your team must press it before the game accepts the resignation. Press it once, then once more to confirm. And you may take your vote back.",
    spot: (q) =>
      q(oc("resign.panel")) ? [oc("resign.panel")] : [oc("chess.board")],
    choices: [{ label: "Next", go: "bot.check" }],
  },
  ...check(
    "bot.check",
    "So the bot casts a spell and then moves, and a losing team can resign together. Does that make sense?",
    [
      "The bot casts a spell, and then it moves. Almost every turn. That is why the board changes before its move. And if you are losing, the team can resign: more than half of you must press the Resign button.",
    ],
    "@next",
  ),

  /* 9. Betting */
  {
    id: "bet",
    say: "Some wizards also wager on the games. Press the Bet button, and let me show you.",
    spot: [oc("viewbar.bet.button")],
    wait: {
      poll: (c) => (c.q(oc("prediction_bet_window")) ? "open" : null),
      outcomes: { open: "bet.window" },
    },
    choices: [{ label: "I'll do this later", go: "bet.check" }],
  },
  {
    id: "bet.window",
    say: "You pick a pot: one, ten, a hundred, or a thousand ICP. Then you predict the game: White wins, Black wins, or a Draw.",
    spot: [oc("prediction_bet_window")],
    choices: [{ label: "Next", go: "bet.fees" }],
  },
  {
    id: "bet.fees",
    say: "When the game ends, the house keeps one and a half in a hundred. The rest is split equally among those who predicted rightly. Moving coins on the ledger also costs a small fee each way, 0.0001 ICP.",
    spot: [oc("prediction_bet_window")],
    choices: [{ label: "Show me an example", go: "bet.ex1" }],
  },
  {
    id: "bet.ex1",
    say: "Three bettors put ten ICP each into one pot. That is thirty. The house keeps 0.45, leaving 29.55. Two of them called the winner, so they share it: 14.775 each. The third loses their ten.",
    spot: [oc("prediction_bet_window")],
    choices: [{ label: "And if nobody wins?", go: "bet.ex2" }],
  },
  {
    id: "bet.ex2",
    say: "Then the same 29.55 goes back to the three of them equally, 9.85 each. The house's one and a half still applies.",
    spot: [oc("prediction_bet_window")],
    choices: [{ label: "Next", go: "bet.check" }],
  },
  ...check(
    "bet.check",
    "Does that make sense?",
    [
      "You bet on the result. Winners split the pot after the house takes one and a half in a hundred. If nobody guessed right, everyone gets the rest back equally.",
    ],
    "@next",
  ).map((n) => ({ ...n, closeWindows: n.id === "bet.check" ? true : undefined })),

  /* 10. The leaderboard */
  {
    id: "leaderboard",
    say: "One more place deserves your eye before we part: the Leaderboard. This is where wizards are measured. Open the Leaderboard tab under the board, and let me show you.",
    spot: [oc("board_tab_panel.tab.leaderboard")],
    closeWindows: true,
    wait: {
      poll: (c) => (c.q(oc("leaderboard_window")) ? "open" : null),
      outcomes: { open: "leaderboard.window" },
    },
    choices: [{ label: "I'll do this later", go: "leaderboard.check" }],
  },
  {
    id: "leaderboard.window",
    say: "Two rankings live here. All time counts every win a ranked wizard has ever earned. The Comp tab is the competition, and that is the one to watch.",
    spot: [oc("leaderboard.view_toggle")],
    choices: [{ label: "Next", go: "leaderboard.comp" }],
  },
  {
    id: "leaderboard.comp",
    say: "A competition is held on a Sunday, then on a Thursday, taking turns. Each lasts a single day, from midnight to midnight, UTC. Keep an eye open for Thursdays and Sundays!",
    spot: [oc("leaderboard_window")],
    choices: [{ label: "Next", go: "leaderboard.rules" }],
  },
  {
    id: "leaderboard.rules",
    say: "Every ranked wizard on the winning team earns a win. It counts toward a competition only if the game ends within that day. Every win also counts toward All time. Guests earn no competition wins, so sign in with Internet Identity to compete.",
    spot: [oc("leaderboard_window")],
    choices: [{ label: "Next", go: "leaderboard.prize" }],
  },
  {
    id: "leaderboard.prize",
    say: "A competition may carry a prize for its top wizards. When there is one, you will see it at the top of the Comp tab.",
    spot: [oc("leaderboard_window")],
    choices: [{ label: "Next", go: "leaderboard.check" }],
  },
  ...check(
    "leaderboard.check",
    "So the Comp tab is a one-day contest on Sundays and Thursdays, and All time counts every win. Does that make sense?",
    [
      "Competitions come on Sundays and Thursdays, one day each. Win games as a ranked wizard on that day and you climb the Comp tab. All time simply counts every win you ever earn.",
    ],
    "@next",
  ).map((n) => ({
    ...n,
    closeWindows: n.id === "leaderboard.check" ? true : undefined,
  })),

  /* 11. Kicking */
  {
    id: "kick",
    openTab: "players",
    say: "Now, why wagers matter for your team. A wizard who has bet against you may wish to sabotage the game. If more than half of the team votes to kick a wizard, out they go.",
    spot: (q) =>
      q('[data-ocid^="player_list.kick_button."]')
        ? ['[data-ocid^="player_list.kick_button."]']
        : [oc("board_status_header")],
    choices: [{ label: "Next", go: "kick.how" }],
  },
  {
    id: "kick.how",
    say: "Press kick beside a name to cast your vote. Press it again to take the vote back.",
    spot: (q) =>
      q('[data-ocid^="player_list.item."]')
        ? ['[data-ocid^="player_list.item."]']
        : [oc("board_status_header")],
    choices: [{ label: "Next", go: "kick.check" }],
  },
  ...check(
    "kick.check",
    "Does that make sense?",
    [
      "If more than half of a team votes to kick a wizard, that wizard is removed. You vote with the kick button beside their name.",
    ],
    "@next",
  ),

  /* 12. Farewell */
  {
    id: "farewell",
    say: "That is all I have to teach you. The rest, you will learn by casting. Go well, young wizard.",
    choices: [{ label: "Begin", go: "@leave" }],
  },
];

export const WIZARD_TOUR_SCRIPT: TourScript = {
  chapters: [
    { id: "welcome", title: "1. Welcome", start: "welcome" },
    { id: "palette", title: "2. Palette", start: "palette" },
    { id: "sound", title: "3. Music and voices", start: "sound" },
    { id: "vote", title: "4. The vote", start: "vote" },
    { id: "spells", title: "5. Spells and your wallet", start: "spells" },
    { id: "board", title: "6. The board", start: "board" },
    { id: "rules", title: "7. Who casts, and when", start: "rules" },
    { id: "bot", title: "8. The bot", start: "bot" },
    { id: "bet", title: "9. Betting", start: "bet" },
    { id: "leaderboard", title: "10. The leaderboard", start: "leaderboard" },
    { id: "kick", title: "11. Kicking a teammate", start: "kick" },
    { id: "farewell", title: "12. Farewell", start: "farewell" },
  ],
  nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
};

/** Chapter index a node belongs to (by id prefix before the first dot). */
export function chapterIndexOf(script: TourScript, nodeId: string): number {
  const head = nodeId.split(".")[0];
  return script.chapters.findIndex((c) => c.id === head);
}

/** What the wizard says first to someone who is only watching. */
const SPECTATOR_WELCOME_SAY =
  "Oh, here to have a look around. An observer, eh? You know this isn't just a simple game of chess, right?";

const SPECTATOR_SCRIPT: TourScript = {
  chapters: WIZARD_TOUR_SCRIPT.chapters,
  nodes: {
    ...WIZARD_TOUR_SCRIPT.nodes,
    welcome: { ...WIZARD_TOUR_SCRIPT.nodes.welcome, say: SPECTATOR_WELCOME_SAY },
    // Spectators cannot vote, but they should still learn how voting works:
    // the same Vote button and ballot, then an explanation of the three
    // choices and that only the players' votes count.
    vote: {
      ...WIZARD_TOUR_SCRIPT.nodes.vote,
      wait: {
        poll: (c) => (c.q(oc("voting_window.panel")) ? "open" : null),
        outcomes: { open: "vote.watch" },
      },
    },
    "vote.watch": {
      id: "vote.watch",
      say: "This is where the wizards vote on how the next game is played. There are three choices. Whether the NFT spells are on or off. Whether the pieces start in the standard position, or a random one. And how long each turn lasts: two minutes, a minute and a half, or one minute.",
      spot: [oc("voting_window.panel")],
      choices: [{ label: "Next", go: "vote.watch2" }],
    },
    "vote.watch2": {
      id: "vote.watch2",
      say: "Every wizard on the roster votes, and the majority wins. You are only watching, so the buttons are locked for you, and your voice does not count. Only the players can change the vote.",
      spot: [oc("voting_window.panel")],
      choices: [{ label: "Next", go: "vote.check" }],
    },
  },
};

/** The tour script for a player, or for a spectator (only the greeting differs). */
export function wizardScriptFor(spectator: boolean): TourScript {
  return spectator ? SPECTATOR_SCRIPT : WIZARD_TOUR_SCRIPT;
}
