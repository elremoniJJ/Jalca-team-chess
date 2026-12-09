/**
 * Quest mode level data: the six 16x16 maps and the level facts.
 * Tile characters: . ground, p path, T tree, D dense tree, M mountain,
 * ~ water, = bridge, H building, F wall, f flowers, S stones, G boss gate,
 * C cave, ^ chasm, c column, W fountain, # maze wall, 1-6 sprites, @ entrance.
 */
export type LevelId = 1 | 2 | 3 | 4 | 5 | 6;

export interface QuestSprite {
  name: string;
  profession: string;
  intro: string;
}

export interface LevelInfo {
  id: LevelId;
  /** Short area name shown in titles, for example "Village". */
  area: string;
  name: string;
  boss: string;
  bot: string;
  focus: string;
  cefr: string;
  sprites: QuestSprite[];
}

export const MAPS: Record<LevelId, string[]> = {
  "1": [
    "MMMMMMMMMMMMMMMM",
    "MMM.T..pp.....MM",
    "MM.HH.fpp.HH..TM",
    "M..HH..pp1.HH.2M",
    "M.pppppppppppp.M",
    "M.p.T..pp..f.p.M",
    "M.p.HH.pp.HH.p3M",
    "M.p.HH.pp.HH.p.M",
    "M.p....pp....p.M",
    "@.pppppppppppp.G",
    "M.p.T.fpp.4..p.M",
    "M.p.......T..p5M",
    "M..T..f...pp...M",
    "MM~~~~~~=~~~~~MM",
    "M.fT.f.6..f.T.fM",
    "MMMMMMMMMMMMMMMM"
  ],
  "2": [
    "DDDDDDDDDDDDDDDD",
    "DDD..T..pp...DDD",
    "DD...f.pp..T..DD",
    "D..T..pp..1...2D",
    "D.f..pp.MM....TD",
    "D...pp..MM.T...D",
    "DT.pp...T...f.3D",
    "D.pp..T...~~...D",
    "D.p..4....~~.T.D",
    "D..p.f....~~..TD",
    "@...pp....SS...G",
    "D.f..p..T.~~5T.D",
    "D..p......~~..TD",
    "DD.p..6...~~..DD",
    "DDD.p.f...~~..DD",
    "DDDDDDDDDDDDDDDD"
  ],
  "3": [
    "~~~~~~~~~~~~~~~~",
    "~1...~~~~~~...2~",
    "~....~~~~~~....~",
    "~....======....~",
    "~....======....~",
    "~~==~~~~~~~~==~~",
    "~~==~~~~~~~~==~~",
    "~....~..4.~....~",
    "@....=....=....G",
    "~....=..3.=....~",
    "~~==~~....~~==~~",
    "~~==~~~==~~~==~~",
    "~....~....~....~",
    "~....~....~....~",
    "~5...~....~...6~",
    "~~~~~~~~~~~~~~~~"
  ],
  "4": [
    "MMMMMMMMMMMMMMMM",
    "MMM^^MMMMMMp..MM",
    "MM^^^MM...pp1CMM",
    "MMM^^M....p.M..M",
    "MM^^M..p...MM.2C",
    "M^^^M.pp...^^..M",
    "MM^M..p....^^.3C",
    "MMM..pp..4.==..M",
    "MM...p.....^^..M",
    "M....pp....^^5CM",
    "M.pppp..M..^^..M",
    "M.p..M.....^^..M",
    "@.pp...........G",
    "M..pp.....C6...M",
    "MMM...MMM...MMMM",
    "MMMMMMMMMMMMMMMM"
  ],
  "5": [
    "FFFFFFFFFFFFFFFF",
    "F..f...pp...f..F",
    "F.HHH.cppc.HHH.F",
    "F.HHH..pp..HHH.F",
    "F.HHH.cppc.HHH.F",
    "F.f1.f.pp.f.2f.F",
    "F..c.c.pp.c.c..F",
    "FppppppWpppppppF",
    "@ppppppppppppppG",
    "F..c3c.pp.c4c..F",
    "F.HHH.cppc.HHH.F",
    "F.HHH..pp..HHH.F",
    "F.HHH.cppc.HHH.F",
    "F..5.f.pp.f.6..F",
    "F..f....p...f..F",
    "FFFFFFFFFFFFFFFF"
  ],
  "6": [
    "################",
    "@.........2...##",
    "#.....1.......##",
    "###..#######..##",
    "#.......3.....##",
    "#.............##",
    "#..######..#####",
    "#..............G",
    "#...5..........#",
    "######..####..##",
    "#.............##",
    "#....4........##",
    "###..#####..####",
    "#......6......##",
    "#.............##",
    "################"
  ]
};

export const LEVELS: Record<LevelId, LevelInfo> = {
  "1": {
    "id": 1,
    "name": "Level 1",
    "boss": "Peon Jalca",
    "bot": "bot-peon",
    "area": "Village",
    "focus": "Quantifiers and indirect questions",
    "cefr": "A2",
    "sprites": [
      {
        "name": "Mai",
        "profession": "Baker",
        "intro": "Good morning! I'm Mai, the baker of this neighborhood. My shop used to smell of fresh bread all day."
      },
      {
        "name": "Binh",
        "profession": "Barber",
        "intro": "Hello there! I'm Binh, the barber on the corner. I used to hear every story in town."
      },
      {
        "name": "Grandma Lan",
        "profession": "Tea seller",
        "intro": "Welcome, dear. I'm Grandma Lan, and I sell tea by the old well."
      },
      {
        "name": "Duc",
        "profession": "Postman",
        "intro": "Hey! I'm Duc, the postman. I know every house in this neighborhood."
      },
      {
        "name": "Hanh",
        "profession": "Teacher",
        "intro": "Hello! I'm Hanh, the teacher at the little school. My students are too afraid to come now."
      },
      {
        "name": "Khoa",
        "profession": "Bicycle repairman",
        "intro": "Hi! I'm Khoa, the bicycle repairman. Nothing is broken that I can't fix, except this mess."
      }
    ]
  },
  "2": {
    "id": 2,
    "name": "Level 2",
    "boss": "Sir Jalca",
    "bot": "bot-sir",
    "area": "Forest",
    "focus": "Feelings and opinions",
    "cefr": "A2-B1",
    "sprites": [
      {
        "name": "Tuan",
        "profession": "Woodcutter",
        "intro": "Greetings, traveler. I'm Tuan, the woodcutter. These trees were once my friends."
      },
      {
        "name": "Thao",
        "profession": "Herbalist",
        "intro": "Hello. I'm Thao, the herbalist. I used to collect herbs here without a worry."
      },
      {
        "name": "Nam",
        "profession": "Beekeeper",
        "intro": "Shh, gently! I'm Nam, the beekeeper. The horse frightens my bees."
      },
      {
        "name": "Quynh",
        "profession": "Mushroom picker",
        "intro": "Oh, hello! I'm Quynh, the mushroom picker. I'm afraid to walk the paths now."
      },
      {
        "name": "Hieu",
        "profession": "Park ranger",
        "intro": "Halt, friend! I'm Hieu, the park ranger. I protect these trails, or I did."
      },
      {
        "name": "Yen",
        "profession": "Storyteller",
        "intro": "Come closer. I'm Yen, the storyteller. Nobody comes to hear my tales now."
      }
    ]
  },
  "3": {
    "id": 3,
    "name": "Level 3",
    "boss": "Saint Jalca",
    "bot": "bot-saint",
    "area": "River delta",
    "focus": "Synonyms and antonyms",
    "cefr": "B1",
    "sprites": [
      {
        "name": "Long",
        "profession": "Ferryman",
        "intro": "Ahoy! I'm Long, the ferryman. My boat has carried everyone across this delta."
      },
      {
        "name": "Ngoc",
        "profession": "Fruit seller",
        "intro": "Hello! I'm Ngoc. I sell fruit from my boat at the floating market."
      },
      {
        "name": "Sang",
        "profession": "Bridge builder",
        "intro": "Good day. I'm Sang, the bridge builder. I made these bridges with my own hands."
      },
      {
        "name": "Phuong",
        "profession": "Fisherwoman",
        "intro": "Hello, friend! I'm Phuong, the fisherwoman. I cast my net at dawn."
      },
      {
        "name": "Thinh",
        "profession": "Boat repairer",
        "intro": "Hey there. I'm Thinh, the boat repairer. Every boat in the delta passes through my yard."
      },
      {
        "name": "Trinh",
        "profession": "Rice farmer",
        "intro": "Welcome. I'm Trinh, the rice farmer. My fields flood with worry now."
      }
    ]
  },
  "4": {
    "id": 4,
    "name": "Level 4",
    "boss": "Juggernaut Jalca",
    "bot": "bot-juggernaut",
    "area": "Mountains",
    "focus": "Colloquialisms and slang",
    "cefr": "B1-B2",
    "sprites": [
      {
        "name": "Dung",
        "profession": "Miner",
        "intro": "Hey there! I'm Dung, the miner. I know every tunnel in this mountain."
      },
      {
        "name": "Van",
        "profession": "Cave guide",
        "intro": "Hello! I'm Van, the cave guide. These caves used to feel enormous."
      },
      {
        "name": "Bao",
        "profession": "Stonemason",
        "intro": "Good day. I'm Bao, the stonemason. I carve the stones that hold this mountain together."
      },
      {
        "name": "Chi",
        "profession": "Lantern maker",
        "intro": "Hello! I'm Chi, the lantern maker. My lights keep the caves bright."
      },
      {
        "name": "Hung",
        "profession": "Goat herder",
        "intro": "Hey, friend! I'm Hung, the goat herder. My goats have no room left to graze."
      },
      {
        "name": "Tu",
        "profession": "Blacksmith",
        "intro": "Greetings! I'm Tu, the blacksmith. My forge has gone quiet."
      }
    ]
  },
  "5": {
    "id": 5,
    "name": "Level 5",
    "boss": "Lady Jalca",
    "bot": "bot-lady",
    "area": "Marble palace",
    "focus": "Society and environment terminology",
    "cefr": "B2",
    "sprites": [
      {
        "name": "Diep",
        "profession": "Palace gardener",
        "intro": "Good day. I'm Diep, the palace gardener. My roses used to bloom for everyone."
      },
      {
        "name": "Quang",
        "profession": "Marble sculptor",
        "intro": "Welcome. I'm Quang, the marble sculptor. Every statue here was shaped by my hands."
      },
      {
        "name": "Anh",
        "profession": "Court musician",
        "intro": "Hello. I'm Anh, the court musician. There is little music left in this palace."
      },
      {
        "name": "Phat",
        "profession": "Archivist",
        "intro": "Shh. I'm Phat, the archivist. I keep the records of this palace's history."
      },
      {
        "name": "Kim",
        "profession": "Royal tailor",
        "intro": "Hello, dear. I'm Kim, the royal tailor. I have dressed everyone in this palace."
      },
      {
        "name": "Son",
        "profession": "Palace chef",
        "intro": "Welcome! I'm Son, the palace chef. My kitchen was once full of laughter."
      }
    ]
  },
  "6": {
    "id": 6,
    "name": "Level 6",
    "boss": "Jalca Unchained",
    "bot": "bot-unchained",
    "area": "Dungeon",
    "focus": "General knowledge",
    "cefr": "B2",
    "sprites": [
      {
        "name": "Vu",
        "profession": "Former jailer",
        "intro": "Quiet, now. I'm Vu, the former jailer. I used to keep order in this dungeon."
      },
      {
        "name": "Hang",
        "profession": "Healer",
        "intro": "Hello, traveler. I'm Hang, the healer. I look after the sick in the dark."
      },
      {
        "name": "Tri",
        "profession": "Cartographer",
        "intro": "Welcome. I'm Tri, the cartographer. I map every twist of this dungeon, though it keeps changing."
      },
      {
        "name": "Nhung",
        "profession": "Scholar",
        "intro": "Good day. I'm Nhung, a scholar trapped down here with too many books."
      },
      {
        "name": "Loc",
        "profession": "Locksmith",
        "intro": "Psst! I'm Loc, the locksmith. Every lock here opens for me, except one."
      },
      {
        "name": "Bich",
        "profession": "Candlemaker",
        "intro": "Hello, friend. I'm Bich, the candlemaker. My candles are the only light we have."
      }
    ]
  }
};
