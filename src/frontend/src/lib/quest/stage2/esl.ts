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
      { who: "boss", text: "Giving up already? Ha! Come back when you've got some backbone." },
    ] as EslLine[],
  },
  draw: {
    title: "A draw",
    lines: [
      { who: "boss", text: "A draw? Hmph. That's not a win. Play again." },
    ] as EslLine[],
  },
};
export type SlimeSceneId = keyof typeof SLIME_SCENES;
