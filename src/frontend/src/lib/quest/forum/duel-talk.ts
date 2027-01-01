import { cowDeep } from "./cow-speech";
/**
 * What the eight people say around their games of spell chess: the offer after a right answer, the
 * rematches, how they take a win or a loss, and the small errand and the projects they offer afterwards.
 * The ladder: Easy (two spells), Tricky (four), Challenging (seven), Nightmarish (ten).
 */
export interface DuelTalk {
  /** The offer of the game at each tier: the first game, then the three rematches. */
  offer: [string, string, string, string];
  /** Said on the picture before each game starts. */
  start: [string, string, string, string];
  /** Said when the player wins at each tier (the last one is the person accepting defeat). */
  win: [string, string, string, string];
  lose: string;
  draw: string;
  /** The first offer is turned down. */
  notNow: string;
  /** A rematch is turned down. */
  refuse: string;
  /** The introduction of the small errand. */
  quest: string;
  /** When asked about the errand (its details come in a later update). */
  questMore: string;
  /** Offering to show what they are working on. */
  projects: string;
  showing: string;
  none: string;
}

export const DUEL_TALK: Record<string, DuelTalk> = {
  cow: cowDeep({
    offer: [
      "Moo! You saved us, so I will go easy. Fancy a game of spell chess? Beat me, and I will give you two spells. Then I am going to find a snack.",
      "A fine game! I was thinking about sandwiches the whole time. Another go, at Tricky? Win, and four spells are yours.",
      "Hm, you are better than a barn full of hay. Challenging next, with seven spells for you if you win. Moo.",
      "One last game, Nightmarish. Ten spells if you win. I will not even eat during it. Well. Maybe a little.",
    ],
    start: [
      "Let us play! I will go slowly, mostly because I am chewing.",
      "Now I am awake. A little.",
      "No more daydreaming about lunch. Mind your king!",
      "The big one. Moo!",
    ],
    win: [
      "Two spells for the player! Do you think there is any cake in town?",
      "Four spells! Thank you again, I mean it.",
      "Seven spells. And I hardly looked at the snack bar. Much.",
      "Ten spells! You are the best. Come and eat with us some time.",
    ],
    lose: "Moo! I won! Do you want a biscuit? No, I will eat it myself. Another game?",
    draw: "A draw! Fair. Shall we have a snack and go again?",
    notNow: "Okay! I will be here, thinking about dinner.",
    refuse: "No problem. I will go and find a snack.",
    quest: "Oh, before you go! Spoon and I will have a small favour to ask one day. Not yet. Want to hear?",
    questMore: "We are still working out what to ask. Something about tidying the plaza. Come back after the next update, and Spoon will explain it, politely.",
    projects: "Do you want to see what we have been up to? There is a lot of snacking in it.",
    showing: "Here is what we have been doing. Mostly snacks.",
    none: "Nothing to show yet, I am afraid. We are still recovering.",
  }),
  spoon: {
    offer: [
      "How do you do, kind player? Might I interest you in a game of spell chess? Beat me, and two spells are yours. And perhaps a little Doxa afterwards, at a very fair price. No? Another time, then.",
      "A most elegant game. Another, at Tricky? Four spells if you win. Doxa is still on offer, naturally.",
      "You play beautifully. Challenging, if you would be so kind: seven spells for the winner. And Doxa for everybody, should you ever be tempted.",
      "One last game, Nightmarish, if I may. Ten spells for you, if you win. I will bow very politely either way.",
    ],
    start: [
      "Delighted. I shall play gently.",
      "A little more spirit this time, if you please.",
      "I must warn you, I am quite sharp when I stop being polite.",
      "The final game. Please do not hold back. I certainly will not.",
    ],
    win: [
      "Two spells, with my sincere thanks.",
      "Four spells! You are far too good for me.",
      "Seven spells. I am delighted to have lost to you.",
      "Ten spells. A privilege. Might I offer you a little Doxa, on the house? No? Quite right.",
    ],
    lose: "Oh dear, I seem to have won. How awkward. Shall we go again?",
    draw: "A draw. Perfectly polite. Another game?",
    notNow: "Of course, of course. Whenever you are ready.",
    refuse: "Quite understandable. The offer stands.",
    quest: "Before you go, dear player: cowlevel and I will have a small favour to ask of you one day. Not yet. May I tell you?",
    questMore: "We have not quite decided what to ask. cowlevel thinks it involves a bakery. Do come back after the next update, and I shall explain it properly.",
    projects: "Might I show you what we have been working on? It is not much, but we are proud of it.",
    showing: "Here is what we have been working on. Do take a look.",
    none: "Nothing to show yet, I am afraid. We have only just got out of the box.",
  },
  lorimer: {
    offer: [
      "Now that you have a spell, how about a quick game of spell chess, friend? Beat me, and I will forge you two more.",
      "Ha! Beginner's luck, and well earned. Another round on a hotter fire? Beat me at Tricky and you take four spells home.",
      "Not bad at all! I was only warming my hands. Take me on at Challenging, and seven spells are yours if you win.",
      "By my anvil, you hit hard! One last bout, Nightmarish, and the forge itself is on the line. Ten spells for you if you win.",
    ],
    start: [
      "Let us see what you are made of. I will go easy on you, friend.",
      "Now the hammer comes down a little harder.",
      "No more soft blows. Mind your king!",
      "This is the hottest fire I have. Hold your ground!",
    ],
    win: [
      "Well struck! Two spells for you, fairly won.",
      "A good hit! Four spells for you, and welcome to them.",
      "Seven spells, and every one earned at the anvil.",
      "You beat me at my hottest. Ten spells, and my respect. The forge is yours.",
    ],
    lose: "Not this time, friend. Take a breath, and we will go again.",
    draw: "Neither of us gives way. That calls for another go.",
    notNow: "Another day, then. The fire will keep.",
    refuse: "Fair enough, friend. A man should know when he has had enough chess.",
    quest: "Before you go: I have a small errand that wants a steady pair of hands. Do you want to hear it?",
    questMore: "It is a job for the right sort of traveller, and I am still laying it out. Come back after the next update and I will tell you where to go.",
    projects: "Then perhaps you would like to see what I have been forging, besides swords?",
    showing: "Here is what I am working on. Have a good look.",
    none: "I am still setting out the forge. Nothing to show yet, but soon.",
  },
  dionysus: {
    offer: [
      "Spoon says: you have a spell now. cowlevel says: it will not last. A game of spell chess, then? Win, and I will give you two more.",
      "Spoon is impressed. cowlevel is sulking. Shall we go again? Win at Tricky, and four spells are yours.",
      "Spoon says stop. cowlevel says continue! Take me at Challenging, and seven spells are yours.",
      "Please, one last game. Spoon is begging, cowlevel is laughing. Nightmarish, and ten spells if you win. I shall bow out gracefully if you do.",
    ],
    start: [
      "Spoon will watch the board. cowlevel will watch you.",
      "Spoon is nervous now. cowlevel is sharpening something.",
      "Spoon is hiding. cowlevel says: forward!",
      "Spoon and cowlevel agree, for once: this will be a long night.",
    ],
    win: [
      "Spoon cheers. cowlevel groans. Two spells for you!",
      "Spoon says well played. cowlevel says it was luck. Four spells for you.",
      "Seven spells. Spoon bows. cowlevel throws its hat in the air.",
      "Ten spells! Spoon weeps with joy. cowlevel wishes to speak to you in private.",
    ],
    lose: "Spoon says: do not mind it. cowlevel says: do mind it. Try again.",
    draw: "Spoon is confused. cowlevel is delighted. Again!",
    notNow: "Spoon says another time. cowlevel says never. Both are lying.",
    refuse: "Spoon understands. cowlevel does not. cowlevel never does.",
    quest: "Spoon whispers that there is a small errand, and cowlevel insists you are the one to run it. Will you hear it?",
    questMore: "Spoon is still writing it down, and cowlevel keeps crossing it out. Return after the next update.",
    projects: "Spoon would like to show you what we have been making. cowlevel says it is not ready. Shall we look anyway?",
    showing: "Spoon points. cowlevel looks away. Here is what we are working on.",
    none: "Spoon has nothing to show yet. cowlevel says that is the plan.",
  },
  roboklop: {
    offer: [
      "You hold a spell now. Test it. A game of spell chess: beat me, and I pay out two spells.",
      "Your win is recorded. Rematch, Tricky: win again, and I pay four spells. I am not saying I will lose.",
      "Unexpected. I recalculated. Challenging: beat me, and I pay seven spells. I will not lose twice.",
      "Calculation failed. Request: one final game, Nightmarish. Win, and I pay ten spells and concede.",
    ],
    start: [
      "Game begins. Easy settings. Do not be offended.",
      "Settings raised. Tricky.",
      "Settings raised. Challenging. Pay attention.",
      "All limits removed. Nightmarish. Begin.",
    ],
    win: [
      "Result: you win. Two spells transferred.",
      "Result: you win again. Four spells transferred.",
      "Result: you win. Seven spells transferred. I do not understand it.",
      "Result: you win at maximum settings. Ten spells transferred. I concede.",
    ],
    lose: "Result: you lose. Reset available. Try again.",
    draw: "Result: draw. Unsatisfactory. Replay.",
    notNow: "Noted. The offer stays open.",
    refuse: "Acknowledged. Further games declined by the player.",
    quest: "One more matter. There is a small errand that pays in reputation. Shall I brief you?",
    questMore: "The brief is still being prepared. Return after the next update.",
    projects: "Shall I show you my current projects? Facts only.",
    showing: "My current projects. Read them.",
    none: "Project list empty. For now.",
  },
  henn: {
    offer: [
      "You have a spell now. Would you play a quick game of spell chess with me? If you win, I will give you two more. I doubt you will.",
      "...I did not see that coming. Play me again, at Tricky. Four spells if you win. Though I suspect you will not manage it twice.",
      "Hm. Luck runs out. Try me at Challenging. If you win, seven spells. It will end badly for you.",
      "Please. One more, Nightmarish. If I lose again I will accept it, and give you ten spells. I know how this ends.",
    ],
    start: [
      "Sit down. Watch the pawns. They always go first, and they always fall.",
      "I have been thinking about your moves.",
      "I have studied how you play. Do not expect mercy.",
      "I saw this game coming a long time ago.",
    ],
    win: [
      "...Two spells. Take them before I change my mind.",
      "Four spells. I should not be surprised.",
      "Seven spells. I was wrong about you.",
      "Ten spells. I was wrong. I am glad to be wrong, this once.",
    ],
    lose: "As I thought. Do not take it hard. Most do not last.",
    draw: "A draw. Typical. Nobody wins, nobody learns.",
    notNow: "As I expected. Perhaps later.",
    refuse: "I understand. It is wise to stop while you are ahead.",
    quest: "There is something I have been meaning to ask. A small errand. I would be grateful, though I do not expect much. Will you hear it?",
    questMore: "I am still working it out. Come back after the next update, and I will say more.",
    projects: "I have been working on something quietly. Would you like to see it?",
    showing: "Here is what I have been working on. Do not expect much.",
    none: "Nothing to show yet. I am watching, and I am working.",
  },
  tmin: {
    offer: [
      "Now that you have a spell, how about a quick game of spell chess, friend? The cups can wait. Beat me, and I give you two spells!",
      "You are quick, I will give you that! Same table, higher stakes: Tricky, and four spells if you win.",
      "Nobody beats Tmin twice! Well, nobody did. Challenging: win, and seven spells are yours.",
      "Ah, friend, you wound me. One more game, Nightmarish, and if you win I bow, and you take ten spells. I might even let you see the ball.",
    ],
    start: [
      "Watch my hands. Watch the board. Easy now!",
      "Now I am paying attention.",
      "No more tricks up my sleeve, I promise. Maybe one.",
      "Step right up! Last game, everything on the table!",
    ],
    win: [
      "Well! Two spells for the sharp-eyed.",
      "Four spells! You are costing me my cups.",
      "Seven spells! I need a drink, and a new table.",
      "Ten spells! The best player the table has seen. Ha!",
    ],
    lose: "Not this time, friend. But the ball is never where you think. Go again?",
    draw: "A draw! Even the cups could not break it. Again?",
    notNow: "Another time. The cups will wait.",
    refuse: "Ha, fair enough. A wise player knows when to walk away.",
    quest: "Listen, friend. I have a small job. Easy money, if you are as sharp as you look. Shall I tell you?",
    questMore: "The job is not quite ready, friend. Come back after the next update and I will whisper it.",
    projects: "Would you like to see what I am working on? Between the cups, I do keep busy.",
    showing: "Step right up and take a look at what I have been up to.",
    none: "Nothing to show yet. The cups keep me busy.",
  },
  zackds: {
    offer: [
      "Now that you have a spell, fancy a quick game of spell chess? No rush. Beat me, and I will give you two spells.",
      "Nice one. No hard feelings. Another go, at Tricky? Four spells if you win.",
      "That was well played. How about a harder one? Challenging, and seven spells if you win. Take your time.",
      "Alright, alright, one last game. Nightmarish. Beat me, and I will happily hand over ten spells and call it a day.",
    ],
    start: [
      "Easy does it. Let us enjoy this one.",
      "Alright, a bit more bite this time.",
      "Now we are properly playing.",
      "Last one. Let us make it a good one.",
    ],
    win: [
      "Nicely done. Two spells for you.",
      "Good game. Four spells. They are all yours.",
      "Seven spells. Well played, truly.",
      "Ten spells. Beautiful game. I have nothing left to offer, and I do not mind a bit.",
    ],
    lose: "No worries. Have another go whenever you like.",
    draw: "A draw. That is fine too. Another game?",
    notNow: "No problem. I will be here by the river.",
    refuse: "That is alright. Plenty of time for chess another day.",
    quest: "Hey, before you go: I have a small errand, if you are up for it. No pressure. Want to hear?",
    questMore: "It is not quite ready, to be honest. Come back after the next update and I will tell you.",
    projects: "Want to see what I have been working on? Nothing flashy, but I am proud of it.",
    showing: "Here is what I have been working on. Take a look.",
    none: "Nothing to show yet. The river keeps me busy.",
  },
  jaxopaxo: {
    offer: [
      "Now that you have a spell, how about a quick game of spell chess? I will mind my paint. Beat me, and I will give you two spells.",
      "My, you have a steady hand! Another game, Tricky? Four spells for you if you win.",
      "A beautiful game. Shall we paint a harder one? Challenging: win, and seven spells are yours.",
      "One last game, if you will, Nightmarish. If you win, I will gladly lose, and give you ten spells.",
    ],
    start: [
      "A fresh canvas! Let us begin gently.",
      "A little more colour this time.",
      "Bolder strokes now. Mind the paint!",
      "The last masterpiece. Make it a good one.",
    ],
    win: [
      "A fine first stroke. Two spells for you.",
      "A lovely game. Four spells!",
      "Seven spells, and a painting worthy of the church.",
      "Ten spells! That was art. I will gladly step aside.",
    ],
    lose: "A smudge! Never mind. Let us go again.",
    draw: "A draw. A grey little game. We can do better.",
    notNow: "Another day, then. The paint will not dry before then.",
    refuse: "I understand. Chess is not for everyone. Paint is.",
    quest: "Before you go: I have a small errand for a kind pair of hands. Would you like to hear it?",
    questMore: "The colours are not yet mixed. Come back after the next update.",
    projects: "Would you like to see what I am working on? It is a little unfinished, like the church.",
    showing: "Here is what I am working on. Mind the paint.",
    none: "Nothing to show yet. The rainbow is still wet.",
  },
  webtree: {
    offer: [
      "Now that you have a spell, how about a game of spell chess? I know, it is confusing at first: spells, shields, pieces that change. But after a little while, anyone gets used to it. Win, and I will give you two spells!",
      "Ha, well played! Another game, at Tricky? It gets easier every time you play. Four spells if you win!",
      "You are getting the hang of it! Challenging next. Seven spells if you win, and I will rate it five stars.",
      "One last game, Nightmarish! The hardest game I know. Win, and I give you ten spells.",
    ],
    start: [
      "Good luck! Take your time. Spell chess likes a thinker.",
      "Remember, it gets clearer with every game.",
      "Ooh, here we go. Enjoy it!",
      "The last one. Make it a good one!",
    ],
    win: [
      "Two spells! You are a natural.",
      "Four spells! I give that game five stars.",
      "Seven spells! Splendid. A game for the books.",
      "Ten spells! The finest game I have played this year.",
    ],
    lose: "You lost this one, but that is how everybody learns. Spell chess is confusing at first, remember. Try again!",
    draw: "A draw! I rate that a fine, fair game.",
    notNow: "No problem. The board will wait for you.",
    refuse: "That is all right. The errand will wait for you.",
    quest: "I have a little errand for you, more of a thought than a task. Would you like to hear it?",
    questMore: "It is not ready yet. Come back after the next update.",
    projects: "I have a project, believe it or not: a ranking of every game I have ever played. Would you like to see it?",
    showing: "There it is, my ranking, still in progress. Not finished, but I am proud of it!",
    none: "Nothing to show yet, but I am rating as fast as I can.",
  },
  henrysuso: {
    offer: [
      "Now that you have a spell, how about a quick game of spell chess, friend? Beat me, and I will give you two spells. A gentleman always pays his debts.",
      "Well played! Another, at Tricky? Four spells if you win. Number go up, as the memes say.",
      "A rematch at Challenging? Win, and seven spells are yours. I used to think everything went up forever. Let us see whose luck holds.",
      "Please, one last game, Nightmarish. Win, and ten spells are yours, and I will take off my hat to you. I will not lose gracefully, mind. Well, perhaps I will.",
    ],
    start: [
      "A gentleman's game, then. Hat on.",
      "Same hat, sharper moves.",
      "Now the sawdust flies. Mind your king!",
      "For the town, and for the memes. Begin.",
    ],
    win: [
      "Two spells for you, fairly won. The hat stays on, but my hat is off to you.",
      "Four spells. Gentlemen lose well, and I am a gentleman.",
      "Seven spells, and a lesson in humility. Very well played.",
      "Ten spells, and the whole workshop applauds. You beat me at my best. Perhaps this town has a future after all.",
    ],
    lose: "Not this time, friend. A gentleman does not gloat. Shall we go again?",
    draw: "A draw. Even steven. Let us have another go.",
    notNow: "Another time, then. The workshop is always open.",
    refuse: "As you like. I will be here, sanding something.",
    quest: "Before you go: I have a small errand, if you have a moment. Shall I tell you?",
    questMore: "The plans are still on my bench. Come back after the next update and I will tell you where to go.",
    projects: "Would you like to see what I have been building besides tables? Memes, mostly. And a little hope.",
    showing: "Here is what I am working on. The hat approves.",
    none: "Nothing on the bench to show yet. Soon.",
  },
};

/** What each person is working on: links to projects on the Internet Computer (to be filled in). */
export interface ForumProject {
  title: string;
  url: string;
  blurb?: string;
}
export const PROJECTS: Record<string, ForumProject[]> = {
  cow: [],
  spoon: [],
  lorimer: [],
  dionysus: [],
  roboklop: [],
  henn: [],
  tmin: [],
  zackds: [],
  jaxopaxo: [],
  webtree: [],
  henrysuso: [
    { title: "Waifu.ai", url: "https://codiehub.com/en/workshop/works/fb558518-589b-47f9-af54-7b8ee17c1b66" },
    { title: "Delulu.game", url: "https://delulu.game" },
  ],
};
