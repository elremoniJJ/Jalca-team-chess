/**
 * The people of the ghost town and their twelve questions. Each question is answered from a
 * sign somewhere in the town; every person gives a hint in their own voice. The facts are the
 * ones on the signs (see readings.ts), with the town set in 1726 as a stand-in for 2026.
 */
export interface ForumQuestion {
  id: string;
  npc: string;
  /** The sign that holds the answer. */
  sign: string;
  prompt: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
}

export const QUESTIONS: ForumQuestion[] = [
  {
    id: "q1", npc: "lorimer", sign: "watertower",
    prompt: "Look at the old water tower, traveller. The town is empty, yet the pump still works. In its best week, how many buckets did our well draw every second, by the Chainspect Almanac?",
    options: ["About 500 buckets", "About 5,000 buckets", "About 50 buckets", "Not a single drop"], answer: 1,
  },
  {
    id: "q2", npc: "lorimer", sign: "station",
    prompt: "They say this town is dead, but the trains never stopped. How many passengers has the line carried since the day it opened?",
    options: ["About 3 billion", "About 30 billion", "About 300 billion", "About 3 trillion"], answer: 2,
  },
  {
    id: "q3", npc: "lorimer", sign: "landoffice",
    prompt: "The census says only a few thousand callers come here, but look at the Land Office ledger. How many houses stand in the book?",
    options: ["About 1,200", "About 12,000", "About 120,000", "Over a million"], answer: 3,
  },
  {
    id: "q4", npc: "webtree", sign: "tavern",
    prompt: "Let us play a guessing game! Go and stand at the saloon door and count. On an ordinary day, how many callers walk through?",
    options: ["About 30,000", "About 3,000", "About 300", "Not one"], answer: 1,
  },
  {
    id: "q5", npc: "roboklop", sign: "mine",
    prompt: "When this town was founded, one share of the gold mine sold for a fortune. Tell me, if you can bear it: what does one share fetch today?",
    options: ["Still over $100", "About $20", "Under $2", "Nothing at all"], answer: 2,
  },
  {
    id: "q6", npc: "roboklop", sign: "bank",
    prompt: "The bank vault looks grand. But how much gold is truly locked inside it today?",
    options: ["About $150 million", "About $15 million", "About $5 million", "Not a single coin"], answer: 2,
  },
  {
    id: "q7", npc: "henn", sign: "mansion",
    prompt: "See that mansion at the end of the road? When the town was founded, the great house, the team that built it, and its advisors took the land between them. How much of all the land was that?",
    options: ["About 10%", "About 25%", "About 44%", "About 70%"], answer: 2,
  },
  {
    id: "q8", npc: "zackds", sign: "census",
    prompt: "No hurry. Don't just look at the empty streets; check the register at the Census House. How many names are entered in this town?",
    options: ["About 33,600", "About 336,000", "About 3.4 million", "About 34 million"], answer: 2,
  },
  {
    id: "q9", npc: "tmin", sign: "factory",
    prompt: "The factory looks abandoned, but the machines still turn. Guess right, friend: how many full-time workers are on the floor?",
    options: ["About 18", "About 187", "About 1,870", "About 18,700"], answer: 1,
  },
  {
    id: "q10", npc: "tmin", sign: "timetable",
    prompt: "One more, and no cups this time. The timetable says the trains run every single day. How many passengers do they carry each day?",
    options: ["About 3.6 million", "About 36 million", "About 360 million", "About 3.6 billion"], answer: 2,
  },
  {
    id: "q11", npc: "zackds", sign: "boundary",
    prompt: "This town looks small, doesn't it? Walk to the stone at the end of the road and count. How many public neighbourhoods does it have?",
    options: ["4", "14", "41", "114"], answer: 2,
  },
  {
    id: "q12", npc: "dionysus", sign: "clock",
    prompt: "Spoon says the great clock never stops. cowlevel says it is already too late. So tell me, traveller: how many times does the clock tick every second?",
    options: ["About 9", "About 90", "About 900", "About 9,000"], answer: 1,
  },
  {
    id: "q13", npc: "jaxopaxo", sign: "church",
    prompt: "Look at the cornerstone by the church door, traveller. It says the day the bell was first rung. This is the year 1726 in our town, so tell me: about how long has this church stood?",
    options: ["About 1 year", "About 5 years", "About 25 years", "About 100 years"], answer: 1,
  },
  {
    id: "q14", npc: "henrysuso", sign: "registry",
    prompt: "Look at the Landowners' Register by my workshop, friend. A standard street has thirteen plots, and every plot has a different owner. If owners who act together hold a third of the street, they can stall the whole street council. How many owners must band together to hold that third? That number is the street's Nakamoto count.",
    options: ["3 owners", "4 owners", "5 owners", "7 owners"], answer: 2,
  },
];

export interface NpcTalk {
  /** The first time you speak to them. */
  meet: string;
  /** Every time after. */
  greet: string;
  right: string;
  wrong: string;
  /** When you have already won everything they offer this visit. */
  won: string;
  /** A hint per question, in their own voice. */
  hints: Record<string, string>;
  /** Idle chat, for people with no questions. */
  chat?: string[];
}

import { cowDeep } from "./cow-speech";
import { EGG_TALKS } from "./egg";

export const TALKS: Record<string, NpcTalk> = {
  // Four more of the angry townsfolk: they only talk.
  ...Object.fromEntries(
    Object.entries(EGG_TALKS).map(([id, t]) => [id, { meet: t.meet, greet: t.greet, right: "", wrong: "", won: "", hints: {}, chat: t.chat } as NpcTalk]),
  ),
  cow: cowDeep({
    meet: "Moo! It is you, our adventuring player! You opened the box! I dreamed of sandwiches the whole time in there. Thank you, thank you. I am so hungry. Do you have anything to eat?",
    greet: "Hello again, player! I can smell food somewhere. Is it you?",
    right: "Moo! Well done.",
    wrong: "Moo. Not quite.",
    won: "I have nothing more to ask today, player.",
    hints: {},
    chat: [
      "Dionysus says I think about food too much. I say I think about it exactly enough.",
      "The box was dark, and it smelled of old wood. I would rather smell a bakery.",
      "I am hungry. Did I say that already? I am hungry.",
    ],
  }),
  spoon: {
    meet: "How do you do, dear player! I am Spoon, at your service. We never properly thanked you for the box. If you ever have a little money, I am told Doxa is very cheap today. No pressure at all, of course.",
    greet: "Welcome back, dear player. A polite reminder that Doxa is still very cheap. Only if you wish, of course.",
    right: "Splendid.",
    wrong: "Perhaps not.",
    won: "I have nothing more to ask today, dear player.",
    hints: {},
    chat: [
      "Doxa is available at a very fair price, and one should always be polite about it.",
      "cowlevel is a dear friend, but she eats a great deal. A great deal.",
      "Thank you again for the rescue. I mean it, and I will keep saying it.",
    ],
  },
  lorimer: {
    meet: "Ha! A new face. Welcome to the old town, traveller. Quiet, aye, but my forge is still hot, and I trade spells for sharp minds.",
    greet: "Back again! The fire is still lit.",
    right: "Sharp as a good blade! Take this, with my thanks.",
    wrong: "Not quite, friend. No need to be glum. Go and read it again, and it will come to you.",
    won: "You have emptied my coffer for this visit, friend. Come back another day, and we will see what the fire has for you.",
    hints: {
      q1: "Go and read the keeper's notice at the old water tower, south of the road.",
      q2: "Go and read the Station Master's board at the station, in the far south.",
      q3: "Go and read the ledger at the Land Office, west of the road to the station.",
    },
  },
  dionysus: {
    meet: "Shh. Spoon says you are new here. cowlevel says you are late. Both are right, in their way. Riddles are my trade, traveller.",
    greet: "Spoon remembers you. cowlevel does not. cowlevel never remembers.",
    right: "Spoon says well done. cowlevel says it was luck. Take your prize.",
    wrong: "Spoon sighs. cowlevel laughs. Go and look again, traveller. The answer is written where time is told.",
    won: "No more riddles today. Even Spoon and cowlevel must rest at the end of the world.",
    hints: { q12: "Look to where time is told: the tower south of the plaza. Read the plaque on the great clock." },
  },
  roboklop: {
    meet: "Listen well! The mayor has abandoned this town, and he took his promises with him. I am Roboklop, and I deal in hard truths and harder spells.",
    greet: "Again you come to hear the truth. Good. Few do.",
    right: "Correct. Cold, but correct. Take what you have earned.",
    wrong: "Wrong. The numbers do not care how you feel. Go and read them again.",
    won: "I have told you all I will today. The numbers will still be bad tomorrow.",
    hints: {
      q5: "The share price is posted at the mine mouth, in the hills across the east bridge. Read it.",
      q6: "The bank is across the east bridge, near the mansion road. The notice is on its door.",
    },
  },
  henn: {
    meet: "...You noticed me. Most do not. I have watched this crowd for a long time, and I saw this coming.",
    greet: "You again. I told you what I saw.",
    right: "As I thought. You see things clearly. Take it.",
    wrong: "No. Look again, and look closer. Things are rarely as grand as they seem.",
    won: "You read the founding book and you read it right. I will be here, watching.",
    hints: { q7: "The mansion stands at the end of the east road, beyond the bank. The founding book is at its gatepost." },
  },
  tmin: {
    meet: "Step right up, friend! Three cups, one ball, and a little spell on the table. Bet a spell and guess where the ball is, and you win three back. But first, a question or two for the sharp-eyed.",
    greet: "Ah, my favourite customer! Cups or questions today?",
    right: "Ha! Right on the ball. A prize for you!",
    wrong: "Not this time, friend. The ball is never where you think. Have another look at the notice, then try again.",
    won: "You have cleaned me out of questions today. Come back soon, the cups will wait.",
    hints: {
      q9: "Read the notice at the factory gate, far in the south-east, past the south bridge.",
      q10: "The timetable board stands on the station platform, in the far south.",
    },
  },
  zackds: {
    meet: "Hello there. Sit a while, if you like. The fish are not biting, but then, I am in no hurry at all.",
    greet: "Ah, you are back. The river is still here, and so am I.",
    right: "Easy does it, and you got there. Nicely done. Here you go.",
    wrong: "That is alright. No hurry. Go and read it again, and take your time.",
    won: "That is everything I know for today. Come and fish with me another time.",
    hints: {
      q8: "The register is at the Census House, across the east bridge, north of the road.",
      q11: "Walk down the south road to the boundary stone, past the station, and read it.",
    },
  },
  jaxopaxo: {
    meet: "Mind the paint! I am putting a golden rainbow on this dirty old church. One stroke at a time. It will be the finest thing in town.",
    greet: "Ah, there you are. Do you see how it shines?",
    right: "Splendid! You have a painter's eye for detail. Here, a little something for the trouble.",
    wrong: "Not quite! Look closer at the cornerstone by the church door, and count the years from the day the bell was rung.",
    won: "My paint pot is empty of questions for today. Come back when the rainbow has a little more gold.",
    hints: { q13: "Read the cornerstone just beside the church door, right next to me. Count the years since the bell was first rung." },
    chat: [
      "Everyone says the church is a ruin. I say a rainbow only needs a little paint.",
      "Gold paint is dear, and my pot is nearly empty, but I will finish this arch first.",
      "Folk walk past without looking up. That is a pity. Look up!",
    ],
  },
  henrysuso: {
    meet: "Ah, a visitor! Henry_Suso, woodworker and gentleman, at your service. I have loved this town since the day I came, and I still believe it could be great one day. I am not as sure as I once was. Still: the hat stays on.",
    greet: "Welcome back, friend. Sawdust on my boots, and a little hope in my pocket. Less than before, but some.",
    right: "Just so! A gentleman counts his plots carefully. Take this, with my compliments.",
    wrong: "Close, but no. Go and read the Landowners' Register again, and mind the rule about a third.",
    won: "The workshop is out of spells for today, friend. Come back when the shavings have swept themselves.",
    hints: { q14: "Read the Landowners' Register, the board beside my workshop, by the river a little north-east of the water tower. Count the owners, and mind the rule of a third." },
    chat: [
      "I am always building something. A table, a bench, a better town. The first two are easier.",
      "A good meme is like good joinery: simple, and it holds. The hat stays on.",
      "They say the town is empty. I say there is more room for the workshop.",
    ],
  },
  webtree: {
    meet: "Welcome, welcome to my shop! The shelves are bare, I am afraid, but I have something better: opinions about games. I have played hundreds, and I rate every one of them.",
    greet: "Ah, my friend! Have you played anything good lately? I want to hear everything.",
    right: "Correct! Well done, you have a sharp mind. Here, a prize for you.",
    wrong: "Not quite, but every game is lost a few times before it is won. Go and read the board again.",
    won: "That is all the prizes I have today. But here is my top three of every game I have played: first, Delulu Canyon, a parlour game of daring and bluff on a painted canyon board. Second, Goblox, a table game of wooden blocks and goblins. Third, Jalca, a chess game for travelling magicians that is played in a great arena, they say.",
    hints: { q4: "The saloon's tally board stands by the tavern door, west of the plaza. Read the callers counted." },
    chat: ["My favourite game is Delulu Canyon, then Goblox, then Jalca. Ask me why!", "A game is only as good as the company you play it with."],
  },
};
