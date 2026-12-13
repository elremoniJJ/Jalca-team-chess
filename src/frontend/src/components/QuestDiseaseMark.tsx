export { DiseaseMark as QuestDiseaseMark } from "./DiseaseMark";

/** A small peaked cap for the traffic-officer pawns of Stage 2. */
export function OfficerCap() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <path d="M32 30 Q50 6 68 30 Z" fill="#1d4ed8" stroke="#0b1b4d" strokeWidth="3" />
      <path d="M26 31 H74" stroke="#0b1b4d" strokeWidth="5" strokeLinecap="round" />
      <circle cx="50" cy="22" r="3.5" fill="#facc15" />
    </svg>
  );
}
