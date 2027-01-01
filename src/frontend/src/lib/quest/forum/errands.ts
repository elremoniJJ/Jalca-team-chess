/**
 * The small errands of the people of the ghost town. An errand is a short talk made of nodes: what the
 * person says, and what the player can answer. Progress is kept on the account as perks "fq-<person>-<n>"
 * (n = the furthest step reached), so it fits in the perk list.
 */
import { SPIKES_MAX, spikesLeft, type ItemId } from "../inventory";
import { bikeBroken, streakOf } from "./fud";

export interface ErrandChoice {
  /** What the player says or does. */
  label: string;
  /** The node it leads to. "@play" starts the rematch game instead. */
  to: string;
}
export interface ErrandNode {
  say: string;
  /** Reaching this node records this step of the errand. */
  step?: number;
  /** Reaching this node gives the player this item (saved as the perk "fi-<item>"). */
  item?: "chair" | "waifu";
  /** Reaching this node puts these things in the player's bag (the first time only). */
  gives?: string[];
  /** Reaching this node takes these things back from the player. */
  takes?: string[];
  /** Reaching this node mends the player's dual-cycle. */
  mend?: boolean;
  /** Reaching this node gives the player whatever of the climbing kit (rope, spikes, hammer, torch) they are missing. */
  kit?: boolean;
  /** Something the player is told they have received, shown as a note. */
  gift?: string;
  choices: ErrandChoice[];
}
export interface Errand {
  /** Where the talk starts the first time, and when it is picked up again after the first step. */
  start: string;
  remind: string;
  /** Where the talk begins once the player is past the first steps (null: use start/remind as usual). */
  entry?: (owned: string[], step: number, bag: string[]) => string | null;
  nodes: Record<string, ErrandNode>;
}

export const questPerk = (npc: string, n: number) => `fq-${npc}-${n}`;
export const itemPerk = (item: string) => `fi-${item}`;

/** The reward of Henry's that the player does not have yet, if they have one of the two (the prize of the rematch). */
export function henryPrize(owned: string[]): "chair" | "waifu" | null {
  const chair = owned.includes(itemPerk("chair"));
  const waifu = owned.includes(itemPerk("waifu"));
  if (chair && !waifu) return "waifu";
  if (waifu && !chair) return "chair";
  return null;
}

/** The step at which a person's errand is finished (they know it, and stop asking how it is going). */
const DONE_STEP: Record<string, number> = { dionysus: 4, utregg: 3, lorimer: 4, henrysuso: 5 };

/** True once this person's errand is finished. */
export function errandDone(perks: string[], npc: string): boolean {
  if (npc === "jerry") return perks.includes(questPerk("utregg", 3));
  // While Phasma's last card is being fetched from the boxa, Dionysus is open again (he lends another horn).
  if (npc === "dionysus" && boxaTrip(perks)) return false;
  const n = DONE_STEP[npc];
  return n !== undefined && errandStep(perks, npc) >= n;
}

/** The furthest step of this person's errand the player has reached (0 = not started). */
export function errandStep(perks: string[], npc: string): number {
  let n = 0;
  for (let i = 1; i <= 12; i++) if (perks.includes(questPerk(npc, i))) n = i;
  return n;
}

/** Phasma's last card is in the boxa: the player must cross the Snake Plain again, so Dionysus lends another horn if it was lost. */
const boxaTrip = (perks: string[]): boolean => {
  let n = 0;
  for (let i = 1; i <= 12; i++) if (perks.includes(questPerk("phasma", i))) n = i;
  return n >= 9 && n < 12;
};

export const ERRANDS: Record<string, Errand> = {
  webtree: {
    start: "start",
    remind: "remind",
    entry: (_owned, step) => (step >= 1 ? "remind" : null),
    nodes: {
      start: {
        say: "Of course, friend. Sit, sit. You look like someone who has lost the thread of the game. What is on your mind?",
        choices: [{ label: "To be honest, I don't actually know what I'm doing here. I was originally trying to hunt down a mad king... but now I'm here...", to: "purpose" }],
      },
      purpose: {
        say: "Ah, purpose! A good game always has a goal, but life does not hand you one. We each have to find our own, and most of us find it by trying the wrong moves first. I have rated hundreds of games, and the best of them let you choose your own goal.",
        choices: [{ label: "There seems to be so much going on, but at the same time nothing is going on.", to: "old" }],
      },
      old: {
        say: "Hm! That feeling is not new. People have felt it for as long as there have been people: so much going on, and yet nothing going on. You are not the first to stand in the middle of the board and feel it. Why not look up what others have said about it?",
        choices: [{ label: "How do I do that?", to: "snassy" }],
      },
      snassy: {
        say: "Find Snassy the Warlock! Go north from the town, and when the road splits, turn right. Tell the gatekeepers that I sent you. And come back and tell me how you rate the journey!",
        step: 1,
        choices: [],
      },
      remind: {
        say: "Snassy the Warlock, remember? North from the town, and turn right where the road splits. Tell the gatekeepers that I sent you. And do tell me how it goes. I rate everything!",
        choices: [],
      },
    },
  },
  dionysus: {
    start: "start",
    remind: "remind",
    entry: (owned, step, bag) => (step >= 4 && !bag.includes("horn") && boxaTrip(owned) ? "spare" : step >= 4 ? "done" : step === 3 ? "freddy" : step >= 2 ? (bag.includes("horn") ? "remind" : "spare") : step === 1 ? "again" : null),
    nodes: {
      start: {
        say: "Do you see these two? This is cowlevel, and this is Spoon. They are just dummies. They are not real.",
        choices: [{ label: "I know.", to: "know" }],
      },
      know: {
        say: "Then you will understand when I tell you that the real cowlevel and the real Spoon are missing. I have not seen them in a while.",
        choices: [{ label: "How long has it been?", to: "long" }],
      },
      long: {
        say: "cowlevel went missing first, about a week ago. Maybe longer. And Spoon went looking for cowlevel when cowlevel had not come back by the next day.",
        choices: [{ label: "Are you worried?", to: "worried" }],
      },
      worried: {
        say: "I was. But you look like an adventuring sort, so I am not worried any more.",
        choices: [{ label: "I never said I would go and find them.", to: "never" }],
      },
      never: {
        say: "Aren't you worried about them?",
        choices: [
          { label: "I guess so.", to: "guess" },
          { label: "Not really.", to: "notreally" },
        ],
      },
      guess: {
        say: "As you should be, because Freddy Longarms is out there, in the woods.",
        choices: [{ label: "Who?", to: "who" }],
      },
      notreally: {
        say: "Well, you should be. Don't you know Freddy Longarms is out there, somewhere?",
        choices: [{ label: "Who?", to: "who" }],
      },
      who: {
        say: "Freddy Longarms. He has long arms of the law. So long and legally binding that he could even capture as large a person as cowlevel.",
        choices: [{ label: "Why would he do that?", to: "why" }],
      },
      why: {
        say: "To catch them and stick them in a boxa.",
        choices: [{ label: "What's a boxa?", to: "boxa" }],
      },
      boxa: {
        say: "No one knows, but it contains Doxa, and it is locked up with lots of loxa. Bet you are really worried now.",
        step: 1,
        choices: [
          { label: "No, that sounds silly.", to: "silly" },
          { label: "That sounds terrible. Where should I go to look for them?", to: "terrible" },
        ],
      },
      silly: {
        say: "Well, if you were worried, I would give you an Orc horn.",
        choices: [{ label: "An Orc horn? For what?", to: "horn_what" }],
      },
      horn_what: {
        say: "To dispel fear. Whenever you or your pieces get scared, just blow the Orc horn. It renews courage.",
        choices: [
          { label: "I don't want an Orc horn, or to go looking for cowlevel, Spoon or Freddy Longarms.", to: "refuse" },
          { label: "Okay. Give me the Orc horn.", to: "take" },
        ],
      },
      refuse: {
        say: "Well, not yet you don't.",
        choices: [],
      },
      again: {
        say: "Back again. Have you changed your mind about the Orc horn? It dispels fear, and I think you will need it.",
        choices: [
          { label: "Okay. Give me the Orc horn.", to: "take" },
          { label: "Not yet.", to: "refuse" },
        ],
      },
      take: {
        say: "Good on you, mate! Go west from here, then take the path to the north, where the snakes can fly.",
        step: 2,
        gives: ["horn"],
        gift: "Dionysus gives you an Orc horn. It is in your bag, and it never runs out.",
        choices: [{ label: "Where the what!?", to: "snakes" }],
      },
      terrible: {
        say: "That's the spirit! Take this Orc horn, it will protect you from fear. And travel west out of town. At the crossroads go north, to where snakes can fly.",
        step: 2,
        gives: ["horn"],
        gift: "Dionysus gives you an Orc horn. It is in your bag, and it never runs out.",
        choices: [{ label: "Snakes can fly?!", to: "snakes" }],
      },
      snakes: {
        say: "Don't be scared. You have an Orc horn, now.",
        choices: [],
      },
      spare: {
        say: "Lost your horn? Here, take another. A mate should never be without one.",
        gives: ["horn"],
        gift: "Dionysus gives you another Orc horn.",
        choices: [],
      },
      remind: {
        say: "Go west from here, and at the crossroads take the path north, to where the snakes can fly. Blow the Orc horn before they get close. Don't be scared.",
        choices: [],
      },
      freddy: {
        say: "Word is Freddy Longarms ran off with his arms between his legs. Good man. Now the box. It has five locks, and each one wants a sensible answer. Think like a careful buyer before they put a single coin in anything. That is the whole trick.",
        choices: [],
      },
      done: {
        say: "cowlevel and Spoon are back beside me, and it is all down to you. I never doubted you for a second. Well. Perhaps for one second. Don't be scared, mate. And don't ever forget what the locks taught you.",
        choices: [],
      },
    },
  },
  henrysuso: {
    start: "start",
    remind: "remind",
    entry: (owned, step, bag) => {
      // On the way to the canyon, and the climbing kit is not all there: Henry has a spare.
      if (step >= 1 && step < 4 && (["rope", "spikes", "hammer", "torch"].some((i) => !bag.includes(i as ItemId) && !(i === "torch" && bag.includes("lantern"))) || spikesLeft(owned) < SPIKES_MAX)) return "kit";
      if (step < 4) return null;
      if (step === 4) return "reunion";
      const prize = henryPrize(owned);
      return prize === "waifu" ? "rematch_waifu" : prize === "chair" ? "rematch_chair" : "thanks";
    },
    nodes: {
      reunion: {
        say: "She is ALIVE! My dear Waifu, you are all right! A little flat, a little damp, but all right! And look at you, rescued by a perfect stranger. I do believe a gentleman may be allowed to weep a little into his beanie. Thank you, friend. Thank you from the bottom of my hat.",
        choices: [
          { label: "She wanted to be saved, you know.", to: "wanted" },
          { label: "She tells me you have a great many of her.", to: "many" },
        ],
      },
      many: {
        say: "Ha! A great many, yes. A gentleman is a collector, and I will not deny it. But only one of them fell down a canyon and waited in the dark for somebody to come. That is not a thing you put on a shelf. Oh dear.",
        choices: [{ label: "She wanted to be saved. She said so herself.", to: "wanted" }],
      },
      wanted: {
        say: "Did she? Then I have been a poor sort of gentleman, and you a better one. Look at her: she will not let go of you at all. I rather think she wants to stay with you.",
        choices: [{ label: "Then she can stay with me?", to: "offer" }],
      },
      offer: {
        say: "I promised you a reward from the workshop, so here is the choice. I built this: a compact folding chair, so you can sit anywhere you please. Fold it, carry it, unfold it, and a gentleman need never stand again. Or take her. She remembers every place you have read about, and she can teleport you to any sign you have already read. But I can give you only one of them today.",
        choices: [
          { label: "I will take the folding chair.", to: "chair" },
          { label: "I will keep the Waifu.", to: "waifu" },
          { label: "Can I have both?", to: "both" },
        ],
      },
      both: {
        say: "Both! Ha! A gentleman likes a greedy friend. Tell you what: choose one now, and if you beat me at Nightmarish chess, the other is yours as well. I shall not go easy on you. Not even a little.",
        choices: [
          { label: "I will take the folding chair.", to: "chair" },
          { label: "I will keep the Waifu.", to: "waifu" },
        ],
      },
      chair: {
        say: "A fine choice. Mind the hinges. And a gentleman's secret, since you are a friend: the chair keeps its own time. While you are sitting on it, the little button at the top of the screen turns the hours of the day, from morning to the dead of night. Standing up, you lose the knack. Only the chair can do it. She will go back on my shelf, a little less crumpled, I hope. But if you would like her as well, beat me at Nightmarish chess and she is yours.",
        step: 5,
        item: "chair",
        takes: ["waifu"],
        gift: "Henry gives you his folding chair, and takes the Waifu back to her shelf. Open your bag and tap Use to sit down anywhere. While you sit, the time-of-day button at the top works.",
        choices: [
          { label: "Let's play now.", to: "@play" },
          { label: "Another time.", to: "bye" },
        ],
      },
      waifu: {
        say: "Splendid. Look after her, and show her the sights. I will carry on with my chair. If you would like it too, beat me at Nightmarish chess and it is yours.",
        step: 5,
        item: "waifu",
        gift: "The Waifu stays in your bag. Open it and tap Use to ask her to teleport you to any sign you have read.",
        choices: [
          { label: "Let's play now.", to: "@play" },
          { label: "Another time.", to: "bye" },
        ],
      },
      bye: {
        say: "As you like. The offer stands, any time you feel brave.",
        choices: [],
      },
      rematch_waifu: {
        say: "Ah, my friend! Is the chair treating you well? Remember, sit on it and the button at the top turns the hours. Nobody else can do that. If you would like her too, you know the price: a game of Nightmarish chess. Shall we?",
        choices: [
          { label: "Let's play.", to: "@play" },
          { label: "Another time.", to: "bye" },
        ],
      },
      rematch_chair: {
        say: "Ah, my friend! Is she showing you the sights? If you would like the chair too, you know the price: a game of Nightmarish chess. Shall we?",
        choices: [
          { label: "Let's play.", to: "@play" },
          { label: "Another time.", to: "bye" },
        ],
      },
      thanks: {
        say: "Ah, my friend. The Waifu is with you, and the chair too. A gentleman could not ask for a better neighbour. And do remember: sit on the chair and the button at the top turns the hours of the day. The ghost town is a little less quiet with you in it.",
        choices: [],
      },
      start: {
        say: "Friend, I have a small problem, and it is rather a deep one. I have lost my Waifu. She fell down a canyon. I would go and fetch her myself, but I am far too busy in the workshop. Could you bring her back? I will give you something I am building, as a reward.",
        choices: [
          { label: "How did she fall?", to: "how" },
          { label: "If she fell down a canyon, is she still alive?", to: "alive" },
          { label: "I will bring her back.", to: "accept" },
        ],
      },
      how: {
        say: "We were out walking by the edge, and I stopped to straighten my hat. When I turned round, she was gone. The wind, I suppose. Or a very unlucky bounce.",
        choices: [
          { label: "Is she still alive?", to: "alive" },
          { label: "I will bring her back.", to: "accept" },
        ],
      },
      alive: {
        say: "She is alright. I know it. But bring back her remains, in case she is not.",
        choices: [
          { label: "How did she fall?", to: "how" },
          { label: "I will bring her back.", to: "accept" },
        ],
      },
      accept: {
        say: "Splendid! A gentleman's thanks to you. You will need a rope, ten anchor spikes, a hammer and a torch. It can get dark down there.",
        choices: [{ label: "Take the rope, spikes, hammer and torch.", to: "gear" }],
      },
      gear: {
        say: "Good, good. Mind the torch: keep it dry, and keep it lit.",
        step: 1,
        gives: ["rope", "spikes", "hammer", "torch"],
        gift: "You take a rope, ten anchor spikes, a hammer and a torch. They are in your bag (open it with the Bag button).",
        choices: [{ label: "Where is the canyon?", to: "where" }],
      },
      where: {
        say: "Travel west, out of town by the lane past the Land Office. At the crossroads, turn left. You cannot miss it. It is rather large.",
        choices: [],
      },
      kit: {
        say: "Back already, and a little the worse for it! Did the canyon take your gear? Never mind. A gentleman keeps a spare kit for exactly such friends. Take what you are missing, and mind the dark this time.",
        kit: true,
        gift: "Henry hands you whatever you were missing from the rope, ten anchor spikes, a hammer and a torch, and tops your spikes up to ten.",
        choices: [{ label: "Thank you, Henry. Where was the canyon again?", to: "where" }],
      },
      remind: {
        say: "Back so soon? West, out of town by the lane past the Land Office, and at the crossroads turn left. Take care in the dark, friend.",
        choices: [{ label: "Where was the canyon again?", to: "where" }],
      },
    },
  },
  lorimer: lorimerErrand(),
  utregg: {
    start: "start",
    remind: "again",
    entry: (_owned, step) => (step >= 3 ? "done" : step >= 1 ? "again" : null),
    nodes: {
      start: {
        say: "Help! Help! Oh, thank goodness, you stopped! Somebody must help! It is Jerry, Jerry Banfield. He went north of the town to fight the bears, all by himself, and he is badly hurt!",
        choices: [
          { label: "Fight the bears? Why?", to: "why" },
          { label: "Sorry, I have no time.", to: "no" },
        ],
      },
      why: {
        say: "He pretends to be bigger than they are! He runs at them with his arms up, shouting. Every time a bear gets close, swipe, he is hurt. Then he hides behind a rock, heals, and goes out again, braver than before. He has an intense energy, but it will not last forever. Will you help him?",
        choices: [
          { label: "Yes, I will help.", to: "agree" },
          { label: "Not now.", to: "no" },
        ],
      },
      agree: {
        say: "Bless you! The road north is open. Bears hate nothing so much as a distraction: conjure a chess piece with one of your Conjuring spells and they will chase it. While they do, lead Jerry home. But he is stubborn. You must make him want to come. And forgive me, I cannot stand still. I do not think one traveller can save him, and the bears will eat you too. I will keep running about and find more help!",
        step: 1,
        choices: [{ label: "What do I tell him?", to: "tell" }],
      },
      tell: {
        say: "Tell him about Lorimer! Lorimer needs somebody to hold off the fudders on the beach every dusk. If you have not yet taken that job from Lorimer, Jerry will not believe you. Go and talk to Lorimer first.",
        choices: [],
      },
      no: {
        say: "Help! Help! Somebody help!",
        choices: [],
      },
      again: {
        say: "Are you still here? Hurry! Take the road north. Conjure a chess piece with a Conjuring spell to draw the bears off, and lead Jerry home. Remember: tell him about Lorimer. I do not think you will manage it, so I am off to find somebody stronger. Help! Help!",
        choices: [{ label: "What should I tell him again?", to: "tell" }],
      },
      done: {
        say: "You brought him home! I can breathe again. Thank you. He is by the forge, and he will help Lorimer on the beach whenever you are busy.",
        choices: [],
      },
    },
  },
  jerry: {
    start: "refuse",
    remind: "go",
    entry: (owned, step) => (owned.includes(questPerk("utregg", 3)) ? "home" : step >= 1 ? "go" : errandStep(owned, "lorimer") >= 1 ? "listen" : "refuse"),
    nodes: {
      refuse: {
        say: "Stay back! I cannot stop now! I must prove my worth to ICP, the best town in the world!",
        choices: [
          { label: "Why must you prove yourself?", to: "why" },
          { label: "Come home with me.", to: "futile" },
        ],
      },
      why: {
        say: "My reputation depends on it! With enough reputation, they will start paying me. Now go, I have bears to scare!",
        choices: [{ label: "Come home with me.", to: "futile" }],
      },
      futile: {
        say: "Home? Never! Not until I have proven myself! No, go away and let me fight!",
        choices: [],
      },
      listen: {
        say: "Ha! Stay behind me, I am fighting bears! ...What? Do I have time to listen? Quickly.",
        choices: [{ label: "Lorimer needs someone to fend off fudders on the beach.", to: "persuade" }],
      },
      persuade: {
        say: "Fudders! Lorimer wants fudders fended off? That is real work for ICP, work with a reputation in it! Better than bears! Yes! Yes, I will come! Lead the way, I will follow you home. Mind the bears!",
        step: 1,
        choices: [],
      },
      go: {
        say: "Lead the way! I am right behind you. Keep the bears busy with your chess pieces.",
        choices: [],
      },
      home: {
        say: "Safe! Hurt, but safe. Lorimer says I can hold the beach against the fudders. When you are busy, I will hold it for you, every dusk, with my arms up. It will all count for Lorimer.",
        choices: [],
      },
    },
  },
};

/** Lorimer's errand: three peaceful dusks for the dual-cycle, then ten more for the grand project. */
function lorimerErrand(): Errand {
  const nodes: Record<string, ErrandNode> = {
    start: {
      say: "Friend, you have a steady hand, and I have a loud problem. Every dusk, boats come to the beach in the east, full of bards. They sing that our town is terrible. They shout it! And every time, I must leave my forge, run out and club them back into their boats. I cannot finish my work.",
      choices: [
        { label: "Why do they sing against the town?", to: "why" },
        { label: "Club them? With what?", to: "club" },
      ],
    },
    why: {
      say: "They are fudders. They love to say bad things about the ICP, and every year they say them louder. Some of what they sing is true, a little. Most of it is much too big.",
      choices: [{ label: "Do you club all of them?", to: "club" }],
    },
    club: {
      say: "No! That is the trick. My fudder club stuns a bard, but only when what he sings is an exaggeration. If his song is true, I must not club him. I hear him out, and he goes home. A true word is a fair word, even when it stings.",
      choices: [
        { label: "What do I get if I help?", to: "deal" },
        { label: "What if I club the truth by mistake?", to: "warn" },
        { label: "How do I tell the truth from an exaggeration?", to: "tell" },
      ],
    },
    tell: {
      say: "Listen to the words. Is the song too big? Watch for 'never', 'every', 'nobody' and 'forever'. And one more thing, from an old smith: honest words wear plain clothes. A liar loves to dress up.",
      choices: [{ label: "What do I get if I help?", to: "deal" }],
    },
    warn: {
      say: "Then more boats come. And if you hit a bard with something heavy, a hammer or a stool, far too many boats come, and the bards walk into the town centre and shout at everybody. Use the club, or something soft, like a pillow. Never anything hard.",
      choices: [{ label: "What do I get if I help?", to: "deal" }],
    },
    deal: {
      say: "Give me three days of peace: three dusks in a row with no fuss in the town. Then I can finish what I have been working on, and I will give it to you.",
      choices: [
        { label: "I will do it.", to: "accept" },
        { label: "Not now.", to: "bye" },
      ],
    },
    accept: {
      say: "Splendid! Here is the fudder club. Hold it in your hand before you go, and do not swing it at the truth. The beach is east, along the cobbles past the bridge. The bards come at dusk, between four and seven in the evening.",
      step: 1,
      gives: ["club"],
      gift: "You take the fudder club. It is in your bag. Open the Bag and tap Hold to take it in your hand.",
      choices: [{ label: "Where is the beach again?", to: "where" }],
    },
    where: {
      say: "East. Cross the bridge, follow the cobbled road to the end of the town, and keep walking. You will hear the lutes. Dusk, remember: four to seven in the evening. If you sit on a chair, you can turn the hours yourself.",
      choices: [],
    },
    bye: {
      say: "As you like. The offer stands. I will be here, with my club, and my headache.",
      choices: [],
    },
    reward: {
      say: "Three peaceful dusks! The forge is quiet, and I have finished it. Here it is: the dual-cycle. You top up one wheel with cycles, and that wheel tops up the other wheel. A canister on two wheels, if you like. Sit on it and you will go twice as fast. But do not ride it too far. It will break. Then you may leave it, or walk it slowly back to me, and I will mend it.",
      step: 2,
      gives: ["bike"],
      gift: "The dual-cycle is in your bag. Open the Bag and tap it to ride; tap it again to get off. Your run of dusks starts again from nothing.",
      choices: [{ label: "Thank you, Lorimer. Is this what you were working on?", to: "bigger" }],
    },
    bigger: {
      say: "This? No, no, no. This is a little thing. What I am really building is worth a hundred of these. If you club the fudders for ten more dusks in a row, I think I will finish it.",
      choices: [
        { label: "I will do ten more.", to: "ten_accept" },
        { label: "Not now.", to: "bye" },
      ],
    },
    ten_accept: {
      say: "Ten peaceful dusks in a row. Then I will show you what I have been building. Go well, friend, and keep your club soft.",
      step: 3,
      choices: [],
    },
    ten_again: {
      say: "Ready for the grand project? Ten peaceful dusks in a row, and it is yours to see.",
      choices: [
        { label: "I will do ten more.", to: "ten_accept" },
        { label: "Not now.", to: "bye" },
      ],
    },
    mend: {
      say: "Ho! She is in pieces. You rode her too far, friend. Give her here. A few taps of the hammer, a drop of oil, and she is as good as new.",
      mend: true,
      gift: "Lorimer mends your dual-cycle. It is ready to ride again.",
      choices: [],
    },
    mend_far: {
      say: "You have broken the dual-cycle? Where did you leave her? Bring her here, even if you must walk her all the way, and I will mend her.",
      choices: [],
    },
    grand: {
      say: "Ten peaceful dusks! You have kept the beach quiet. The grand project is nearly done. Come back after the next update, and I will show you.",
      step: 4,
      choices: [],
    },
    done: {
      say: "Ah, my friend! The forge is quiet, and the bards stay in their boats, thanks to you.",
      choices: [],
    },
  };
  for (let n = 0; n <= 2; n++) {
    nodes[`prog${n}`] = {
      say:
        n === 0
          ? "Back so soon? Three peaceful dusks in a row, remember. Hold the club, club the exaggerations, hear out the truth. Remember: honest words wear plain clothes. The beach is east, at dusk."
          : n === 1
            ? "One peaceful dusk so far. Two more in a row, and no fuss in the town. Do not swing at the truth."
            : "Two peaceful dusks in a row! One more, and my work is done. Keep your club soft.",
      choices: [{ label: "Where is the beach again?", to: "where" }],
    };
  }
  for (let n = 0; n <= 9; n++) {
    nodes[`ten${n}`] = {
      say: `${n} peaceful dusk${n === 1 ? "" : "s"} in a row so far. ${10 - n} more, and I think I will finish the grand project. Keep your club soft.`,
      choices: [{ label: "Where is the beach again?", to: "where" }],
    };
  }
  return {
    start: "start",
    remind: "prog0",
    entry: (owned, step, bag) => {
      const n = streakOf(owned).n;
      if (step >= 4) return "done";
      if (step >= 2 && bikeBroken(owned)) return bag.includes("bike") ? "mend" : "mend_far";
      if (step === 3) return n >= 10 ? "grand" : `ten${n}`;
      if (step === 2) return "ten_again";
      if (step === 1) return n >= 3 ? "reward" : `prog${n}`;
      return null;
    },
    nodes,
  };
}
