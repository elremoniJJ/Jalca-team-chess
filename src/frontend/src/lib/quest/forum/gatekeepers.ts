import type { DistractionId } from "../distractions";

/**
 * What the two gatekeepers of the mazes tell the hero about the five distractions, once the gate is open. Each one
 * speaks of what he lived through when he carried it himself. Every story has two pages, said by the same gatekeeper.
 * (What they say matches what the distractions really do; see powers.ts and the go-go dancer in the duels.)
 */
export const STORY_PAGES: Record<"x" | "s", Record<DistractionId, [string, string]>> = {
  x: {
    money: [
      "I carried the Money once. Two hundred Yoxa coins in a purse as heavy as a boot. First thing I learned: every spell seller loves a full purse.",
      "Two coins buys a basic spell, up to ten for the very best. I spent until the purse stopped clinking. But mind the ball: if it rolls over you, the purse goes with everything else.",
    ],
    lust: [
      "I'll admit it. I took the go-go dancer. She comes with you into a game of spell chess, and she dances while you think.",
      "Once in a game, tap her and one of the enemy's pieces, never a king, joins your side. She dances beside it until it falls. Then she is spent for that game. Pick the right piece's moment.",
    ],
    dopamine: [
      "Dopamine. Three little shots. Drink one and a song starts up out of nowhere, and the whole place turns into a party.",
      "For as long as the song plays, everything dances, bears and snakes and Freddy included, and nothing wants to hurt you. The colours roll over everything like waves. When the song ends, so does the party, and the bears remember what they are. Don't be dangling over a pit when it ends.",
    ],
    sloth: [
      "Sloth. A small robot trots after you, slowly. Slow is the whole idea. It carries a second bag, five more things than you can.",
      "Open your bag and you can take control of it. Tap the ground and it goes there. Send it ahead. A bear will chase the robot instead of you, for a few seconds at least.",
    ],
    rage: [
      "Rage gave me a spin like a tasmanian devil. Stand still a moment first, then whirl for five seconds.",
      "Whatever is in your way gets cut down, bears included. Then you must stand still for a full minute while the world stops turning. Choose your fight.",
    ],
  },
  s: {
    money: [
      "Oh, the Money. Delightful. Two hundred Yoxa coins, and not one of them was mine to worry about.",
      "The spell sellers in town practically fall over themselves. Basic spells are cheap, the finest cost ten coins. I bought spells the way other people buy bread. Just keep clear of the rolling ball.",
    ],
    lust: [
      "The go-go dancer was my pick, naturally. A cheerful cartoon of a dancer, entirely respectable, and she follows you into your chess games.",
      "She works once per game. She picks an enemy piece at random, never the king, and turns it to your side. She dances next to it. When that piece is taken, so is her act. Save her for a tight position.",
    ],
    dopamine: [
      "Dopamine is for people who like a party. Three shots, and each one starts a song, and the place starts to dance.",
      "Waves of colour, happy ones or neon ones or heavy ones or sleepy ones, whichever the song feels like. Everybody dances, even the things that would eat you, and nobody lays a paw on you until the last note. Then it is business as usual, so mind where you stand.",
    ],
    sloth: [
      "Sloth, my dear friend. A robot that does the carrying. It is slow, and I never minded. A second bag, five more places.",
      "You can steer it yourself from your bag. It makes a lovely decoy: bears will go after it and leave you alone, for a few seconds. Never rush a robot, though. It does not care to be hurried.",
    ],
    rage: [
      "Rage was loud. You stand still, then you spin like a tasmanian devil, five seconds of pure fury.",
      "Anything that stands in the way is cut down. Afterwards the spin is gone for a whole minute and you wobble about like a pudding. Use it once, and well.",
    ],
  },
};
