/** ZackDS's hook quest: the perks and the words. */
// (Not "fz-": that prefix marks a lost spell.)
export const ZACK_ON = "fe-zack-on";
export const ZACK_DONE = "fe-zack-done";
/** The player has beaten the crocodile again, for the ride (the ride itself comes later). */
export const CROC_REMATCH = "fe-zack-rematch";
export const zackOn = (o: string[]) => o.includes(ZACK_ON) || o.includes("fz-on");
export const zackDone = (o: string[]) => o.includes(ZACK_DONE) || o.includes("fz-done");
export const crocRematch = (o: string[]) => o.includes(CROC_REMATCH) || o.includes("fz-rematch");

export const ZACK_TEXT = {
  swim: "Tell me... can you swim?",
  swimYes: "I can swim",
  swimNo: "No, I can't",
  waiting: "Any luck with the hook? It is down there somewhere.",
  never: "Ah. Never mind, then. Come back and tell me if you ever learn.",
  ask: "Good. Something took my hook down in the river, and the string snapped. I cannot swim, you see. Would you fetch it for me?",
  again: "Back already? No hook? That is alright. Catch your breath, and go again when you are ready.",
  after: "I have my hook back, and I owe it all to you. Old Snappy gave it up, and I still do not quite believe it. Come and fish with me any time.",
  surfaced: "Oh, my hook. You found it.",
  challenge: "...A great green shape rises behind you. \"Spell chess,\" it rumbles. \"You and the fisherman, against me. Play, or I eat you both.\"",
  yes: "I'll get it",
  no: "Not now",
};

export const CROC_TEXT = {
  meet: "The great crocodile watches you with one yellow eye. \"You played well,\" it rumbles. \"For a pair of snacks.\"",
  rematch: "\"If you can beat me again, on your own this time, I will carry you on my back, up the river or down it.\"",
  won: "The crocodile bows its huge head. \"Hm. Again, you beat me. Remember: I owe you a ride.\" (The ride itself arrives in a later patch.)",
  lost: "The crocodile snorts. \"Not yet, little swimmer. Come back when you have learned more spells.\"",
};
