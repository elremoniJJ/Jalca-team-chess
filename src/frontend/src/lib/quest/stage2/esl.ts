/**
 * ESL dialogue for Stage 2. The player's lines have blanks to fill from four
 * options. The player can never fail: a wrong answer makes the boss say "Huh?",
 * a second wrong answer makes the boss offer the right word, and "Yes" goes on.
 */
export interface EslBlank {
  /** Four options; `answer` is the index of the right one. */
  options: string[];
  answer: number;
}

/** A line the player says: text parts with blanks between them. */
export interface EslPlayerLine {
  who: "player";
  /** parts.length === blanks.length + 1 */
  parts: string[];
  blanks: EslBlank[];
}
export interface EslSay {
  who: "boss" | "player";
  text: string;
}
export type EslLine = EslSay | EslPlayerLine;

export const isEslPlayerLine = (l: EslLine): l is EslPlayerLine => "blanks" in l;

export const HUH_LINES = ["Huh?", "Excuse me, what?", "I didn't get that, could you repeat?"];

/** The sentence with answered blanks filled and the rest shown as ___. */
export function sentence(line: EslPlayerLine, filled: (string | undefined)[]): string {
  let out = line.parts[0];
  for (let i = 0; i < line.blanks.length; i++) {
    out += (filled[i] ?? "___") + line.parts[i + 1];
  }
  return out;
}

/** The slime trucker's talk before the chess game (level 2.2). */
export const SLIME_START: EslLine[] = [
  { who: "boss", text: "You ride well, but you won't escape me!" },
  {
    who: "player",
    parts: ["I'm after Jalca Unchained. ", " you see where he ", "?"],
    blanks: [
      { options: ["Do", "Did", "Does", "Dip"], answer: 1 },
      { options: ["go", "do", "when", "went"], answer: 3 },
    ],
  },
  { who: "boss", text: "I'm not telling you anything! Not unless you can beat me in chess!" },
  {
    who: "player",
    parts: ["When I get ", " Jalca Unchained, I'll get ", " to finding the mad king. Could you just ", " me where the mad king is?"],
    blanks: [
      { options: ["hold on", "hold off", "hold of", "hold to"], answer: 2 },
      { options: ["faster", "closer", "further", "bigger"], answer: 1 },
      { options: ["tell", "say", "speak", "talk"], answer: 0 },
    ],
  },
  { who: "boss", text: "You're looking for the king? Hahaha! I'm not getting involved with that. Now, let's play!" },
];

export const SLIME_SCENES = {
  start: { title: "The slime trucker", lines: SLIME_START },
  win: {
    title: "The slime melts away",
    lines: [
      { who: "boss", text: "Noooo! My truck... my game... I'm drying up!" },
      { who: "player", text: "Where did Jalca Unchained go? You promised." },
      { who: "boss", text: "Fine! The road. He went up the road to the city. Now leave me to puddle." },
    ] as EslLine[],
  },
  mate: {
    title: "Checkmate",
    lines: [
      { who: "boss", text: "Checkmate! Squelch! You're not so quick on a chessboard." },
      { who: "boss", text: "Come on. Try again." },
    ] as EslLine[],
  },
  resign: {
    title: "You gave up",
    lines: [
      { who: "boss", text: "Giving up already? Squelch ha ha! A white flag! Come back when you've got some backbone." },
    ] as EslLine[],
  },
  draw: {
    title: "A draw",
    lines: [
      { who: "boss", text: "A draw? Hmph. Fine, shake on it. But that's not a win." },
      { who: "boss", text: "Rematch. Now." },
    ] as EslLine[],
  },
};
export type SlimeSceneId = keyof typeof SLIME_SCENES;

/** The slime puddle's talk before the road crossing (level 3.1). */
export const ROAD_INTRO: EslLine[] = [
  { who: "boss", text: "Psst! Over here! I've dried out a bit, but I can still talk." },
  { who: "player", text: "I'm sorry about your truck." },
  {
    who: "player",
    parts: ["I didn't ", " for it to get wrecked."],
    blanks: [{ options: ["mean", "meant", "means", "meaning"], answer: 0 }],
  },
  {
    who: "boss",
    text: "Never mind. I was trying to mangle you underneath the chassis. Listen. Jalca Unchained did not go to the city. He went up the beach, in a hot-air balloon!",
  },
  {
    who: "player",
    parts: ["Then I have to ", " the road to get to the beach."],
    blanks: [{ options: ["cross", "crossing", "crossed", "crosses"], answer: 0 }],
  },
  { who: "boss", text: "Careful! The traffic is fast at dusk. Look left, look right, and wait for a gap. Tap or swipe to hop." },
  {
    who: "player",
    parts: ["I'll ", " for the cars to pass, and then I'll go."],
    blanks: [{ options: ["waited", "waiting", "wait", "waits"], answer: 2 }],
  },
  { who: "boss", text: "Some vehicles tow glowing parcels. Each parcel holds a spell. Good luck!" },
];

/** The traffic officer on the far side of the road (level 3.2). He plays like Tricky Peon Jalca. */
export const OFFICER_START: EslLine[] = [
  { who: "boss", text: "That was reckless! What were you thinking?" },
  {
    who: "player",
    parts: ["I'm in a ", ". I'm chasing ", " Jalca Unchained."],
    blanks: [
      { options: ["run", "speed", "hurry", "scurry"], answer: 2 },
      { options: ["before", "after", "nearly", "now"], answer: 1 },
    ],
  },
  { who: "boss", text: "I'm going to write you a ticket, unless you can beat me in a game of chess." },
  {
    who: "player",
    parts: ["I'm ", ". It'll be ", " to beat you."],
    blanks: [
      { options: ["always winning", "undefeated", "undefeat", "never winning"], answer: 1 },
      { options: ["hard", "easy", "hardly", "harder"], answer: 1 },
    ],
  },
  { who: "boss", text: "We'll see about that!" },
];

export const OFFICER_SCENES = {
  start: { title: "The traffic officer", lines: OFFICER_START },
  win: {
    title: "No ticket",
    lines: [
      { who: "boss", text: "Checkmate?! Well... I can't write a ticket to someone who beat me. Off you go." },
      { who: "boss", text: "The beach is that way. And slow down!" },
    ] as EslLine[],
  },
  mate: {
    title: "Checkmate",
    lines: [
      { who: "boss", text: "Checkmate! That's a ticket for reckless hopping." },
      { who: "boss", text: "Try again, if you dare." },
    ] as EslLine[],
  },
  resign: {
    title: "You gave up",
    lines: [{ who: "boss", text: "Giving up? Then it's a ticket for you. Come back when you're ready to play." }] as EslLine[],
  },
  draw: {
    title: "A draw",
    lines: [
      { who: "boss", text: "A draw? Hmm. That's not a win, so no ticket yet." },
      { who: "boss", text: "Rematch. Now." },
    ] as EslLine[],
  },
};
export type OfficerSceneId = keyof typeof OFFICER_SCENES;

/** The Crab-man on the beach (level 4.2): the player missed the landing place. */
export const CRAB_START: EslLine[] = [
  { who: "boss", text: "Snip, snip! Who fell out of the sky onto my beach?" },
  {
    who: "player",
    parts: ["I'm sorry. I ", " the landing place."],
    blanks: [{ options: ["missed", "miss", "missing", "misses"], answer: 0 }],
  },
  { who: "boss", text: "Nobody lands on my beach without asking. Play me at chess, or I'll pinch you into the sea." },
  {
    who: "player",
    parts: ["I ", " Jalca Unchained. Did you see his balloon? "],
    blanks: [{ options: ["am chasing", "chase", "chased", "chasing am"], answer: 0 }],
  },
  { who: "boss", text: "He landed here, then he walked away. Win, and I'll tell you which way. Lose, and you stay." },
  {
    who: "player",
    parts: ["Then I ", " win. Let's play!"],
    blanks: [{ options: ["will", "would be", "am", "did"], answer: 0 }],
  },
  { who: "boss", text: "Sideways, sideways... and then SNAP!" },
];

export const CRAB_SCENES = {
  start: { title: "The Crab-man", lines: CRAB_START },
  win: {
    title: "The crab gives way",
    lines: [
      { who: "boss", text: "Checkmate?! My shell... it's cracked. All right, all right." },
      { who: "boss", text: "Jalca Unchained went up the dunes, towards the old tower. Go on. And mind my beach!" },
    ] as EslLine[],
  },
  mate: {
    title: "Checkmate",
    lines: [
      { who: "boss", text: "Checkmate! Snap, snap! You are mine now." },
      { who: "boss", text: "Back into the basket with you. Try the flight again." },
    ] as EslLine[],
  },
  resign: {
    title: "You gave up",
    lines: [{ who: "boss", text: "Giving up already? Hee hee. Come back when you can play like a crab." }] as EslLine[],
  },
  draw: {
    title: "A draw",
    lines: [
      { who: "boss", text: "A draw? Hmm. A crab never lets go, you know." },
      { who: "boss", text: "Again. Right now." },
    ] as EslLine[],
  },
};
export type CrabSceneId = keyof typeof CRAB_SCENES;
