/**
 * The notes on the signs of the ghost town. The town is set in 1726 as a stand-in for 2026,
 * so every note is dated December 1726 and speaks in old-world words (ledger, rail, bucket),
 * but the figures are the real ones of December 2026.
 */
export interface Reading {
  title: string;
  /** The note, one paragraph per entry. */
  text: string[];
}

export const READINGS: Record<string, Reading> = {
  "phasma-door": {
    title: "The door",
    text: ["There is a frustrated moaning from inside, and a voice: \"Where are my cards!!\""],
  },
  watertower: {
    title: "The Water Tower: keeper's tally",
    text: [
      "December 1726. The tank leaks and the paint is long gone, yet the pump still works.",
      "In its best week, the Chainspect Almanac counted about 5,260 buckets drawn every second, more than at any other well the Almanac keeps track of. In single busy moments it counted over 25,000.",
      "Not every counter agrees: the town hall's own counter showed about 795 a second on 23 November.",
    ],
  },
  station: {
    title: "The Station: Station Master's board",
    text: [
      "December 1726. Since the first train ran on 10 May 1721, this line has carried over 300 billion passengers (the Chainspect Almanac said 305 billion in the autumn).",
      "A \"passenger\" here is one call at a house along the line. That is why this line's total is larger than most.",
    ],
  },
  timetable: {
    title: "The Station: the timetable",
    text: [
      "December 1726. Last month the line ran 10,886,400,000 passengers, the busiest month in its history (Chainspect Almanac).",
      "That is about 363 million passengers every day, or about 4,200 every second.",
    ],
  },
  landoffice: {
    title: "The Land Office: the ledger",
    text: [
      "December 1726. The clerk wrote 1,182,692 houses into the book on 11 December. A month earlier a second clerk counted 1,279,458.",
      "The two clerks count in different ways, but they agree on this: well over a million houses stand in the book, in a town of a few thousand callers a day.",
    ],
  },
  tavern: {
    title: "The Saloon: tally board by the door",
    text: [
      "December 1726. The Llama Ledger chalks up the callers at the door each day. On 11 December: 4,334. On other days: 3,791, then 2,937, then 2,618.",
      "On an ordinary day, about three thousand callers. The ledger counts addresses, not people, so one person may be counted more than once.",
    ],
  },
  mine: {
    title: "The Gold Mine: notice at the mine mouth",
    text: [
      "December 1726. On the day the mine opened, 10 May 1721, one share reached about $700 (CoinGecko lists $700.65).",
      "On 11 December 1726 one share fetched $1.54: about 99.7% less than at the peak.",
    ],
  },
  bank: {
    title: "The Bank: notice on the door",
    text: [
      "December 1726. The Llama Ledger counted $5.55 million locked in the town's lending houses and exchanges on 11 December. Another $3.53 million of stable coin lies in the town.",
      "In August 1724 the vault held $123 million.",
    ],
  },
  mansion: {
    title: "The Mansion: founding book at the gatepost",
    text: [
      "May 1721, the founding. The great house (the DFINITY Foundation) held 23.86% of all the land. The team that built the town held 18%. Its advisors and other third parties held 2.40%.",
      "Together: about 44%. The early seed donors held another 24.72%, and early contributors 9.50%.",
    ],
  },
  census: {
    title: "The Census House: the register",
    text: [
      "December 1726. Names entered in the register (Internet Identity anchors): 3,389,430 on the ICP Explorer. A December report counted more than 3.38 million.",
      "One person may enter more than one name, so these are names, not always people.",
    ],
  },
  factory: {
    title: "The Factory: notice at the gate",
    text: [
      "December 1726. The Electric Capital counting-house lists 187 full-time developers at work in this town (quoted by the Motley Fool, 2026).",
      "Another count, the Token Terminal's thirty-day average of active developers, is about 127. Counting methods differ.",
    ],
  },
  boundary: {
    title: "The Boundary Stone",
    text: [
      "December 1726. The town has 41 public neighbourhoods (mainnet subnets), counted on 16 December.",
      "Nearly a hundred private estates (cloud engines) are rented out besides. They are not among the 41.",
    ],
  },
  clock: {
    title: "The Town Clock: plaque on the tower",
    text: [
      "December 1726. The great clock ticks about 93.6 times every second, one tick for each block, counted across the whole town (dashboard, 23 November).",
      "Other counters show other numbers at other hours. The hands stand at five minutes to midnight.",
    ],
  },
  church: {
    title: "The Church: cornerstone",
    text: [
      "Consecrated on the 10th of May, 1721. The Genesis bell was rung for the first time that day, and the doors were opened to the whole town.",
      "A gilded rainbow over the door was begun in the year 1726. It is not finished yet.",
    ],
  },
  crossroads: {
    title: "The Crossroads: signpost",
    text: [
      "Four boards are nailed to the post, and each one points a different way.",
      "EAST: The ghost town. Keep to the road.",
      "NORTH: A grey plain. The sky is full of wings. Bring courage.",
      "SOUTH: The edge of the great canyon. Bring a rope.",
      "WEST: A fallen tree. This is not a road any more.",
      "Below the boards, someone has scratched: \"Read me once, and the Waifu will remember this place.\"",
    ],
  },
  registry: {
    title: "The Workshop: Landowners' Register",
    text: [
      "December 1726. Chalked on the board outside Henry_Suso's workshop: the plots of a standard street, and who holds them.",
      "A standard street has 13 plots. Every plot has a different owner: 13 plots, 13 owners, and no owner holds more than one plot (7.7% of the street each).",
      "The street rule: when owners who act together hold a third of the plots or more, they can stall the street council and the street is no longer safe. Below a third, the honest owners carry on.",
      "The fewest owners who can reach that third together is the street's Nakamoto count. The more widely the land is shared out, the higher the count.",
    ],
  },
};
