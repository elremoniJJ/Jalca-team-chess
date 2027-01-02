/**
 * The Quest introduction: the four prologue scenes and the wizard's talk.
 * All the words live here so they can be edited without touching the game.
 * English level: B2 at most.
 */

export interface PrologueScene {
  id: "king" | "eyes" | "frozen" | "you";
  caption: string;
}

export const PROLOGUE: PrologueScene[] = [
  {
    id: "king",
    caption: "Long ago, this kingdom was peaceful. Then the king went mad.",
  },
  {
    id: "eyes",
    caption:
      "Now every land feels the king's power. His cruelest pieces, the Jalca, hold each region in check.",
  },
  { id: "frozen", caption: "Everyone is too afraid to move." },
  { id: "you", caption: "And now... you are here." },
];

export interface WizardChoice {
  text: string;
  next: string;
}

export interface WizardNode {
  say: string;
  /** Choices the player taps. Without choices the player taps to continue. */
  choices?: WizardChoice[];
  /** Next node when there are no choices; "@end" finishes the talk. */
  next?: string;
  /** Said only on level 1 (the witch who teaches spell chess lives there and nowhere else); skipped on other levels. */
  onlyLevel1?: boolean;
}

/** The node to go to after `id`, skipping the lines that belong to level 1 alone when the player is on another level. */
export function wizardTarget(nodes: Record<string, WizardNode>, id: string, level: number): string {
  let cur = id;
  for (let i = 0; i < 8; i++) {
    const n = nodes[cur];
    if (!n || !n.onlyLevel1 || level === 1) return cur;
    cur = n.next ?? "@end";
  }
  return cur;
}

export const WIZARD_START = "start";
/** Where the "?" button starts: the how-to-play tips. */
export const WIZARD_TIPS = "tip1";
/** The hint when the player has not moved for a while. */
export const WIZARD_NUDGE = "nudge";
export const WIZARD_END = "@end";
/** The short hello when the player has already seen the introduction. */
export const WIZARD_AGAIN = "again";
/** The wizard's one-line hello when the Wizard tour switch is off. */
export const WIZARD_PLAIN = "plain";
/** The same short hello, when the bag has not been given yet: it ends by handing it over. */
export const WIZARD_PLAIN_GIFT = "plainG";
/** The hello for a returning player who has not been given the bag yet. */
export const WIZARD_AGAIN_GIFT = "againG";
/** Talks that end with the wizard handing over the bag. */
export const WIZARD_GIVES_BAG = ["start", "plainG", "againG"];

const SAVE_THEM = "Will you try to save them?";
const GO_TALK =
  "Go and talk to the people here. Listen to them. Maybe they can help you to help them.";

export const WIZARD_NODES: Record<string, WizardNode> = {
  plain: {
    say: "Oh good, you're here. You'll help these poor plebs, won't you?",
    choices: [
      { text: "Of course.", next: "plainYes" },
      { text: "Maybe.", next: "plainMaybe" },
      { text: "Nah, I'm just visiting.", next: "plainNo" },
    ],
  },
  plainYes: { say: "Super magic! Good luck, player!", next: "plainHomes1" },
  plainMaybe: { say: "Ah, well, hopefully!", next: "plainHomes1" },
  plainNo: {
    say: "Do what you can, where you are, with what you have, for who you can, player!",
    next: "plainHomes1",
  },
  plainHomes1: {
    say: "The witch who teaches spell chess is at home, in one of these houses. I don't know which one.",
    onlyLevel1: true,
    next: "plainHomes2",
  },
  plainHomes2: {
    say: "Tread carefully. The Jalca have taken everything except people's homes, so they guard them fiercely. Walk into the wrong house and expect a fight.",
    next: WIZARD_END,
  },

  plainG: {
    say: "Oh good, you're here. You'll help these poor plebs, won't you?",
    choices: [
      { text: "Of course.", next: "plainGYes" },
      { text: "Maybe.", next: "plainGMaybe" },
      { text: "Nah, I'm just visiting.", next: "plainGNo" },
    ],
  },
  plainGYes: { say: "Super magic! Good luck, player!", next: "plainGHomes1" },
  plainGMaybe: { say: "Ah, well, hopefully!", next: "plainGHomes1" },
  plainGNo: {
    say: "Do what you can, where you are, with what you have, for who you can, player!",
    next: "plainGHomes1",
  },
  plainGHomes1: {
    say: "The witch who teaches spell chess is at home, in one of these houses. I don't know which one.",
    onlyLevel1: true,
    next: "plainGHomes2",
  },
  plainGHomes2: {
    say: "Tread carefully. The Jalca have taken everything except people's homes, so they guard them fiercely. Walk into the wrong house and expect a fight.",
    next: "giftEnd",
  },
  start: {
    say: "You can move? Just like me! You must be new here.",
    choices: [
      { text: "Who are you?", next: "p1" },
      { text: "What do you mean?", next: "p2" },
      {
        text: "I know who you are and what is going on. I don't need your help, thanks.",
        next: "p3",
      },
    ],
  },

  // 1. Who are you?
  p1: {
    say: "I am a wizard. I travel between worlds. Do you know where you are?",
    choices: [
      { text: "No, I don't. Tell me.", next: "p11" },
      { text: "Yes, I do.", next: "p12" },
      { text: "No, but I like surprises. Don't tell me!", next: "p13" },
    ],
  },
  p11: {
    say: `You are in the mad king's kingdom, in one of its villages. You can move, but these people cannot. ${SAVE_THEM}`,
    choices: [
      { text: "Do I have to?", next: "p111" },
      { text: "No, I'm scared too.", next: "p112" },
      { text: "Yes!", next: "p113" },
    ],
  },
  p111: {
    say: "No. Nobody has to. We can both move, and these people cannot. What will you do with that choice?",
    choices: [
      { text: "I think I could help them.", next: "e_help" },
      { text: "I could talk to them first and learn more.", next: "e_learn" },
    ],
  },
  e_help: {
    say: "Great! Talk to them. If you help them, they will help you.",
    next: "warn1",
  },
  e_learn: {
    say: "Good idea! Talk to them and hear what they are going through.",
    next: "warn1",
  },
  p112: {
    say: `Being careful is a strength! ${GO_TALK}`,
    next: "warn1",
  },
  p113: {
    say: `Wonderful energy! ${GO_TALK}`,
    next: "warn1",
  },
  p12: {
    say: `Good. This is the mad king's kingdom, and these people are stuck. You can move. ${SAVE_THEM}`,
    choices: [
      { text: "How am I supposed to do that?", next: "p121" },
      {
        text: "I don't know. Maybe the king has a good reason to keep these people in check.",
        next: "p122",
      },
    ],
  },
  p121: {
    say: "Step by step. Talk to the people here and answer their questions. If you answer well, they will give you spells. Spells are your power against the king's pieces.",
    next: "warn1",
  },
  p122: {
    say: "Maybe he thinks so. But it is not good for the people. Will you talk to the people to find out, or will you go to the king?",
    choices: [
      { text: "I'll talk to the people.", next: "e_people" },
      { text: "I'll talk to the king.", next: "e_king" },
    ],
  },
  e_people: {
    say: "Very well. Don't believe everything people say when they are afraid. Listen to them, then decide for yourself. Good luck!",
    next: "warn1",
  },
  e_king: {
    say: "Very well. But the king will not see you just because you have no problem with him. The people here can help you reach him, so talk to them first. Good luck!",
    next: "warn1",
  },
  p13: {
    say: "Alright! But with your power to move, will you try to save these people?",
    choices: [
      { text: "Of course. That's why I'm here.", next: "e_wonder" },
      {
        text: "Is there anything to do here besides saving people?",
        next: "p132",
      },
    ],
  },
  e_wonder: {
    say: `Wonderful! ${GO_TALK}`,
    next: "warn1",
  },
  p132: {
    say: "Hmm, I'm not sure. Maybe, if the village is saved, the people can go back to the things they used to do.",
    choices: [
      { text: "OK, then I will save them!", next: "e_fantastic" },
      { text: "I see. I'll come back when they are saved.", next: "e_wish" },
    ],
  },
  e_fantastic: {
    say: "Fantastic! Go and talk to them. If you try to help them, they will try their best to help you.",
    next: "warn1",
  },
  e_wish: {
    say: "As you wish. But I don't think anything will change if nobody helps them.",
    next: "warn1",
  },

  // 2. What do you mean?
  p2: {
    say: "Like me, you travel between worlds. I can tell, because if you lived here, you would be too scared to move, like everyone else.",
    choices: [
      { text: "Why are they scared?", next: "p21" },
      { text: "Scared of what?", next: "p22" },
      { text: "I'll go and talk to them.", next: "e_hear" },
    ],
  },
  p21: {
    say: "A mad king took control of all the lands in his kingdom. He put his cruelest pieces in charge of every region, to keep everyone in check.",
    choices: [
      { text: "I'll go and talk to them.", next: "e_hear" },
      { text: "I'm not sure I can help.", next: "e_decide" },
    ],
  },
  p22: {
    say: "Of the mad king, and the terrible pieces he sent to every region. The Jalca bots keep everyone in check, all the time!",
    choices: [
      { text: "I'll go and talk to them.", next: "e_hear" },
      { text: "I'm not sure I can help.", next: "e_decide" },
    ],
  },
  e_hear: {
    say: "Yes. Hear them out. If you try to help them, they will help you in your quest.",
    next: "warn1",
  },
  e_decide: {
    say: "You don't have to decide now. Talk to them first. Then decide.",
    next: "warn1",
  },

  // 3. "I know everything" gets only the short warning.
  p3: {
    say: "Ah, very good! Good luck, and play well!",
    next: "p3w",
  },
  p3w: {
    say: "Just one warning: the soldiers who walk around can take your spells. Keep away from them! Good luck!",
    next: "giftEnd",
  },

  // The warning: every other path goes through here.
  warn1: {
    say: "Before you go, I must warn you. Some of the king's soldiers walk around this land. They never stay in one place.",
    next: "warn2",
  },
  warn2: {
    say: "If a soldier reaches you, it takes all your spells. Keep away from them. Stay next to one for about one second and it will strike, so step away fast!",
    next: "warn3",
  },
  warn3: {
    say: "Be careful in the other lands, too. Some creatures there are dangerous. One hit takes half of your health, and a second hit sends you back. If you are hurt, look for a chef: a good meal will make you strong again.",
    next: "warn4",
  },
  warn4: {
    say: "I cannot protect you while you walk. But when you talk with the people, everything stops, so you are safe then.",
    next: "homes1",
  },
  // The witch who teaches spell chess, and why homes are private.
  homes1: {
    say: "The witch who teaches spell chess is at home, in one of these houses. I don't know which one.",
    onlyLevel1: true,
    next: "homes2",
  },
  homes2: {
    say: "Tread carefully. The Jalca have taken everything except people's homes, so they guard them fiercely. Walk into the wrong house and expect a fight.",
    next: "gift",
  },

  // The bag: every path that starts the journey goes through one of these.
  gift: {
    say: "One more thing. Take this bag. Inside is a spell-binder: keep every spell you earn in it, each on its own scroll. Tap yourself to open the bag.",
    next: "tipsAsk",
  },
  giftEnd: {
    say: "Oh, and take this bag. Inside is a spell-binder: keep every spell you earn in it, each on its own scroll. Tap yourself to open the bag.",
    next: WIZARD_END,
  },
  againG: {
    say: "Welcome back, traveller! You forgot your bag. Inside is a spell-binder: keep every spell you earn in it, each on its own scroll. Tap yourself to open it.",
    next: "again",
  },

  // How to play.
  tipsAsk: {
    say: "Would you like a word of advice?",
    choices: [
      { text: "Yes, show me.", next: "tip1" },
      { text: "No, I will work it out.", next: "tipNo" },
    ],
  },
  tip1: {
    say: "The people here will give you spells if you pass their tests. Those spells are for spell chess, against the Jalca who rules this land.",
    next: "tip2",
  },
  tip2: {
    say: "And be careful. Not everyone here is friendly, and not everything is, either.",
    next: "bye",
  },
  tipNo: {
    say: 'Brave! You can ask me again with the "?" button.',
    next: "bye",
  },
  bye: {
    say: "Good luck, and play well!",
    next: WIZARD_END,
  },

  // The hint for a player who has not moved yet.
  again: {
    say: "Welcome back, traveller! The people here still need you. Do you want a reminder of how things work?",
    choices: [
      { text: "Yes, please.", next: "tip1" },
      { text: "No, I remember.", next: "againEnd" },
    ],
  },
  againEnd: {
    say: "Then off you go. Good luck!",
    next: WIZARD_END,
  },
  nudge: {
    say: "Psst! These people are waiting for you.",
    next: WIZARD_END,
  },
};
