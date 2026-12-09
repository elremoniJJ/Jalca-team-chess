/**
 * Remembers that the player has learned how to cast spells, so the question
 * "Do you know how to cast a spell?" is asked only to new players. Stored in
 * localStorage; never throws.
 */
export const LESSON_DONE_KEY = "jalca-quest-lesson-done-v1";

export function readLessonDone(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(LESSON_DONE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeLessonDone(): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LESSON_DONE_KEY, "1");
  } catch {
    // Storage unavailable: the question is simply asked again next time.
  }
}
