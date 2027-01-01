/** Jobs the party's followers do for the player, as switches the screens read (set from the player's saved choices). */
let stool = false;
export const setPartyStool = (on: boolean) => {
  stool = on;
};
/** Henry_Suso is in the party, so everyone has a stool to sit on. */
export const partyStool = () => stool;
