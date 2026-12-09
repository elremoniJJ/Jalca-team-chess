/**
 * The chefs: on levels with killers, a hurt player can find a chef who
 * offers two dishes. Both dishes are good, except on level 6, where one of
 * them is a trap.
 */
import type { LevelId } from "./level-data";

export interface Dish {
  /** The Vietnamese name. */
  name: string;
  /** A short English note, so every player knows what the dish is. */
  note: string;
  /** False for the dish that makes the player ill. */
  good: boolean;
}

export interface ChefInfo {
  name: string;
  dishes: [Dish, Dish];
}

export const CHEFS: Partial<Record<LevelId, ChefInfo>> = {
  2: {
    name: "Chef Lan",
    dishes: [
      { name: "Bánh mì", note: "a crispy bread roll with meat and fresh vegetables", good: true },
      { name: "Phở gà", note: "a warm chicken noodle soup", good: true },
    ],
  },
  3: {
    name: "Chef Minh",
    dishes: [
      { name: "Bún bò Huế", note: "a spicy beef noodle soup from the city of Huế", good: true },
      { name: "Bún chả", note: "grilled pork with rice noodles and herbs", good: true },
    ],
  },
  4: {
    name: "Chef Mai",
    dishes: [
      { name: "Nem nướng", note: "grilled pork sausage with fresh rice paper rolls", good: true },
      { name: "Phở bò đặc biệt", note: "the special beef noodle soup with extra meat", good: true },
    ],
  },
  5: {
    name: "Chef Hùng",
    dishes: [
      { name: "Cơm tấm", note: "broken rice with grilled pork and a fried egg", good: true },
      { name: "Gỏi cuốn", note: "fresh spring rolls with shrimp and herbs", good: true },
    ],
  },
  6: {
    name: "Chef Tâm",
    dishes: [
      { name: "Thịt chuột đồng", note: "roasted field rat", good: false },
      { name: "Bún ốc", note: "a sour noodle soup with river snails", good: true },
    ],
  },
};

/** The chef of a level, or null on level 1 (it has no killers). */
export function chefFor(level: LevelId): ChefInfo | null {
  return CHEFS[level] ?? null;
}
