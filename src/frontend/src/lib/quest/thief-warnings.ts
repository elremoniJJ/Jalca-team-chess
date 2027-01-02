/**
 * What a villager adds when handing over a spell: a quick warning about whoever on this level can rob the player
 * of it. Levels with only killers (level 6) have none. "Coffin-skate" is on purpose: it is what cowlevel says for
 * "confiscate".
 */
import type { LevelId } from "./level-data";

const WARN: Record<string, string[]> = {
  soldier: [
    "And watch out that the soldier doesn't coffin-skate the spell.",
    "And keep away from the soldiers. They love to search people.",
    "And mind the soldiers who walk around: they will take that spell off you.",
    "And do not let a soldier catch you with it. They search everyone.",
    "And beware the soldiers. Spells go missing when they are close.",
    "And if you see a soldier, walk the other way. That spell is yours.",
  ],
  monkey: [
    "And don't let the monkey steal it from you.",
    "And watch the monkey. He has quick hands and no manners.",
    "And keep an eye out for that monkey. He steals spells.",
    "And if the monkey comes near, run. He loves shiny scrolls.",
    "And do not trust the monkey. He will take it and laugh.",
    "And don't let that thieving monkey get close to you.",
  ],
  pirate: [
    "And watch out for those spell-stealing pirates!",
    "And keep away from the pirates. They will take it for their treasure chest.",
    "And beware the pirates. A spell is treasure to them.",
    "And if a pirate finds you, say goodbye to that spell.",
    "And do not let the pirates get near. They take spells, not just gold.",
    "And mind the pirates. They are sneaky, and they are everywhere.",
  ],
  falcon: [
    "And watch the sky. The falcon snatches spells from the air.",
    "And beware the falcon. It swoops down and takes what shines.",
    "And don't let the falcon steal it from you.",
  ],
  goat: [
    "And that mountain goat is a thief, believe it or not. Keep away from it.",
    "And do not let the goat get close. It eats scrolls, or takes them.",
    "And watch out for the goat. It looks calm, and it steals.",
  ],
  guard: [
    "And watch out that the guard doesn't coffin-skate the spell.",
    "And beware Lady Jalca's guards. They take spells from travellers.",
    "And keep away from the guards. They search everyone.",
    "And if a guard comes near, step away fast. They will take it.",
    "And don't let a guard catch you holding it.",
    "And mind the guards. They coffin-skate anything magic.",
  ],
};

/** The thieves of each level, in the order the villagers take turns to warn about them. */
const THIEVES: Record<LevelId, string[]> = { 1: ["soldier"], 2: ["monkey"], 3: ["pirate"], 4: ["falcon", "goat"], 5: ["guard"], 6: [] };

/** The warning villager number `sprite` (1 to 6) gives on level `level`, or "" when nobody there steals. */
export function thiefWarning(level: LevelId, sprite: number): string {
  const list = THIEVES[level];
  if (!list.length) return "";
  const who = list[(sprite - 1) % list.length];
  const lines = WARN[who];
  return lines[Math.floor((sprite - 1) / list.length) % lines.length];
}
