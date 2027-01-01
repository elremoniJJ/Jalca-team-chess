/**
 * Pixel sprites for players and the Jalca bots. Each sprite is a grid of
 * characters (one per pixel, "." is empty) plus a palette. The white inner
 * outline and dark outer outline are computed when drawing, so every sprite
 * stays visible on any theme.
 */

export interface SpriteDef {
  name: string;
  pal: Record<string, string>;
  rows: string[];
}

export const SPRITE_COLS = 16;
export const SPRITE_W = 22;
export const SPRITE_H = 29;
export const SPRITE_PAD_X = 3;

export const DEFAULT_SPRITE = "horse";

export const ZODIAC_ORDER = [
  "rat",
  "ox",
  "tiger",
  "rabbit",
  "dragon",
  "snake",
  "horse",
  "goat",
  "monkey",
  "rooster",
  "dog",
  "pig",
];

const BOT_BODY = [
  "...mmmmmm...",
  "..mmmmmmmm..",
  "..mggmmggm..",
  "..mmmmmmmm..",
  "..mmkkkkmm..",
  "...mmmmmm...",
  "..mmmmmmmm..",
  ".mmddddddmm.",
  ".mmddggddmm.",
  ".mmddddddmm.",
  "..mmmmmmmm..",
  "..mm....mm..",
  ".mmm....mmm.",
];

const BOT_PAL = {
  m: "#a3adb8",
  d: "#5f6a76",
  g: "#3ddcd0",
  k: "#222222",
  c: "#e3b341",
  y: "#fff1a8",
  s: "#c3ccd6",
  p: "#d0382e",
  h: "#ffe066",
  r: "#d0382e",
};

const bot = (name: string, hat: string[], pal: Record<string, string> = {}): SpriteDef => ({
  name,
  pal: { ...BOT_PAL, ...pal },
  rows: [...hat, ...BOT_BODY],
});

export const SPRITES: Record<string, SpriteDef> = {
  rat: { name: "Rat", pal: { a: "#9a9aa6", b: "#f2a3b6", k: "#222222" }, rows: ["............", ".aaa....aaa.", ".abaa..aaba.", ".aaaaaaaaaa.", "..aaaaaaaa..", "..akaaaaka..", "...aaaaaa...", "...aabbaa...", "...aaaaaa...", "..aaaaaaaa..", ".aabbbbbbaa.", ".aabbbbbbaa.", "..aa....aa..", ".aaa....aaab"] },
  ox: { name: "Ox", pal: { a: "#7a5232", d: "#4a3020", h: "#efe6cf", b: "#d9b99b", k: "#222222" }, rows: ["h....h..........", "hh..hh..........", ".aaaaa..aaaaaa..", ".akaaka.aaaaaaa.", ".aaaaaaaaaaaaaad", ".abbbbaaaaaaaaad", ".abkkbaaddaaaaad", "..aaaaaaaaaaaa.d", "...aaaaaaaaaaa..", "...aaaaaaaaaaa..", "...aaaaaaaaaaa..", "...aa.aa.aa.aa..", "...aa.aa.aa.aa..", "...dd.dd.dd.dd.."] },
  tiger: { name: "Tiger", pal: { a: "#e8892c", d: "#2a2018", b: "#fbf1dc", r: "#e87a8a", k: "#222222" }, rows: ["a....a..........", "aa..aa..........", "adaada.aaaaaaa..", "akaaka.adaadaaaa", "abbbbaaadaaadaad", "abrrbaaadaaadaaa", ".abbbaaadaaadaad", "..aaaa.aaaaaaaa.", "...adaadaadaad..", "...aaaaaaaaaaa..", "...adaadaadaad..", "...aa.aa.aa.aa..", "...aa.aa.aa.aa..", "...aa.aa.aa.aa.."] },
  rabbit: { name: "Rabbit", pal: { a: "#e9e2da", b: "#f2a3b6", k: "#222222" }, rows: ["..aa....aa..", "..aa....aa..", "..ab....ba..", "..ab....ba..", "..aaaaaaaa..", ".aaaaaaaaaa.", ".aakaaaakaa.", ".aaaabbaaaa.", "..aaaaaaaa..", "..abbbbbba..", ".aabbbbbbaa.", "..abbbbbba..", "..aaa..aaa..", ".aaaa..aaaa."] },
  dragon: { name: "Dragon", pal: { a: "#3fa66a", b: "#bfe6a3", r: "#d8362e", y: "#f0c040", w: "#ffffff", k: "#222222" }, rows: [".y..........y.", "..y........y..", "..aaaaaaaaaa..", ".raaaaaaaaaar.", ".aaddaaaaddaa.", ".aawkaaaakwaa.", "yaaaaaaaaaaaay", "y.aabbbbbbaa.y", "..aabkbbkbaa..", "..abbwbbwbba..", "...aabbbbaa...", "..aaaaaaaaaa..", ".aabbbbbbbbaa.", ".aaa......aaa."] },
  snake: { name: "Snake", pal: { a: "#4a9a52", b: "#b6dc8a", d: "#2f6b38", r: "#d8362e", k: "#222222" }, rows: ["...aaaa.....", "..aaaaaaa...", "..akaaaaarr.", "..aaaaaaa...", "..abba......", "..aabb......", "...aabbaa...", ".....abbaa..", ".....aabba..", "....aabbaa..", "..aabbaa....", ".aabbaa.....", ".aabaa......", "..aa........"] },
  horse: { name: "Horse", pal: { a: "#a8683a", d: "#3a2416", b: "#f3e9dc", k: "#222222" }, rows: [".a..a...........", ".adda...........", ".abba.dd........", ".kbbk.ddaaaaaaa.", ".abba.dddaaaaaad", ".abba.daaaaaaaad", ".abba.aaaaaaaaad", "..bb..aaaaaaaa.d", ".abkba.aaaaaaa.d", "......aaaaaaaa..", "......aaaaaaaa..", "......a.a..a.a..", "......a.a..a.a..", "......k.k..k.k.."] },
  goat: { name: "Goat", pal: { a: "#efe8da", h: "#5a4a3a", b: "#d6cdb8", d: "#6a5a4a", k: "#222222" }, rows: [".h........h.", "hhaaaaaaaahh", ".aaaaaaaaaa.", ".aakaaaakaa.", "..aaaaaaaa..", "...aabbaa...", "...aaaaaa...", "....aaaa....", "....bbbb....", ".aaaaaaaaaa.", "aaaaaaaaaaaa", ".aaaaaaaaaa.", "..dd....dd..", "..dd....dd.."] },
  monkey: { name: "Monkey", pal: { a: "#8a5a34", b: "#e9c9a2", c: "#c99a6a", d: "#4a2e18", w: "#ffffff", k: "#222222" }, rows: ["....aaaaaa....", "...aaaaaaaa...", "..aaaddddaaa..", "bbaabbbbbbaabb", "bbabwkbbwkbabb", ".aabbbbbbbbaa.", "..abccccccba..", "..abckcckcba..", "..abcckkccba..", "...aabbbbaa...", "..aaaaaaaaaa..", ".aabbbbbbbbaa.", "..aa......aa..", ".aaa......aaa."] },
  rooster: { name: "Rooster", pal: { a: "#c8662c", b: "#f0c566", r: "#d8362e", y: "#f5c422", k: "#222222" }, rows: ["....r.r.r...", "....rrrrr...", "...aaaaaa...", "..aakaakaa..", "..aaayyaaa..", "...aarraa...", "..aaaaaaaa..", ".aaaaaaaaaa.", ".aabbbbbbaa.", ".aabbbbbbaa.", "..abbbbbba..", "..aaaaaaaa..", "...yy..yy...", "..yyy..yyy.."] },
  dog: { name: "Dog", pal: { a: "#cf9d63", b: "#f3dfbd", d: "#7a4b27", k: "#222222" }, rows: ["..dd....dd..", ".dddaaaaddd.", ".dddaaaaddd.", ".ddaaaaaadd.", "..aakaakaa..", "..aaabbaaa..", "...abkkba...", "...abbbba...", "..aaaaaaaa..", ".aabbbbbbaa.", ".aabbbbbbaa.", "..aaaaaaaa..", "..aa....aa..", ".aaa....aaa."] },
  pig: { name: "Pig", pal: { a: "#f3a8b4", b: "#e07a8e", k: "#222222" }, rows: ["............", "..aa....aa..", ".aaaaaaaaaa.", ".aaaaaaaaaa.", ".aakaaaakaa.", ".aabbbbbbaa.", ".aabkbbkbaa.", "..abbbbbba..", "..aaaaaaaa..", ".aaaaaaaaaa.", ".aaaaaaaaaa.", "..aaaaaaaa..", "..bb....bb..", ".bbb....bbb."] },
  // Fantasy heroes.
  wizard: { name: "Wizard", pal: { r: "#4a63c8", p: "#f1c9a0", k: "#222222", w: "#f2f2f2", y: "#f5c84a", b: "#7a5232" }, rows: [".....rr.....", "....rrrr....", "...rrryrr...", ".rrrrrrrrrr.", "..pppppppp..", "..pkppppkp..", "..wwwwwwww.b", "...wwwwww..b", "..rrrrrrrr.b", ".rrrryyrrrrb", ".rrrrrrrrrrb", ".rrrrrrrrrrb", "..rrrrrrrr.b", "..kk....kk.b"] },
  warrior: { name: "Warrior", pal: { m: "#aab4c0", r: "#d0382e", p: "#f1c9a0", k: "#222222", y: "#e3b341", s: "#e8eef4" }, rows: [".....rr.....", "...mmmmmm...", "..mmmmmmmm..", "..mppppppm.s", "..mpkppkpm.s", "..mppppppm.s", "...mmmmmm..s", "yyymmmmmmm.s", "yyymmmmmmm.s", "yyymmmmmmmys", ".yymmmmmmm..", "..mmmmmmmm..", "..mm....mm..", "..kk....kk.."] },
  paladin: { name: "Paladin", pal: { w: "#eef1f6", y: "#e3b341", h: "#ffe066", p: "#f1c9a0", k: "#222222", s: "#e8eef4", b: "#7a5232" }, rows: ["...hhhhhh...", "....wwww...s", "..wwwwwwww.s", "..wppppppw.s", "..wpkppkpw.s", "..wppppppw.s", "...wwwwww..s", ".wwwwyywwwwy", ".wwyyyyyywwb", ".wwwwyywwwwb", ".wwwwyywwwwy", "..wwwwwwww..", "..ww....ww..", "..yy....yy.."] },
  rogue: { name: "Rogue", pal: { d: "#3b3f4a", p: "#f1c9a0", k: "#222222", m: "#6a7080", b: "#8a5a34", s: "#e8eef4" }, rows: ["....dddd....", "...dddddd...", "..dddddddd..", "..ddppppdd..", "..dpkppkpd..", "..dmmmmmmd..", "..dddddddd..", ".dddddddddds", ".ddbddddbdds", ".dddddddddd.", ".dddddddddd.", "..dddddddd..", "..dd....dd..", "..kk....kk.."] },
  witch: { name: "Witch", pal: { k: "#2a2430", u: "#7a4bb8", g: "#7fc46a", o: "#e8892c", r: "#c0392b", n: "#4a2e18", v: "#4f8a3f" }, rows: [".....kk.....", "....kkkk....", "...kkkkkk...", "..kuuuuuuk..", ".kkkkkkkkkk.", "..ognggngo..", "..ogkggkgo..", "..oggvvggo..", "..ogrrrrgo..", "...uuuuuu...", "..uuuuuuuu..", ".uuuuuuuuuu.", "..uu....uu..", "..kk....kk.."] },
  goblin: { name: "Goblin", pal: { g: "#6fae3d", r: "#e5484d", w: "#f2f2f2", b: "#8a5a34", k: "#222222" }, rows: ["............", "g..gggggg..g", "gggggggggggg", ".gggrggrggg.", "..gggggggg..", "..gwgggwgg..", "...gggggg...", "..bbbbbbbb..", ".gbbbbbbbbg.", ".gbbbbbbbbg.", "..bbbbbbbb..", "..gg....gg..", "..gg....gg..", ".kkk....kkk."] },
  priest: { name: "Priest", pal: { g: "#c9ccd2", p: "#f1c9a0", n: "#6a5a4a", k: "#222222", r: "#8a2f3a", w: "#f2f2f2", y: "#e3b341", m: "#aab4c0", b: "#8a5a34" }, rows: ["..............", "....gggggg....", "....gggggg.mm.", "...ggppppgg.mm", "...gpnppnpg.b.", "...gpkppkpg.b.", "....gggggg..b.", "...rrwwwwrr.b.", "..rrryyyrrrpb.", "..rryyyyyrr.b.", "..rrrryyrrr.b.", "..rrrrrrrrr.b.", "..rr....rr..b.", "..kk....kk...."] },
  bard: { name: "Bard", pal: { r: "#d8362e", w: "#f2f2f2", p: "#f1c9a0", k: "#222222", t: "#2fa59a", b: "#8a5a34", y: "#e3b341", h: "#7a4a2a", n: "#4a2e18" }, rows: [".......www..", "...rrrrrw...", "..rrrrrrrr..", "..hnppppnh..", "..pkppppkp..", "..ppprrppp..", "...pppppp...", "..tttttttt..", ".ttttttbbbb.", ".ttttbbyybb.", "..tttbbbbbb.", "..tttttbbbb.", "..tt....tt..", "..bb....bb.."] },
  ranger: { name: "Ranger", pal: { g: "#4d8a4a", d: "#2f5a30", p: "#f1c9a0", n: "#4a2e18", k: "#222222", b: "#8a5a34", s: "#e8e2c8", f: "#d8362e" }, rows: ["....ggggff.b..", "...gggggg..sb.", "..gggggggg.sb.", "..gdppppdg.sbb", "..gpkppkpg.s.b", "..gppppppg.s.b", "..gddddddg.s.b", ".gggggggggggpb", ".gggggggggggpb", ".gbbbbbbbg.s.b", ".ggggggggg.s.b", "..gggggggg.sb.", "..gg....gg.sb.", "..bb....bb.b.."] },
  barbarian: { name: "Barbarian", pal: { h: "#efe6cf", m: "#8a8f98", p: "#f1c9a0", k: "#222222", b: "#8a5a34", s: "#c3ccd6" }, rows: ["h..........h", "hh..mmmm..hh", ".hhmmmmmmhh.", "..mmmmmmmm..", "..mpkppkpm..", "..bbppppbb..", "..bbbbbbbb..", "ssppppppppp.", "ssppppppppp.", ".pppppppppp.", "..bbbbbbbb..", "..bbbbbbbb..", "..pp....pp..", "..bb....bb.."] },
  necromancer: { name: "Necromancer", pal: { d: "#3b2a4f", w: "#eef0e8", u: "#b06cff", k: "#222222", g: "#5ae06a", b: "#6a4a2a" }, rows: ["....dddd...g", "...dddddd..b", "..dddddddd.b", "..dwwwwwwd.b", "..dwuwwuwd.b", "..dwwkkwwd.b", "..dwkwkwwd.b", "..dddddddd.b", ".dddddddddd.", ".dddddddddd.", ".dddddddddd.", "..dddddddd..", "..dd....dd..", "..kk....kk.."] },
  dwarf: { name: "Dwarf", pal: { m: "#9aa5b1", p: "#f1c9a0", k: "#222222", o: "#c8602a", b: "#8a5a34" }, rows: ["...mmmmmm...", "..mmmmmmmm..", "..mppppppm..", "..pkppppkp..", "..ooppppoo..", "..oooooooo..", "..oooooooo..", "...oooooo...", ".bmmmmmmmmb.", ".bmmmmmmmmb.", ".bmmmbbmmmb.", "..mmmmmmmm..", "..bb....bb..", ".bbb....bbb."] },
  // Quest characters, drawn like the arena sprites so they can play the same moves.
  "quest-hero": { name: "Hero", pal: { d: "#3a2416", p: "#f1c9a0", k: "#222222", u: "#2b6cc4", n: "#1f4a8a", b: "#3a2a1a" }, rows: ["....dddd....", "...dddddd...", "..dppppppd..", "..dpkppkpd..", "..pppppppp..", "...pppppp...", "..uuuuuuuu..", ".uuuuuuuuuu.", ".puuunnuuup.", ".puuuuuuuup.", "..uuuuuuuu..", "..nn....nn..", "..nn....nn..", ".bbb....bbb."] },
  "quest-heroine": { name: "Heroine", pal: { d: "#2a1a14", p: "#f1c9a0", k: "#222222", r: "#d85a8a", u: "#2b6cc4", b: "#3a2a1a" }, rows: ["...rdddd....", "..dddddddd..", ".ddppppppdd.", ".ddpkppkpdd.", ".ddppppppdd.", ".dd.pppp.dd.", "..uuuuuuuu..", ".uuuuuuuuuu.", ".puuuuuuuup.", ".uuuuuuuuuu.", "uuuuuuuuuuuu", "..pp....pp..", "..pp....pp..", ".bbb....bbb."] },
  "quest-zack": { name: "ZackDS", pal: { y: "#d9b26a", p: "#f1c9a0", k: "#222222", g: "#7f8f7a", b: "#8a5a34", n: "#3a2a1a" }, rows: ["...yyyyyy...", "..yyyyyyyy..", ".yyyyyyyyyy.", "..pppppppp..", "..pkppppkp..", "..pppppppp..", "...pppppp..b", "..gggggggg.b", ".gggggggggpb", ".pgggggggg.b", "..gggggggg.b", "..gg....gg.b", "..nn....nn.b", ".nnn....nnn."] },
  "quest-oldman": { name: "Old man", pal: { g: "#cfcfd6", p: "#e0bc9e", k: "#222222", w: "#f2f2f2", c: "#8a6a4a", b: "#3a2a1a", n: "#5a5a66", s: "#c8c8d0" }, rows: ["....gggg....", "...gggggg...", "..gppppppg..", "..gpkppkpg..", "..gwwwwwwg..", "...pwwwwp...", "..cccccccc..", ".pcccccccccp", ".pcccbbcccp.", "..cccccccc..", "..cccccccc..", "..nn....nn..", "..nn....nn..", ".bbb....bbb."] },
  "forum-croc": { name: "The Crocodile", pal: { g: "#4a8a3a", d: "#2e5a28", b: "#c9d89a", y: "#f0c040", w: "#ffffff", k: "#111111", r: "#8a2a2a" }, rows: [".gg......gg...", "gyyg....gyyg..", "gkyggggggykg..", ".gggggggggggg.", ".gwgwgwgwgwgg.", ".gggggggggggg.", "..dggbbbbggd..", ".ddgbbbbbbgdd.", "dgdgbbbbbbgdgd", "dg.gbbbbbbg.gd", "...ggbbbbgg...", "...gg.dd.gg...", "..ggg....ggg..", ".rgg......ggr."] },
  // Monsters.
  skeleton: { name: "Skeleton", pal: { w: "#eef0e8", d: "#b9bcae", k: "#23232a", e: "#ff4d4d", s: "#c3a46a" }, rows: ["....wwwwww....", "...wwwwwwww...", "..wwwdwwwwww..", "..wkkkwwkkkw..", "..wkekwwkekw..", "..wkkkwwkkkw..", "..wwwwkkwwww..", "...wwwwwwww...", "...wkwkwkwkw..", "....dwwwwd....", ".wwwwwwwwwwww.", "w.wkkwwwwkkw.w", "w.wkkwwwwkkw.w", "w..wwwddwww..w", "....ww..ww....", "...www..www..."] },
  vampire: { name: "Vampire", pal: { d: "#26182c", h: "#4a3a5a", p: "#e9dcdc", s: "#c9b4b8", e: "#ff3b3b", n: "#1a1020", w: "#ffffff", r: "#b01e2e", o: "#7a1020", y: "#e3b341", k: "#111111", m: "#8a1a2a" }, rows: ["....dddddd....", "...ddhhhhdd...", "..ddhhddhhdd..", "..dpppddpppd..", "..dpnnppnnpd..", "..dpeppppepd..", "..dpsppppspd..", "...dpwmmwpd...", "....dppppd....", ".ddrrwwwwrrdd.", "drrrrwwyywrrrd", "drrrrrwwwwrrrd", "drrrrrrwwrrrrd", "drrorrrrrrrorr", "..dd.kk.kk.dd.", "..d.kkk..kkk.d"] },
  mummy: { name: "Mummy", pal: { w: "#e8dfc4", d: "#bfae88", s: "#8f7f5c", k: "#2a2420", y: "#ffe066" }, rows: ["....wwwwww....", "...wwdwwwdww..", "..wwwwwwwwww..", "..dddddddddd..", "..wkyywwykkw..", "..wkkkwwkkkw..", "..dddddddddd..", "...wwwwwwww...", ".wwwdwwwwdwww.", "wwwdwwwwwwdwww", "wwwwwdwwdwwwwk", "wdwwwwwwwwwwdw", ".wwdwwwwwwdww.", "..wwwd..dwww..", "..wwww..wwww..", ".sww.s..s.wws."] },
  werewolf: { name: "Werewolf", pal: { a: "#6b5a4a", b: "#a89a8a", c: "#4a3c30", k: "#222222", y: "#ffd23f", w: "#ffffff", r: "#c0392b" }, rows: ["..aa......aa..", ".acaa....aaca.", "..aaaaaaaaaa..", "..aykaaaakya..", "..aaaaaaaaaa..", "...aabbbbaa...", "...abbkkbba...", "...abwrrwba...", "....bbwwbb....", "..aaaaaaaaaa..", ".aacaaaaaacaa.", "aaaabbbbbbaaaa", "aaa.bbbbbb.aaa", "...aaaaaaaa...", "...aa....aa...", "..aaa....aaa.."] },
  ghost: { name: "Ghost", pal: { w: "#f2f6ff", b: "#c4d4f0", s: "#9fb4dc", k: "#2a2a3a", p: "#ff9ec7" }, rows: ["....wwwwww....", "...wwwwwwww...", "..wwwwwwwwww..", "..wwkkwwkkww..", "..wkkkwwkkkw..", "..wkkkwwkkkw..", "..wwkkwwkkww..", "..wwwkkkkwww..", "..wwwkkkkwww..", ".wwwwwwwwwwww.", ".wbwwwwwwwwbw.", "wwbwwwwwwwwbww", ".wwswwwwwwswww", "wwwwwbwwbwwwww", ".ww.www.www.w.", "..w.ww...ww.w."] },
  spider: { name: "Spider", pal: { d: "#3a3a44", c: "#575766", r: "#d8362e", e: "#ff5a5a", w: "#f2f2f2", k: "#111111" }, rows: ["d..............d", "dd............dd", ".d..dd....dd..d.", "..d.dcccccd.d...", "d.d.dedcceddd.d.", ".d..deedeede..d.", "..d.dwcddcwd.d..", "dd.dcccddcccd.dd", "d..dddddddddd..d", ".d.ddddcrrcddd.d", "dd.dddcrrrrcdd.d", "..d.ddddrrdddd..", ".d..ddddrrdddd.d", "d...dddddddd...d", "....dddddddd....", ".....dd..dd....."] },
  cyclops: { name: "Cyclops", pal: { g: "#c98f5a", s: "#a8703e", d: "#5a3a20", w: "#ffffff", b: "#4a8fd6", n: "#2a5a96", k: "#111111", f: "#7a5232", t: "#efe6cf", h: "#8a8f98" }, rows: ["....dddddd....", "...dgggggggd..", "..gddddddddg..", "..gwwwwwwwwg..", "..gwwbbbbwwg..", "..gwbnkknbwg..", "..gwwbbbbwwg..", "..ggwwwwwwgg..", "..gkttkktkkg..", "...gtttttttg..", ".ggggggggggg..", "ggfffffffffgg.", "gghfffhfffhgg.", ".gfffffffffg..", "..ggg....ggg..", ".gggg....gggg."] },
  zombie: { name: "Zombie", pal: { g: "#8aa070", s: "#6a8052", d: "#3a3024", w: "#eef0e8", k: "#222222", b: "#6a5a8a", r: "#8a2a2a", t: "#4a3c6a" }, rows: ["....dddddd....", "..dgggggggggd.", "..gwkkggkkwg..", "..gwkwggkwkg..", "..gggggggggg..", "..gsggrggsgg..", "...ggkwkwkg...", "....gkkkkg....", "..bbbggggbbb..", ".bbbbbbbbbbbb.", "bbtbbbbbbbbtbb", "gg.bbbbwbbb.gg", "...bbbbbbbb...", "...bbbbbbbb...", "...bb....bb...", "..ddd....ddd.."] },
  slime: { name: "Slime", pal: { g: "#5ac8e0", s: "#3aa0c0", w: "#e6fbff", k: "#1a3a4a", b: "#9ee8f4", o: "#d8f6ff" }, rows: [".....gggg.....", "...gggbbgggg..", "..ggwwbgggggg.", "..gwwbgggggsg.", ".ggwggggggggsg", ".gggkkgggkkggg", ".gggkwgggkwggg", ".gggggggggggsg", ".ggggsssssgggg", ".gggggkkkgggsg", ".ggbgggggggbgs", "gggggbggggggsg", ".gggggggggggsg", "..gsgggggggsg.", "...ssgggggss..", "....ssssssss.."] },
  imp: { name: "Imp", pal: { r: "#d8362e", s: "#a82420", h: "#efe6cf", v: "#4a2a5a", u: "#6a3a7a", y: "#ffe066", w: "#ffffff", k: "#222222", g: "#e5b341" }, rows: ["..hh......hh..", "..hhh....hhh..", "..hrrrrrrrrh..", "..rrrrrrrrrr..", "..rkyrrrrykr..", "..rrrrrrrrrr..", "..rswrrrrwsr..", "...rrkkkkrr...", "v..rrrwwrrr..v", "vv.rrrrrrrr.vv", "vuvrrrrrrrrvuv", "vuuvrssssrvuuv", ".vuvrrrrrrvuv.", "..v.rrrrrr.v..", "....rr..rr....", "....kk..kk..ss"] },
  golem: { name: "Golem", pal: { a: "#8a8f98", b: "#aab0b8", d: "#4a4f58", y: "#6ae0ff", m: "#5a9a4a", c: "#6a6f78" }, rows: ["....aaaaaa....", "...abbbbbba...", "..abbaaaabba..", "..abbmmmaaba..", "..aaycaaycaa..", "..aaaaaaaaaa..", "...aaddddaa...", ".aaaaaaaaaaaa.", "aabbmaaaamabba", "aabbaaddaaabba", "aabdaaaadaaaba", "aabbaacdaaabba", ".aaaaaaaaaaaa.", "..aaabaabaaa..", "..aaaa..aaaa..", ".aaaaa..aaaaa."] },
  bat: { name: "Bat", pal: { d: "#4a3a5a", c: "#2e2440", v: "#7a5a9a", u: "#9a7ac0", e: "#ff5a5a", w: "#ffffff", p: "#d98aa8" }, rows: [".....d....d.....", "....ddd..ddd....", "v...dpddddpd...v", "vv..dcddddcd..vv", "vvv.dedddded.vvv", "vuvvddddddddvvuv", "vuuvddwddwddvuuv", "vuuuvddddddvuuuv", ".vuuvvddddvvuuv.", ".vuvuvddddvuvuv.", "..vvuvddddvuvv..", "...vv.vddv.vv...", "....v..dd..v....", "......d..d......"] },
  // Stage 2 bosses: their own faces, though they play with a Jalca bot's skill.
  "rat-king": { name: "Rat King", pal: { a: "#7d7770", d: "#5a554f", b: "#e8a0aa", k: "#2a1a1a", e: "#ff3b30", w: "#f0e6a0", r: "#8a2a2a", c: "#f9a825", u: "#1976d2", y: "#c0c0c0" }, rows: ["..w.w.ee.w.w..", "..c.c.cc.c.c..", "..cccccccccc..", "..cuccccccuc..", ".bb.aaaaaa.bb.", ".bbaaaaaaaabb.", "..aaekaakeaa..", "..aaaaaaaaaa..", "...aabbbbaa...", "...abwkkwba...", "..rrrrrrrrrrr.", ".rrrrrrrrrrrrr", "rrdrrrrrrrrdrr", "rraaarrrraaarr", ".rraaarrraaarr", "..rrrrrrrrrr..", "..aa......aa..", ".aaa......aaa."] },
  "slime-trucker": { name: "Slime trucker", pal: { g: "#58e05a", d: "#2a9a34", h: "#c8ffb0", y: "#fff36b", k: "#1c1c1c", w: "#e9f7d8" }, rows: ["....gggggg....", "..gghhhhgggg..", ".ghhhhggggggg.", ".gghgggggggdg.", "gggyyggyyggggg", "gggykgggykgggg", "gggggggggggddg", "gggkkkkkkkkggg", "gggkwkwkwkwggd", ".gggkkkkkkgggd", ".gggggggggggd.", "gggdgggggdgggg", ".gg.gg.gg.gg..", ".g..gg..g..gg.", ".g...g..g...g.", ".............."] },
  "crab-man": { name: "Crab-man", pal: { h: "#a83a26", r: "#74201a", d: "#3c1212", b: "#d6c6a4", e: "#ffa818", k: "#15161c" }, rows: ["..ee......ee..", "..dr......rd..", "bb.rrhhhhrr.bb", "bbrrrrrrrrrrbb", "rrbrhrrrrhrbrr", "rr.rrrrrrrr.rr", ".r.rrkkkkrr.r.", "...rkbkbkbr...", "...rrkkkkrr...", "..rrrrrrrrrr..", ".rrdrrrrrrdrr.", ".r.rdrrrrdr.r.", "d..d.rrrr.d..d", "d..d..rr..d..d", "b..b......b..b"] },
  "traffic-officer": { name: "Traffic officer", pal: { c: "#1d2a5a", b: "#111111", y: "#ffd23a", s: "#f1c9a0", e: "#222222", m: "#5a3a1a", u: "#2a3f8a", v: "#e8ff3a", r: "#ffffff", k: "#1c1c1c" }, rows: ["....cccccc....", "...ccccyccc...", "..bbbbbbbbbb..", "...ssssssss...", "...sesssess...", "...smmmmmms...", "....ssssss....", "..uvvvvvvvvu..", ".uuvrvvvvrvuu.", "ussvrvvvvrvssu", "uu.vrvvvvrv.uu", "...kkkkkkkk...", "...uuu..uuu...", "...uuu..uuu...", "...uuu..uuu...", "..kkkk..kkkk.."] },
  // The Jalca bots: one robot, dressed by title.
  bot: bot("Jalca", []),
  "bot-saint": bot("Saint Jalca", ["...hhhhhh...", "....cccc....", "...ccyycc...", "...ccyycc...", "..cccccccc.."]),
  "bot-sir": bot("Sir Jalca", ["....pp......", "...pppp.....", "..ssssssss..", "..skkkkkks.."]),
  "bot-lady": bot("Lady Jalca", ["..c..cc..c..", "..cccccccc.."]),
  "bot-peon": bot("Peon Jalca", ["....dddd....", "...dddddd..."]),
  "bot-juggernaut": bot("Juggernaut Jalca", ["..s..ss..s..", "..ssssssss..", "..ssssssss.."]),
  "bot-unchained": bot("Jalca unchained", [], { g: "#ff4d4d" }),
};

export const FANTASY_ORDER = ["wizard", "warrior", "paladin", "rogue", "witch", "goblin", "priest", "bard", "ranger", "barbarian", "necromancer", "dwarf"];

export const MONSTER_ORDER = ["skeleton", "vampire", "mummy", "werewolf", "ghost", "spider", "cyclops", "zombie", "slime", "imp", "golem", "bat"];

/** The groups of sprites a player can choose from, shown as buttons. */
export const SPRITE_SETS: { id: string; name: string; ids: string[] }[] = [
  { id: "zodiac", name: "Eastern Zodiac", ids: ZODIAC_ORDER },
  { id: "fantasy", name: "Fantasy heroes", ids: FANTASY_ORDER },
  { id: "monsters", name: "Monsters", ids: MONSTER_ORDER },
];

const ALL_CHOOSABLE = SPRITE_SETS.flatMap((g) => g.ids);

/** The set a sprite belongs to (the first set when unknown). */
export function spriteSetOf(id: string): string {
  return SPRITE_SETS.find((g) => g.ids.includes(id))?.id ?? SPRITE_SETS[0].id;
}

/** A choosable sprite id, or the default when the id is unknown or empty. */
export function normalizeSpriteId(id: string | null | undefined): string {
  return id && ALL_CHOOSABLE.includes(id) ? id : DEFAULT_SPRITE;
}

/** The sprite for a Jalca bot, chosen by its display name. */
export function botSpriteFor(username: string): string {
  switch (username) {
    case "Saint Jalca":
      return "bot-saint";
    case "Sir Jalca":
      return "bot-sir";
    case "Lady Jalca":
      return "bot-lady";
    case "Peon Jalca":
      return "bot-peon";
    case "Juggernaut Jalca":
      return "bot-juggernaut";
    case "Jalca unchained":
      return "bot-unchained";
    default:
      return "bot";
  }
}

/** The sprite chosen on this device (before it is sent to the server). */
const SPRITE_STORAGE_KEY = "jalca.sprite.choice";

export function readChosenSprite(): string {
  try {
    return normalizeSpriteId(localStorage.getItem(SPRITE_STORAGE_KEY));
  } catch {
    return DEFAULT_SPRITE;
  }
}

export function writeChosenSprite(id: string): void {
  try {
    localStorage.setItem(SPRITE_STORAGE_KEY, normalizeSpriteId(id));
  } catch {
    // Storage may be unavailable; the default sprite is used.
  }
}
