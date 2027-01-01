import type { Npc } from "./world";

import { cowDeep, cowTalk } from "./cow-speech";

/**
 * Henn's quest: the egging of the mayor's mansion. The player must win over seven townsfolk (by beating each at
 * Nightmarish spell chess), and then they all go to the mansion together.
 *
 * Progress is kept in the account's perks:
 *   fe-on        Henn has told the player about the plan.
 *   fe-ok-<id>   the person has given their respect and said "let me know" (not in the party yet).
 *   fe-in-<id>   the person has joined the player's party.
 *   fe-done      the egging has happened (reserved for the second half of the quest).
 */
export const EGG_RECRUITS = ["dionysus", "webtree", "lorimer", "zackds", "cow", "spoon", "henrysuso"] as const;
export type EggRecruit = (typeof EGG_RECRUITS)[number];

/** The crowd already angry at the mayor: they walk to the mansion with Henn. */
export const EGG_CROWD = ["roboklop", "tmin", "jaxopaxo", "georgia", "charm", "agnostic", "mechanisus"] as const;

export const eggOn = (owned: string[]) => owned.includes("fe-on");
export const eggDone = (owned: string[]) => owned.includes("fe-done");
export const eggOkPerk = (id: string) => `fe-ok-${id}`;
export const eggInPerk = (id: string) => `fe-in-${id}`;
export const isRecruit = (id: string): id is EggRecruit => (EGG_RECRUITS as readonly string[]).includes(id);
/**
 * A follower can be asked to give the hero some space: they go back to their usual place and wait there.
 *   fe-away-<id>-<n>   the n-th time the hero asked for space
 *   fe-back-<id>-<n>   the n-th time they joined again (they follow while the away and back counts match)
 */
export const awayN = (owned: string[], id: string): number => {
  let n = 0;
  for (const p of owned) {
    const m = new RegExp(`^fe-away-${id}-(\\d+)$`).exec(p);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n;
};
export const backN = (owned: string[], id: string): number => {
  let n = 0;
  for (const p of owned) {
    const m = new RegExp(`^fe-back-${id}-(\\d+)$`).exec(p);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n;
};
export const inParty = (owned: string[], id: string) => owned.includes(eggInPerk(id)) && awayN(owned, id) <= backN(owned, id);
/** The marker for "give me some space" (nothing when they are already waiting). */
export const spacePerks = (owned: string[], id: string): string[] => (inParty(owned, id) ? [`fe-away-${id}-${awayN(owned, id) + 1}`] : []);
/** What is recorded when someone joins (or joins again after waiting). */
export const joinPerks = (owned: string[], id: string): string[] => {
  const a = awayN(owned, id);
  return [eggInPerk(id), ...(a > backN(owned, id) ? [`fe-back-${id}-${a}`] : [])];
};
/**
 * A follower who does a job for the whole party (Dionysus blows the Orc horn) is asked to start with "fh-on-<id>-<n>"
 * and to stop with "fh-off-<id>-<n>". The job is on while the starts outnumber the stops and the person is in the party.
 */
const jobN = (owned: string[], id: string, kind: "on" | "off"): number => {
  let n = 0;
  for (const p of owned) {
    const m = new RegExp(`^fh-${kind}-${id}-(\\d+)$`).exec(p);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n;
};
/** `job` names one of several jobs a person does ("torch"); the first job of a person has no name. */
const jobKey = (id: string, job: string) => (job ? `${id}_${job}` : id);
export const jobOn = (owned: string[], id: string, job = ""): boolean => {
  const k = jobKey(id, job);
  return inParty(owned, id) && jobN(owned, k, "on") > jobN(owned, k, "off");
};
/** The marker that switches the job on (when it is off) or off (when it is on). */
export const jobToggle = (owned: string[], id: string, job = ""): string => {
  const k = jobKey(id, job);
  return `fh-${jobOn(owned, id, job) ? "off" : "on"}-${k}-${Math.max(jobN(owned, k, "on"), jobN(owned, k, "off")) + 1}`;
};
export const partyOf = (owned: string[]): string[] => EGG_RECRUITS.filter((id) => owned.includes(eggInPerk(id)));
export const allJoined = (owned: string[]) => partyOf(owned).length === EGG_RECRUITS.length;
export const missingNames = (owned: string[]): string[] =>
  EGG_RECRUITS.filter((id) => !owned.includes(eggInPerk(id))).map((id) => EGG_NAMES[id]);

export const EGG_NAMES: Record<EggRecruit, string> = {
  dionysus: "Dionysus",
  webtree: "WebTree",
  lorimer: "Lorimer",
  zackds: "ZackDS",
  cow: "cowlevel",
  spoon: "Spoon",
  henrysuso: "Henry_Suso",
};

/** Four more angry townsfolk, standing in the town centre. They only talk. */
export const EGG_NPCS: Npc[] = [
  { id: "georgia", name: "ICP_Georgia", role: "Gold counter", r: 10, c: 9, face: -1 },
  { id: "charm", name: "charm", role: "Doubter", r: 12, c: 9, face: -1 },
  { id: "agnostic", name: "Agnostic", role: "Bystander", r: 11, c: 10, face: -1 },
  { id: "mechanisus", name: "MechanisusAF", role: "Ruined investor", r: 13, c: 10, face: -1 },
];
export const REMARK_ONLY = new Set(EGG_NPCS.map((n) => n.id));

/** What Henn says, step by step, when he lets the player in on the plan. */
export const HENN_PLAN = {
  intro:
    "I am watching the mansion. The man in it, Mayor DOM, took the town's good name and its gold, and he has not once come down the road to look at what is left. Words have not moved him. So I have another idea.",
  idea: "Eggs. A great many eggs, thrown at his fine white walls, by everyone in this town who has had enough. Not just me. All of us, together.",
  how: "The others will not follow a stranger. But I hear you have become quite good at spell chess. Beat each of them at their very hardest game, the Nightmarish one, and they will respect you enough to join us. Dionysus, WebTree, Lorimer, ZackDS, cowlevel and Spoon. All six. Then come back to me.",
  waiting: (names: string[]) => `Not yet. We need everyone for this egging. Still missing: ${names.join(", ")}.`,
  ready:
    "All seven! You did it! Ha! Now we have a crowd, and it is a day to remember. The others are waiting in the town centre and will follow us. Shall we march on the mansion?",
  after: "Ah, the day we egged the mansion. Best day this town ever had. Don't tell the agents I said so.",
};

/** What each of the seven says when the player has beaten them at Nightmarish, and the answers the player can give. */
export const RESPECT: Record<EggRecruit, string> = {
  dionysus:
    "Shh. Spoon says you play like a storm. cowlevel says it was luck. Spoon is right, as he usually is. You have my respect, player. And Henn's eggs? Spoon wants in, and so do I.",
  webtree:
    "Hm. I have not lost a game like that in many years. Very well. You have earned my respect, and my help with Henn's eggs. That mansion has had it coming.",
  lorimer:
    "Ha! That was a hammer on a hot blade, friend! You have my respect, and my arm besides. I will throw eggs at that mansion with you.",
  zackds:
    "Well, I'll be. I cast my line for a quiet evening and caught a champion instead. You have my respect. Henn's egging? Count me in. Quietly.",
  cow: cowTalk("Moo. That is a word of great respect where I come from. I will help throw the eggs, player. As long as there is cake at the end."),
  spoon:
    "Splendid! Quite splendid, dear player. You have my respect, and cowlevel's too, though cowlevel will not say so. We shall help with Henn's eggs, politely.",
  henrysuso:
    "Well, I'll be. Out-thought at my own bench. You have my respect, and a good pair of hands besides. That mansion could do with a few eggs. I will bring my torch, so we can see where they land.",
};
export const RESPECT_CHOICES = {
  later: "Thanks, I'll come back for you when we march.",
  join: "Great, come with me to the mansion!",
};
export const RESPECT_REPLY: Record<"later" | "join", Record<EggRecruit, string>> = {
  later: {
    dionysus: "Of course. Spoon and I will be right here.",
    webtree: "Very well. Come to me when you are ready.",
    lorimer: "Aye. The forge will be hot when you need me.",
    zackds: "No hurry. The fish aren't going anywhere.",
    cow: cowTalk("Okay! I will wait. Moo."),
    spoon: "Of course, dear player. Whenever you are ready.",
    henrysuso: "Right you are. I will be at the workshop, sanding something.",
  },
  join: {
    dionysus: "Then lead on, player. We follow.",
    webtree: "Then lead on. I am right behind you.",
    lorimer: "Now we are talking! Lead the way.",
    zackds: "Lead on, then. I'll bring my rod, just in case.",
    cow: cowTalk("Yay! I am coming! Which way is the cake?"),
    spoon: "Delightful! Lead on, dear player.",
    henrysuso: "Then lead on. Let me fetch the torch.",
  },
};
export const READY_ASK: Record<EggRecruit, string> = {
  dionysus: "Are you ready for us to join you, player?",
  webtree: "Is it time? Do you want me with you now?",
  lorimer: "Ready for me to come along now, friend?",
  zackds: "Want me along now?",
  cow: cowTalk("Is it time? Can I come now?"),
  spoon: "Is it time, dear player? Shall we come along?",
  henrysuso: "Want me along now? The torch is ready.",
};
/** What they say before the player has beaten them at the hardest game, once Henn's plan is known. */
export const NEED_NIGHTMARISH: Record<EggRecruit, string> = {
  dionysus: "Spoon says Henn has plans. cowlevel says they involve eggs. I will hear you out, but only once you have beaten me at my hardest game.",
  webtree: "Henn has been muttering about the mansion again. If you want my help, beat me at my hardest game first.",
  lorimer: "Henn has been at it again, has he? If you want my arm for it, beat me at my very hardest game, friend.",
  zackds: "Henn talks and talks. If you want me along, win my hardest game, and then we'll see.",
  cow: cowTalk("Henn says there are eggs. I like eggs. Beat me at the hardest game, and I will come."),
  spoon: "Henn has a plan, I hear. Beat me at my very hardest game, dear player, and we shall discuss it politely.",
  henrysuso: "Henn has been ranting about the mansion again. If you want me along, beat me at my hardest game first. I am a fair carpenter, and a fair player.",
};

/** The people who only talk: a few words each (never about anything but the town). */
export const EGG_TALKS: Record<string, { meet: string; greet: string; chat: string[] }> = {
  georgia: {
    meet: "Don't mind me. I am counting the gold wagons leaving the mansion yard. Every week, the same number, by night. I keep a tally in chalk.",
    greet: "Eleven wagons this week. Eleven. Nobody believes me.",
    chat: [
      "The bells they ring to say business is booming? Wet rope, I say. Somebody is pulling it from the inside.",
      "Twice the magistrate's coach has rolled in here, and twice it left with its curtains drawn.",
      "The men who sit on the mansion steps in fine hats are paid to smile. Don't ask who pays them.",
    ],
  },
  charm: {
    meet: "The mayor promised us a Seventy-Day Harvest. Did it fail, then? I only ask.",
    greet: "The Harvest. Has it failed?",
    chat: [
      "He promised a full barn. Now it seems he is already dreaming of next year's fields.",
      "Seventy days, he said. I counted. I am still counting.",
    ],
  },
  agnostic: {
    meet: "Honestly, I only want to know one thing: did anyone really think the barns would fill by next year, when the mill is not even built?",
    greet: "Still no mill. Still asking.",
    chat: [
      "A harvest festival without a mill is a very big party for very few loaves.",
      "I am not angry. I am only counting what was promised against what was built.",
    ],
  },
  mechanisus: {
    meet: "The Harvest cut my savings by seventy in the hundred. A great success, the mansion tells us, and for all the leeches who sup at its table.",
    greet: "Oh, it's you. Come to admire my shrunken purse?",
    chat: [
      "Seventy in the hundred! If that is what success costs, I should hate to see a failure.",
      "The mansion is full of well-fed insiders. The rest of us eat the porridge from the bottom of the pot.",
    ],
  },
};

/** An extra word from the two who are already in town (shown with their other talk). */
export const EGG_EXTRA: Record<string, string> = {
  henn: "When the carts leave the mansion by night, I do not ask where they go. I only count how few come back.",
  georgia: "Henn is rounding people up for something. If it is about the mansion, I will be there, tally in hand.",
  charm: "Henn talks of eggs. I only ask: does the mansion deserve them?",
  agnostic: "Henn's egging plan? I only want to know whether it will fill a single barn.",
  mechanisus: "Eggs, says Henn. After what the Harvest did to my savings, I would throw the whole henhouse.",
  roboklop: "Count the lamps lit in the town. Then count the lamps lit in the mansion. Tell me the difference.",
};

/** Who has something new to say because of Henn's quest (they get a golden arrow again). */
export function eggNews(owned: string[], tiersBeaten: (perks: string[], npc: string) => number): string[] {
  const out: string[] = [];
  if (allJoined(owned) && !eggDone(owned)) out.push("henn");
  if (eggOn(owned)) for (const id of EGG_RECRUITS) if (!inParty(owned, id) && tiersBeaten(owned, id) >= 4) out.push(id);
  return out;
}

/** What a follower says when the hero taps them: ideas for something new to do, a request for some space, how they are. */
export const FOLLOW_ASK = {
  ideas: "Any ideas what to do next?",
  space: "Could you give me some space?",
  how: "How are you?",
  never: "Never mind.",
};
export const FOLLOW_TALK: Record<EggRecruit, { ideas: string; space: string; how: string }> = {
  dionysus: {
    ideas: "Nothing yet. Spoon says I think too loudly to have any.",
    space: "Of course, player. Spoon and I will be right where you found us.",
    how: "Quiet, thank you. The quiet ones always see the most.",
  },
  webtree: {
    ideas: "Nothing.",
    space: "Fair enough. You know where my shop is.",
    how: "Well enough. Busy, as always.",
  },
  lorimer: {
    ideas: "Nothing yet, friend. If the anvil gives me one, you will be the first to hear.",
    space: "Aye. Back to the forge, then. It will be hot when you want me.",
    how: "Strong as a hammer, friend. All this walking is good for the arm.",
  },
  zackds: {
    ideas: "Can't think of any at the moment. The river hasn't told me anything new.",
    space: "Sure thing. I'll be down by the water if you need me.",
    how: "Can't complain. It's a good evening for it. Quiet.",
  },
  cow: cowDeep({
    ideas: "Nothing yet. Moo. Is there cake?",
    space: "Okay! Moo. I will go and see if the cake has come.",
    how: "Good! I like walking. It is nice to be out.",
  }),
  spoon: {
    ideas: "Nothing at the moment, dear player. I shall think it over, politely.",
    space: "Of course, dear player. Do take all the space you need.",
    how: "Splendid, dear player. Quite splendid. And yourself?",
  },
  henrysuso: {
    ideas: "Nothing yet. If the mansion had a loose board, I would have an idea. Or a hammer.",
    space: "Aye. Back to the workshop, then. Sawdust will not sweep itself.",
    how: "Sound as a well-seasoned beam. All this walking is good for the knees.",
  },
};
