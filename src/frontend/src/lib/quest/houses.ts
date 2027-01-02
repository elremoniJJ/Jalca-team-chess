/**
 * The houses of Stage 1 that the player can walk into (level 1: the village, level 2: the forest).
 * The door is a tile of the map; the player goes in by standing on the tile below it and walking up.
 */
export type HouseKind = "teacher" | "leprechaun" | "owner" | "cyclops";

/** How a home is built: plaster and boards, logs, a boat on the water, a cave, marble, or a jail cell. */
export type HouseTheme = "village" | "forest" | "delta" | "cave" | "palace" | "cell";
export const THEME_OF_LEVEL: Record<number, HouseTheme> = { 1: "village", 2: "forest", 3: "delta", 4: "cave", 5: "palace", 6: "cell" };
export const houseTheme = (h: { level: number }): HouseTheme => THEME_OF_LEVEL[h.level] ?? "village";

export interface HouseOwner {
  name: string;
  female: boolean;
  /** Tunic colour and hair colour of the owner's sprite. */
  body: string;
  hair: string;
  /** The cyclops: one big eye, and he does not fall down when beaten: he is impressed. */
  cyclops?: boolean;
}

export interface HouseDef {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** The map tile of the door: the player walks onto it from the tile below, moving up. */
  door: { r: number; c: number };
  kind: HouseKind;
  /** Forest huts are made of logs; village houses of plaster and boards. */
  forest: boolean;
  owner?: HouseOwner;
}

export const HOUSES: HouseDef[] = [
  { id: "v-witch", level: 1, door: { r: 3, c: 3 }, kind: "teacher", forest: false },
  {
    id: "v-bich",
    level: 1,
    door: { r: 3, c: 10 },
    kind: "owner",
    forest: false,
    owner: { name: "Bich", female: true, body: "#a04a6a", hair: "#4a3a2a" },
  },
  {
    id: "v-tuan",
    level: 1,
    door: { r: 7, c: 4 },
    kind: "owner",
    forest: false,
    owner: { name: "Tuan", female: false, body: "#5a8a4a", hair: "#1c1c1c" },
  },
  { id: "v-leprechaun", level: 1, door: { r: 7, c: 10 }, kind: "leprechaun", forest: false },
  { id: "f-leprechaun", level: 2, door: { r: 1, c: 5 }, kind: "leprechaun", forest: true },
  {
    id: "f-huong",
    level: 2,
    door: { r: 3, c: 3 },
    kind: "owner",
    forest: true,
    owner: { name: "Huong", female: true, body: "#4a8a6a", hair: "#2a1a14" },
  },
  {
    id: "f-lam",
    level: 2,
    door: { r: 2, c: 11 },
    kind: "owner",
    forest: true,
    owner: { name: "Lam", female: false, body: "#8a6a3a", hair: "#3a2416" },
  },
  {
    id: "f-thao",
    level: 2,
    door: { r: 6, c: 8 },
    kind: "owner",
    forest: true,
    owner: { name: "Thao", female: true, body: "#6a5a8a", hair: "#6a2a2a" },
  },
  // Level 3: the river delta, boat houses on the water.
  { id: "d-hai", level: 3, door: { r: 2, c: 6 }, kind: "owner", forest: false, owner: { name: "Hai", female: false, body: "#2a7a9a", hair: "#1c1c1c" } },
  { id: "d-mai", level: 3, door: { r: 2, c: 9 }, kind: "owner", forest: false, owner: { name: "Mai", female: true, body: "#c08a4a", hair: "#2a1a14" } },
  { id: "d-leprechaun", level: 3, door: { r: 11, c: 4 }, kind: "leprechaun", forest: false },
  { id: "d-sang", level: 3, door: { r: 11, c: 11 }, kind: "owner", forest: false, owner: { name: "Sang", female: false, body: "#4a8a7a", hair: "#3a2416" } },
  // Level 4: the mountains, cave homes.
  { id: "m-son", level: 4, door: { r: 2, c: 13 }, kind: "owner", forest: false, owner: { name: "Son", female: false, body: "#8a6a4a", hair: "#2a1a14" } },
  { id: "m-lan", level: 4, door: { r: 9, c: 14 }, kind: "owner", forest: false, owner: { name: "Lan", female: true, body: "#6a7a5a", hair: "#4a2a1a" } },
  { id: "m-leprechaun", level: 4, door: { r: 13, c: 10 }, kind: "leprechaun", forest: false },
  { id: "m-cyclops", level: 4, door: { r: 11, c: 5 }, kind: "cyclops", forest: false, owner: { name: "The cyclops", female: false, body: "#7a5a3a", hair: "#2a1a14", cyclops: true } },
  // Level 5: the marble palaces, lush houses.
  { id: "p-linh", level: 5, door: { r: 4, c: 2 }, kind: "owner", forest: false, owner: { name: "Linh", female: true, body: "#7a4a9a", hair: "#2a1a14" } },
  { id: "p-quang", level: 5, door: { r: 4, c: 13 }, kind: "owner", forest: false, owner: { name: "Quang", female: false, body: "#3a5a9a", hair: "#1c1c1c" } },
  { id: "p-leprechaun", level: 5, door: { r: 12, c: 2 }, kind: "leprechaun", forest: false },
  { id: "p-ngoc", level: 5, door: { r: 12, c: 13 }, kind: "owner", forest: false, owner: { name: "Ngoc", female: true, body: "#c0703a", hair: "#5a2a1a" } },
  // Level 6: the dungeons, cells that are still somebody's home.
  { id: "c-binh", level: 6, door: { r: 3, c: 7 }, kind: "owner", forest: false, owner: { name: "Binh", female: false, body: "#6a6a72", hair: "#2a2a2a" } },
  { id: "c-hoa", level: 6, door: { r: 6, c: 5 }, kind: "owner", forest: false, owner: { name: "Hoa", female: true, body: "#7a6a6a", hair: "#3a2a2a" } },
  { id: "c-leprechaun", level: 6, door: { r: 9, c: 3 }, kind: "leprechaun", forest: false },
  { id: "c-khoi", level: 6, door: { r: 12, c: 6 }, kind: "owner", forest: false, owner: { name: "Khoi", female: false, body: "#5a6a7a", hair: "#4a3a2a" } },
];

/** The house whose door is the tile (r, c) of the level's map, if any. */
export function houseAtDoor(level: number, r: number, c: number): HouseDef | undefined {
  return HOUSES.find((h) => h.level === level && h.door.r === r && h.door.c === c);
}

/** Every level of Stage 1 has homes the player can walk into. */
export const hasHouses = (level: number): boolean => level >= 1 && level <= 6;

export const CYCLOPS_ACCUSES = "Who dares walk into my cave? Nobody comes in here!";
export const CYCLOPS_IMPRESSED = "Hah! You fight well. I am impressed. Here, take what I offer.";

export const OWNER_ACCUSES = "What are you doing in my house? Even the guards don't invade our house like this!";

/** What the player can say to an angry owner, what the owner answers, and whether the answer means a fight at once. */
export const BREAK_IN_REPLIES: { say: string; answer: string; fightNow: boolean }[] = [
  { say: "I've come to rob you.", answer: "No you won't! Time to fight!", fightNow: true },
  { say: "I'm just looking around.", answer: "Get out before I fight you!", fightNow: false },
  { say: "So sorry, I'll leave.", answer: "Good. Straight out, before you make me angry!", fightNow: false },
];
