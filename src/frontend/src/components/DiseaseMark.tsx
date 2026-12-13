/**
 * What a diseased piece looks like, in the battle arena and in Quest chess:
 * a green glow and ring around the square, a green wash over the piece (it
 * stays dark or light, so its side is still clear), thick stink lines, green
 * drops falling off it, a ring that bursts out when the disease lands, and a
 * solid green tile under the Be Hoaitoo carrier. Styles: `.sq-disease-*` in
 * index.css.
 */
export function DiseaseMark({ spreads }: { spreads: boolean }) {
  return (
    <>
      {spreads && (
        <span
          className="sq-disease-tile pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
      )}
      <span className="sq-disease-ring pointer-events-none absolute inset-0 z-20" aria-hidden="true" />
      <span className="sq-disease-wash pointer-events-none absolute inset-0 z-20" aria-hidden="true" />
      <span className="sq-disease-burst pointer-events-none absolute inset-0 z-30" aria-hidden="true" />
      <svg
        className="sq-disease-stink pointer-events-none absolute inset-0 z-30 h-full w-full"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <path className="sq-stink-a" d="M28 92 q-9 -10 0 -20 q9 -10 0 -20 q-9 -10 0 -20" />
        <path className="sq-stink-b" d="M50 94 q9 -10 0 -20 q-9 -10 0 -20 q9 -10 0 -20" />
        <path className="sq-stink-c" d="M72 92 q-9 -10 0 -20 q9 -10 0 -20 q-9 -10 0 -20" />
        <circle className="sq-drop sq-drop-a" cx="34" cy="62" r="6" />
        <circle className="sq-drop sq-drop-b" cx="60" cy="58" r="5" />
        <circle className="sq-drop sq-drop-c" cx="76" cy="64" r="6" />
      </svg>
    </>
  );
}
