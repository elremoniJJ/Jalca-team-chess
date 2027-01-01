import { cowTalk } from "./cow-speech";
/**
 * The five padlocks on the big box. Each one wants a sensible answer to a question a careful buyer asks before putting
 * money into a crypto project (a little compact DYOR: do your own research). Wrong answers keep the lock shut, explain
 * why, and let the player try again.
 */
export interface LockQuestion {
  title: string;
  ask: string;
  options: string[];
  /** Index of the right answer. */
  right: number;
  /** Why the right answer is right (shown after it is chosen, and for a wrong choice, as the hint). */
  why: string;
  /** What is said when a wrong answer is picked. */
  wrong: string;
}

export const LOCKS: LockQuestion[] = [
  {
    title: "Lock one: supply",
    ask: "Before you buy a token, what is the first thing you should find out about its supply?",
    options: [
      "How many followers the project has on social media",
      "The total supply, and how much of it is already in circulation",
      "Whether the logo looks professional",
      "What the price did yesterday",
    ],
    right: 1,
    why: "The total supply tells you how many tokens can ever exist, and how much is already out there. A small circulating supply next to a huge total means many more tokens are still to be released, and they can dilute you.",
    wrong: "The lock does not budge. Followers, logos and yesterday's price can all be bought or faked. Think about how many tokens can exist, and how many are already out.",
  },
  {
    title: "Lock two: concentration",
    ask: "You look at who holds the token, and a handful of wallets own most of the supply. What does that tell you?",
    options: [
      "It means the token is very popular",
      "The price can only go up from here",
      "A few holders could sell at once and crash the price, so it is a warning sign",
      "Nothing, wallets do not matter",
    ],
    right: 2,
    why: "When a few wallets hold most of the supply, any one of them can dump on everybody else. Check how concentrated the holders are before you buy, and be careful when the top few wallets own a large share.",
    wrong: "The lock stays shut. Ask yourself: if three wallets owned nearly everything, what could they do to the price on a bad day?",
  },
  {
    title: "Lock three: the team",
    ask: "Who is behind the project? What should you look for in the team?",
    options: [
      "A mysterious anonymous account is fine, the less you know the better",
      "People who are real and can be checked, with a track record you can look up",
      "Whoever has the most exciting profile picture",
      "A team that never answers questions, because that means they are busy",
    ],
    right: 1,
    why: "Real, checkable people with a history put their name on the line. Anonymous teams are not always bad, but then you must trust the code and the facts even more, because nobody can be held to account.",
    wrong: "The lock does not budge. If something goes wrong, who could you hold to account? Look for people you can actually check.",
  },
  {
    title: "Lock four: what it does",
    ask: "How do you check that a project is real, and not only a story?",
    options: [
      "If the website looks nice, it is real",
      "Read what it actually does, whether anyone uses it, and whether the code has been audited and can be read",
      "Ask in the project's own chat if it is good",
      "Buy a little first, and see if it goes up",
    ],
    right: 1,
    why: "A real project does something you can describe, has users you can see, and shows its code. An independent audit does not make a project safe, but a project that hides its code or skips checks has told you something.",
    wrong: "The lock stays shut. A nice website and a friendly chat cost almost nothing. Find out what it really does, and whether anyone has checked the code.",
  },
  {
    title: "Lock five: hurry",
    ask: "Someone promises guaranteed returns, and says you must buy tonight before it is too late. What do you do?",
    options: [
      "Buy now, before the price jumps",
      "Tell all your friends so they can get in too",
      "Walk away. Guaranteed returns and a rush are red flags, and you should only risk what you can afford to lose",
      "Borrow money, so you can buy more",
    ],
    right: 2,
    why: "Nobody can guarantee a return, and a rush is how people are pushed past their own checks. Take your time, do your own research, and never put in more than you could lose and still be fine.",
    wrong: "The lock holds. A promise of a sure profit and a ticking clock is the oldest trick there is. What would a calm, careful person do?",
  },
];

/** cowlevel and Spoon in the box: the only thing they ever offer. */
export const BOX_TALK = {
  cow: { ask: cowTalk("Want to buy some Doxa?"), answer: "I have no money.", after: cowTalk("Then I cannot help you. Moo.") },
  spoon: { ask: "Doxa is very cheap today. Honest.", answer: "I have no money.", after: "Come back when you do. Clink." },
};

/** What is said when the box is opened, by the locks or by Dionysus. */
export const RELEASE_LINES: { who: string; text: string }[] = [
  { who: "cowlevel", text: "I'm hungry." },
  { who: "Spoon", text: "Let's first thank our adventuring player, then get back to town." },
  { who: "cowlevel", text: "Thanks advent churner!" },
  { who: "Spoon", text: "Thanks for your help! Hope to see you around town, soon!" },
  { who: "cowlevel", text: "He's my flavor-right advent-churner, but you know what, Spoon? You're still my flavor-right fry-end." },
];

export const RESCUE_LINES: { who: string; text: string }[] = [
  { who: "Dionysus", text: "Seven turns of the clock, and a gentleman's chair kept the time. Stand back, mate!" },
  { who: "", text: "Dionysus lifts the lid off the huge box as if it were a hat. cowlevel and Spoon tumble out, blinking in the light." },
];
