/** ZackDS's hook quest: the perks and the words. */
export const ZACK_ON = "fz-on";
export const ZACK_DONE = "fz-done";
/** The player has beaten the crocodile again, for the ride (the ride itself comes later). */
export const CROC_REMATCH = "fz-rematch";
export const zackOn = (o: string[]) => o.includes(ZACK_ON);
export const zackDone = (o: string[]) => o.includes(ZACK_DONE);
export const crocRematch = (o: string[]) => o.includes(CROC_REMATCH);

export const ZACK_TEXT = {
  ask:
    "Say... could I ask you a favour? I was fishing right here, and something big took my hook. I pulled too hard, the string snapped, and now it is lying somewhere on the bottom of the river. I would go myself, but I cannot swim. Could you fetch it for me?",
  how:
    "Take a deep breath and go down. You can hold it about forty seconds, so do not spend more than twenty-five finding it, or you will not have the time to come back up. Straight down is fifteen seconds. It is murky, but the river is clear enough to see the stones.",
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
