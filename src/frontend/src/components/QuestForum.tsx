import "../lib/quest/forum/hero-power";
import { carriedPickup } from "../lib/quest/distractions";
import { bagSize, spendPerk, coinsLeft, partyActive, resetPowers, subscribePowers, shotPerk, shotsLeft, startSpin, tickPowers } from "../lib/quest/powers";
import { useCallback, useEffect, useRef, useState } from "react";
import { itemOfSpell, spendMarkers } from "../lib/quest/forum/rewards";
import { setSpendSink } from "../lib/quest/forum/spend";
import { readLocalProgress, recordQuestProgress, removeQuestPerks } from "../lib/quest/account-progress";
import { type LimboResult, lastLimbo, onLimbo, setLimboGainSink } from "../lib/quest/limbo";
import { HostContext, type PicBox } from "./CanyonFrame";
import { MAZE_ORDER } from "../lib/quest/forum/maze";
import { QuestMaze } from "./QuestMaze";
import { QuestArmillaria } from "./QuestArmillaria";
import { QuestZipline } from "./QuestZipline";
import { type DistractionId, carried, goneMarker, pickupPerk } from "../lib/quest/distractions";
import { ForumBubble, PlayerSayContext } from "./ForumBubble";
import { Dock, DockContext, usePortrait } from "./DockBubble";
import { PartyWaves } from "./PartyWaves";
import { drinkParty, stopParty } from "../lib/quest/party";
import { ForumDuel } from "./ForumDuel";
import { CrocRematch, ZackQuest } from "./QuestZack";
import { CROC_REMATCH, ZACK_DONE, crocRematch, zackDone, zackOn } from "../lib/quest/forum/zack";
import { setPartyStool } from "../lib/quest/forum/party-jobs";
import { eggNews, inParty, jobOn, partyOf } from "../lib/quest/forum/egg";
import { QuestEggScene } from "./QuestEggScene";
import { QuestPhasma } from "./QuestPhasma";
import { PhasmaCut } from "./PhasmaCut";
import { FollowerTalk } from "./FollowerTalk";
import { PHASMA_DONE_STEP, phasmaStep, phasmaWindowOpen } from "../lib/quest/forum/phasma";
import { TIMES_OF_DAY, TIME_LABEL, type TimeOfDay, timeOfDayAt } from "../lib/quest/forum/scene";
import { ForumTalk } from "./ForumTalk";
import { type DuelResult, REWARD_COUNTS, beatenPerk, rollMany, tiersBeaten } from "../lib/quest/forum/duel";
import { ForumCups } from "./ForumCups";
import { CanyonRoad } from "./CanyonRoad";
import { FudBeach, type DuskResult } from "./FudBeach";
import { BearHills } from "./BearHills";
import { QuestJunction } from "./QuestJunction";
import { FolkTalk } from "./FolkTalk";
import { ForumPack } from "./ForumPack";
import { BagModal, InventoryContext, type BagHandlers, type BagScreen, type InventoryApi } from "./InventoryBag";
import { BAG_MAX, ITEM_INFO, SPIKES_MAX, bagItems, dumpPerk, gearMissing, groundItems, itemState, losePerk, spikesLeft, spikesRefillPerk, spikesUsedPerk, takePerk, type ItemId, type Spot } from "../lib/quest/inventory";
import { giveCourage, setPartyCourage } from "../lib/quest/forum/courage";
import { COURAGE_TIME } from "../lib/quest/forum/plain";
import { errandStep, itemPerk, questPerk } from "../lib/quest/forum/errands";
import { type Reward, answeredPerk, collectionFromPerks, gainMarker, grantMarkers, isForumPerk, loseMarker, POOL, rewardPerk } from "../lib/quest/forum/rewards";
import { READINGS } from "../lib/quest/forum/readings";
import { ForumScene, VIEW_H, VIEW_W } from "../lib/quest/forum/scene";
import { BEACH_EXIT, NORTH_EXIT, SPAWN, EXITS, riverLeft, FH, FW, NPCS, SIGNS, TS, type Npc, type Sign } from "../lib/quest/forum/world";
import { BIKE_RANGE, bikeBreakPerk, bikeBroken, bikeMendPerk, duskLostPerk, duskWonPerk, streakOf } from "../lib/quest/forum/fud";

/** Where the hero stands, beside Henry, when the Waifu brings them home. */
const HENRY_SPOT = { r: 30, c: 18 };

interface QuestForumProps {
  signedIn: boolean;
  onExit: () => void;
  /** The hero died on the canyon wall: leave the ghost town for the quest boxes. */
  onDied?: () => void;
}

type Panel = { type: "npc"; npc: Npc } | { type: "sign"; sign: Sign } | null;
type Target = { type: "npc"; npc: Npc } | { type: "sign"; sign: Sign };

/**
 * The ICP ghost town, 1726 (secret stage). Walk around by tapping the ground, drag to look
 * around, tap a person to speak to them and tap a sign or a building to read its note.
 */
export function QuestForum({ signedIn, onExit, onDied }: QuestForumProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<ForumScene | null>(null);
  const pendingRef = useRef<Target | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [mapEl, setMapEl] = useState<HTMLDivElement | null>(null);
  const [dockEl, setDockEl] = useState<HTMLDivElement | null>(null);
  const portrait = usePortrait();
  const [sayEl, setSayEl] = useState<HTMLElement | null>(null);
  const [sayActive, setSayActive] = useState(false);
  const panelRef = useRef<Panel>(null);
  panelRef.current = panel;
  const dragRef = useRef<{ id: number; sx: number; sy: number; lx: number; ly: number; moved: boolean } | null>(null);
  const [looking, setLooking] = useState(false);
  // This visit only: signs read since the last wrong answer, and questions already won.
  const firstRef = useRef(false);
  const readNowRef = useRef<Set<string>>(new Set());
  const wonRef = useRef<Set<string>>(new Set());
  const [owned, setOwned] = useState<string[]>(() => readLocalProgress().perks.filter(isForumPerk));
  const [cups, setCups] = useState(false);
  const [zackRun, setZackRun] = useState(false);
  const [zackTest, setZackTest] = useState(false);
  const zackRunRef = useRef(false);
  /** Back out of the river onto the bank, a step away from the arrow. */
  const leaveRiver = () => {
    setZackRun(false);
    setZackTest(false);
    const sc = sceneRef.current;
    if (sc) {
      sc.jump = -1;
      sc.jumpDone = false;
      sc.hx = riverLeft(15) - 2.5;
      sc.hy = 15.5;
      sc.path = [];
      sc.snapCamera();
    }
  };
  zackRunRef.current = zackRun;
  // Phasma's house: its window show, or the inside. And the faint shouts heard from outside.
  const [phasma, setPhasma] = useState<"window" | "house" | null>(null);
  const [phasmaCut, setPhasmaCut] = useState(false);
  const [lanternAgain, setLanternAgain] = useState(false);
  const [boxaHint, setBoxaHint] = useState(false);
  // Dionysus blows the Orc horn for the whole party for as long as he has been asked to (and walks with the player).
  useEffect(() => {
    setPartyCourage(jobOn(owned, "dionysus"));
    setPartyStool(inParty(owned, "henrysuso"));
  }, [owned]);
  useEffect(
    () => () => {
      setPartyCourage(false);
      setPartyStool(false);
    },
    [],
  );
  // Someone who follows the hero has been tapped.
  const [followerTalk, setFollowerTalk] = useState<string | null>(null);
  const followerTalkRef = useRef<string | null>(null);
  followerTalkRef.current = followerTalk;
  const phasmaRef = useRef(false);
  phasmaRef.current = phasma !== null;
  const [eggScene, setEggScene] = useState<{ held: string | null; test?: boolean } | null>(null);
  /** Open the town at /quest#eggtest to get a test button for the egging scene (nothing is saved). */
  const zackTestMode = typeof window !== "undefined" && window.location.hash === "#zacktest";
  const eggTest = typeof window !== "undefined" && window.location.hash === "#eggtest";
  // The canyon road (another map) is open, and the lane west was tried without a reason to take it.
  const [road, setRoad] = useState(false);
  // Where the road begins: the town's end of it, or (when the Waifu brings the hero) at the signpost.
  const [roadAt, setRoadAt] = useState<"east" | "cross">("east");
  const [roadKey, setRoadKey] = useState(0);
  // The "idontdie" cheat starts the same map again: these keys make its screen begin anew.
  const [mazeKey, setMazeKey] = useState(0);
  const [hillsKey, setHillsKey] = useState(0);
  // The beach east of the town (another map), the note when the east road is tried without a reason, and a broken dual-cycle.
  const [beach, setBeach] = useState(false);
  // The Bear Hills north of the town, the note when the north road is tried without a reason, and the wake-up note after a bear.
  const [hills, setHills] = useState(false);
  const [northNote, setNorthNote] = useState(false);
  // The junction on the road north: where the Bear Hills and the way to the Armillaria part. "from" says which end the hero comes in at.
  const [junction, setJunction] = useState<null | "town" | "hills" | "armillaria">(null);
  const [wakeNote, setWakeNote] = useState(false);
  // The sloth-bot is under the player's control: tapping the map sends it there.
  const mazeDropRef = useRef<((id: DistractionId) => void) | null>(null);
  const [robotCtl, setRobotCtl] = useState(false);
  const robotCtlRef = useRef(false);
  robotCtlRef.current = robotCtl;
  const [helperNote, setHelperNote] = useState("");
  const limboRef = useRef<(r: LimboResult) => void>(() => {});
  useEffect(() => onLimbo((r) => limboRef.current(r)), []);
  useEffect(() => {
    setLimboGainSink((items) => recordRef.current(grantMarkers(ownedRef.current, items)));
    return () => setLimboGainSink(null);
  }, []);
  // Spells cast in a game are spent: taken out of the account (and only then out of the list) so that later
  // wins can give them again. A prize that is rolled afterwards waits for this to finish.
  const spendingRef = useRef<Promise<void>>(Promise.resolve());
  const signedInRef = useRef(signedIn);
  signedInRef.current = signedIn;
  useEffect(() => {
    setSpendSink((spent) => {
      const markers = spendMarkers(ownedRef.current, spent.map(itemOfSpell));
      if (markers.length === 0) return;
      spendingRef.current = spendingRef.current.then(async () => {
        const res = await removeQuestPerks(markers, signedInRef.current, { keepHeld: true });
        if (res !== true) return; // Not reachable: nothing is spent this time.
        const gone = new Set(markers);
        ownedRef.current = ownedRef.current.filter((x) => !gone.has(x));
        setOwned((o) => o.filter((x) => !gone.has(x)));
      });
    });
    return () => setSpendSink(null);
  }, []);
  // A dopamine party: waves over the picture while the song plays; it ends with the Quest.
  const [partyOn, setPartyOn] = useState(partyActive());
  useEffect(() => {
    setPartyOn(partyActive());
    const off = subscribePowers(() => setPartyOn(partyActive()));
    return () => {
      off();
      stopParty();
    };
  }, []);
  // The powers' clocks run only while the Quest is shown and the bag is shut.
  const bagOpenRef = useRef(false);
  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const n = performance.now();
      const dt = Math.min(1, (n - last) / 1000);
      last = n;
      if (document.hidden || bagOpenRef.current) return;
      tickPowers(dt);
    }, 200);
    return () => window.clearInterval(id);
  }, []);
  // In one of the mazes beyond the junction.
  const [mazeIdx, setMazeIdx] = useState<number | null>(null);
  const maze = mazeIdx !== null;
  // On the Armillaria itself, beyond the last maze.
  const [armillaria, setArmillaria] = useState(false);
  const [ride, setRide] = useState(false);
  const roadRef = useRef(false);
  roadRef.current = road || beach || hills || maze || armillaria || ride || junction !== null;
  const [laneNote, setLaneNote] = useState(false);
  const [eastNote, setEastNote] = useState(false);
  const [bikeNote, setBikeNote] = useState(false);
  const recordRef = useRef<(perks: string[]) => void>(() => {});
  const ownedRef = useRef<string[]>([]);
  const sittingRef = useRef(false);
  // A game of spell chess in progress, and how the last one ended.
  const [duel, setDuel] = useState<{ npc: Npc; tier: number; perks: string[]; prize?: string } | null>(null);
  // Back from the canyon with the Waifu: Henry's talk opens at once.
  const openingRef = useRef(false);
  // Henry's gifts: sitting on the chair, and the flash of a teleport.
  const [sitting, setSitting] = useState(false);
  const [flash, setFlash] = useState(0);
  // The bag: what waits for room in it, whether it is open, which screen the player is on, what lies near the hero.
  // Henry's gifts that did not fit in a full bag are remembered (fi-wait-<item>), so a reload does not lose them.
  const waitingAtStart = (["chair", "waifu", "lantern"] as ItemId[]).filter((id) => {
    const o = readLocalProgress().perks;
    return o.includes(`fi-wait-${id}`) && !o.includes(itemPerk(id));
  });
  const [bagOpen, setBagOpen] = useState(waitingAtStart.length > 0 && bagItems(readLocalProgress().perks).length >= bagSize(readLocalProgress().perks));
  bagOpenRef.current = bagOpen;
  const [pendingItems, setPendingItems] = useState<ItemId[]>(waitingAtStart);
  const rewardRef = useRef<Set<ItemId>>(new Set(waitingAtStart));
  const [screen, setScreen] = useState<BagScreen>("town");
  const stackRef = useRef<{ s: BagScreen; h: BagHandlers }[]>([]);
  const [waifuOpen, setWaifuOpen] = useState(false);
  // Tapping the hero opens his bag and carried things over the picture.
  const [heroMenu, setHeroMenu] = useState(false);
  // The Waifu's list of places, asked for from the canyon road.
  const [roadWaifu, setRoadWaifu] = useState(false);
  // What the hero holds: a choice made in the bag (undefined: not chosen yet, so the Waifu floats beside him when he has her).
  const [heldChoice, setHeldChoice] = useState<ItemId | "none" | undefined>(() => {
    try {
      const v = window.localStorage.getItem("jalca-held");
      return v ? (v as ItemId | "none") : undefined;
    } catch {
      return undefined;
    }
  });
  const heldRef = useRef<ItemId | null>(null);
  const [nearTown, setNearTown] = useState<ItemId[]>([]);
  const mutedRef = useRef<Set<ItemId>>(new Set());
  const groundRef = useRef<{ id: ItemId; spot: Spot }[]>([]);
  const nearRef = useRef<(map: "f" | "r", hx: number, hy: number) => ItemId[]>(() => []);
  const registerScreen = useCallback((s: BagScreen, h: BagHandlers) => {
    const entry = { s, h };
    stackRef.current.push(entry);
    setScreen(s);
    return () => {
      stackRef.current = stackRef.current.filter((e) => e !== entry);
      setScreen(stackRef.current[stackRef.current.length - 1]?.s ?? "town");
    };
  }, []);
  const [duelResult, setDuelResult] = useState<DuelResult | null>(null);
  const duelKey = useRef(0);
  // The look of the town follows the device clock, unless the player taps the button to try another.
  const [tod, setTod] = useState<TimeOfDay>(() => timeOfDayAt(new Date()));
  const todManual = useRef(false);
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.tod = tod;
  }, [tod]);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!todManual.current) setTod(timeOfDayAt(new Date()));
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  // Once Jerry has been brought home he holds the beach: each dusk that comes in the town's day while the hero is
  // elsewhere counts as a peaceful dusk for Lorimer.
  const prevTod = useRef(tod);
  useEffect(() => {
    const before = prevTod.current;
    prevTod.current = tod;
    if (tod !== "dusk" || before === "dusk" || beach) return;
    const cur = ownedRef.current;
    const ls = errandStep(cur, "lorimer");
    const goal = ls >= 2 ? 10 : 3;
    if (errandStep(cur, "utregg") >= 3 && ls >= 1 && ls <= 3 && streakOf(cur).n < goal) {
      recordRef.current([duskWonPerk(cur)]);
      setHelperNote(`Dusk has come. Jerry held the beach against the fudders: ${streakOf(cur).n + 1} of ${goal} peaceful dusks.`);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: counted when the hours turn to dusk
  }, [tod]);

  const arrive = (scene: ForumScene, want: Target) => {
    if (want.type === "npc" && want.npc.id === "cow" && phasmaStep(ownedRef.current) === 8) {
      // All three cards are in Phasma's hands: cowlevel and Spoon say where the last one is.
      scene.path = [];
      setBoxaHint(true);
      return;
    }
    if (want.type === "npc" && want.npc.id === "cow") {
      // The lantern was lost (a full bag, a reload): cowlevel has another.
      const o = ownedRef.current;
      const lw = itemState(o, "lantern").where.at;
      if (phasmaStep(o) >= 2 && phasmaStep(o) < PHASMA_DONE_STEP && lw !== "bag" && lw !== "ground") {
        scene.path = [];
        setLanternAgain(true);
        return;
      }
    }
    if (want.type === "npc") {
      firstRef.current = !scene.met.has(want.npc.id);
      scene.met.add(want.npc.id);
      recordQuestProgress({ perks: [`forum-met-${want.npc.id}`] }, signedIn);
    } else if (want.sign.id === "phasma-door") {
      // No note: the door simply opens.
      scene.path = [];
      if (phasmaStep(ownedRef.current) >= PHASMA_DONE_STEP) {
        setHelperNote("The door is unlocked and the house is empty. Phasma has gone to Solana.");
        return;
      }
      setPhasma("house");
      return;
    } else if (want.sign.id === "phasma-window") {
      // The window plays its show every time, until Phasma's quest is over.
      scene.path = [];
      if (phasmaWindowOpen(ownedRef.current)) setPhasma("window");
      return;
    } else {
      // A note read is remembered on the account (the Waifu can take the hero back to it).
      if (!scene.read.has(want.sign.id)) recordQuestProgress({ perks: [`forum-read-${want.sign.id}`] }, signedIn);
      scene.read.add(want.sign.id);
      readNowRef.current.add(want.sign.id);
    }
    scene.path = [];
    setPanel(want);
  };
  const nextTo = (scene: ForumScene, want: Target) =>
    want.type === "npc" ? scene.isNextTo(want.npc) : scene.isNextToTile(want.sign.r, want.sign.c);

  useEffect(() => {
    const scene = new ForumScene();
    for (const p of readLocalProgress().perks) {
      if (p.startsWith("forum-met-")) scene.met.add(p.slice("forum-met-".length));
      if (p.startsWith("forum-read-")) scene.read.add(p.slice("forum-read-".length));
    }
    sceneRef.current = scene;
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.exitOpen = errandStep(ownedRef.current, "henrysuso") >= 1;
      scene.beachOpen = errandStep(ownedRef.current, "lorimer") >= 1;
      {
        const us = errandStep(ownedRef.current, "utregg");
        // The road north is always open until Jerry is home, and Utregg keeps running about looking for more help.
        scene.hillsOpen = true;
        scene.utreggMode = us >= 3 ? "calm" : "run";
        scene.jerryHome = us >= 3;
      }
      const bagNow = bagItems(ownedRef.current);
      scene.bikeSlow = bikeBroken(ownedRef.current) && bagNow.includes("bike");
      if (scene.riding && (!bagNow.includes("bike") || bikeBroken(ownedRef.current))) scene.riding = false;
      scene.freed = errandStep(ownedRef.current, "dionysus") >= 4;
      scene.croc = zackDone(ownedRef.current);
      scene.diveSpot = zackOn(ownedRef.current) && !zackDone(ownedRef.current) ? { r: 15, c: riverLeft(15) - 1 } : null;
      if (scene.jumpDone && !zackRunRef.current) {
        scene.jumpDone = false;
        scene.jump = -1;
        setZackRun(true);
      }
      {
        // Henn's egging: the people who have joined walk behind the hero.
        const pt = partyOf(ownedRef.current);
        if (pt.join() !== scene.party.join()) scene.party = pt;
        scene.news = new Set(eggNews(ownedRef.current, tiersBeaten));
      }
      scene.held = heldRef.current;
      scene.robotOn = carriedPickup(ownedRef.current)?.id === "sloth";
      scene.robotControl = scene.robotOn && robotCtlRef.current;
      scene.pal = heldRef.current === "waifu";
      scene.dropped = groundRef.current.filter((x) => x.spot.map === "f").map((x) => ({ id: x.id, r: x.spot.r, c: x.spot.c }));
      scene.shoutsOn = phasmaWindowOpen(ownedRef.current);
      if (!panelRef.current && !roadRef.current) {
        const n = nearRef.current("f", scene.hx, scene.hy);
        setNearTown((p) => (p.join() === n.join() ? p : n));
      }
      if (scene.sitting !== sittingRef.current) {
        sittingRef.current = scene.sitting;
        setSitting(scene.sitting);
      }
      if (!panelRef.current && !roadRef.current) {
        const arrived = scene.update(dt);
        if (scene.riding && (scene.sitting || scene.ridden >= BIKE_RANGE)) {
          // Ridden too far: it breaks. (Sitting down also ends the ride.)
          if (scene.ridden >= BIKE_RANGE) {
            const bp = bikeBreakPerk(ownedRef.current);
            if (bp) recordRef.current([bp]);
            scene.ridden = 0;
            scene.path = [];
            setBikeNote(true);
          }
          scene.riding = false;
        }
        const here = scene.tile();
        if (scene.diveSpot && scene.jump < 0 && !zackRunRef.current && here.r === scene.diveSpot.r && here.c === scene.diveSpot.c) {
          pendingRef.current = null;
          scene.startJump();
        }
        if (here.r === BEACH_EXIT.r && here.c === BEACH_EXIT.c) {
          scene.path = [];
          pendingRef.current = null;
          if (scene.beachOpen) setBeach(true);
          else {
            // No reason to go that way yet: step back from the edge of the map.
            scene.hx = 37.5;
            setEastNote(true);
          }
        }
        if (here.r === NORTH_EXIT.r && here.c === NORTH_EXIT.c) {
          scene.path = [];
          pendingRef.current = null;
          // The road north always leads to the junction.
          setJunction("town");
        }
        if (EXITS.some((x) => x.r === here.r && x.c === here.c)) {
          scene.path = [];
          pendingRef.current = null;
          if (scene.exitOpen) {
            setRoadAt("east");
            setRoad(true);
          } else {
            // No reason to go that way yet: step back from the edge of the map.
            scene.hx = 3.5;
            setLaneNote(true);
          }
        }
        const want = pendingRef.current;
        if (want && (arrived || !scene.path.length)) {
          pendingRef.current = null;
          if (nextTo(scene, want)) arrive(scene, want);
        }
      }
      scene.draw(g, now / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // biome-ignore lint/correctness/useExhaustiveDependencies: the loop reads only refs
  }, [signedIn]);

  ownedRef.current = owned;
  const record = (perks: string[]) => {
    if (!perks.length) return;
    recordQuestProgress({ perks }, signedIn);
    ownedRef.current = [...ownedRef.current, ...perks.filter((x) => !ownedRef.current.includes(x))];
    setOwned((o) => [...o, ...perks.filter((x) => !o.includes(x))]);
  };
  recordRef.current = record;
  /** A right answer: the prize, and the person will now play spell chess. */
  const onReward = (r: Reward, npcId: string) => {
    const m = gainMarker(owned, rewardPerk(r));
    record([...(m ? [m] : []), answeredPerk(npcId)]);
  };
  /** A spell bought with coins: the coins are spent and the spell is kept. */
  const onBuy = (r: Reward, price: number) => {
    const sp = spendPerk(ownedRef.current, price);
    if (!sp) return;
    const m = gainMarker(ownedRef.current, rewardPerk(r));
    record([sp, ...(m ? [m] : [])]);
  };
  /** The cups and ball is decided: a lost spell is gone, a win returns it with one more. */
  const resolveCups = (won: boolean, item: string): Reward | null => {
    if (!won) {
      const m = loseMarker(owned, item);
      if (m) record([m]);
      return null;
    }
    const [reward] = rollMany("tmin", 1, owned);
    const m = gainMarker(owned, rewardPerk(reward));
    if (m) record([m]);
    return reward;
  };

  /** Back from the canyon road: the hero stands at the west lane again (or, with the Waifu, by Henry's workshop). */
  const backFromRoad = (home = false) => {
    const scene = sceneRef.current;
    if (scene) {
      scene.hx = home ? HENRY_SPOT.c + 0.5 : 2.5;
      scene.hy = home ? HENRY_SPOT.r + 0.5 : 23.5;
      scene.face = home ? -1 : 1;
      scene.path = [];
      scene.free = false;
      scene.sitting = false;
      scene.snapCamera();
    }
    setRoad(false);
    if (home) {
      // Henry is overjoyed: his talk opens at once.
      const henry = NPCS.find((n) => n.id === "henrysuso");
      if (henry) {
        firstRef.current = false;
        openingRef.current = true;
        setPanel({ type: "npc", npc: henry });
      }
    }
  };

  /** Sit on, or get up from, Henry's folding chair. */
  const toggleSit = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.path = [];
    scene.sitting = !scene.sitting;
    sittingRef.current = scene.sitting;
    setSitting(scene.sitting);
  };

  /** The Waifu takes the hero to a sign they have read. */
  const teleportTo = (signId: string) => {
    const scene = sceneRef.current;
    if (scene && signId === "crossroads") {
      // The signpost on the canyon road: the road opens again, with the hero standing beside it.
      scene.path = [];
      scene.sitting = false;
      setRoadAt("cross");
      setRoadKey((k) => k + 1);
      setRoad(true);
      setFlash((n) => n + 1);
      window.setTimeout(() => setFlash(0), 900);
      return;
    }
    const sign = SIGNS.find((s) => s.id === signId);
    if (!scene || !sign) return;
    for (const [a, b] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) {
      const r = sign.r + a, c = sign.c + b;
      if (r < 0 || c < 0 || r >= FH || c >= FW || !scene.world.walkable[r * FW + c]) continue;
      scene.hx = c + 0.5;
      scene.hy = r + 0.5;
      scene.path = [];
      scene.sitting = false;
      scene.free = false;
      scene.snapCamera();
      setLooking(false);
      setFlash((n) => n + 1);
      window.setTimeout(() => setFlash(0), 900);
      return;
    }
  };

  // ---- The bag ----
  const items = bagItems(owned);
  const ground = groundItems(owned);
  groundRef.current = ground;
  const held: ItemId | null =
    heldChoice === "none" ? null : heldChoice && items.includes(heldChoice) ? heldChoice : heldChoice === undefined && items.includes("waifu") ? "waifu" : null;
  heldRef.current = held;
  const hold = (id: ItemId | null) => {
    const v = id ?? "none";
    setHeldChoice(v);
    try {
      window.localStorage.setItem("jalca-held", v);
    } catch {
      // not kept; fine
    }
  };

  /** Takes things into the bag. What does not fit waits, and the bag opens so the player can make room first. */
  const giveItems = (ids: ItemId[], reward = false) => {
    const work = [...ownedRef.current];
    const add: string[] = [];
    const wait: ItemId[] = [];
    for (const id of ids) {
      // Whatever the bag already holds (or is waiting to take in) is not handed over a second time.
      if (itemState(work, id).where.at === "bag" || wait.includes(id)) continue;
      if (bagItems(work).length < bagSize(work)) {
        const p = takePerk(work, id);
        if (!p) continue;
        add.push(p);
        work.push(p);
        if (reward && !work.includes(itemPerk(id))) {
          add.push(itemPerk(id));
          work.push(itemPerk(id));
        }
      } else {
        wait.push(id);
        if (reward) {
          rewardRef.current.add(id);
          if (!work.includes(`fi-wait-${id}`)) {
            add.push(`fi-wait-${id}`);
            work.push(`fi-wait-${id}`);
          }
        }
      }
    }
    record(add);
    if (wait.length) {
      setPendingItems((q) => [...q, ...wait.filter((w) => !q.includes(w))]);
      setBagOpen(true);
    }
  };
  // Room has been made: the next waiting thing goes in.
  useEffect(() => {
    if (!pendingItems.length || bagItems(owned).length >= bagSize(owned)) return;
    const [first, ...rest] = pendingItems;
    setPendingItems(rest);
    giveItems([first], rewardRef.current.delete(first));
    // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the bag or the queue changes
  }, [owned, pendingItems]);

  /** Things leave the bag for good (given back, left behind). */
  /** The old lady at the bus stop has spoken: keep everything, lose what is carried, or begin the whole journey again. */
  limboRef.current = (r) => {
    resetPowers();
    setRobotCtl(false);
    if (r.restart) {
      const all = readLocalProgress().perks;
      void removeQuestPerks(all, signedIn).then((res) => {
        if (res === true) {
          ownedRef.current = [];
          setOwned([]);
          setHelperNote("You wake in the ghost town as if for the first time. The journey begins again.");
        } else setHelperNote("The bus could not take your old journey away just now. Try again in a little while: everything is still as it was.");
      });
      return;
    }
    if (r.keep) return;
    const cur = ownedRef.current;
    loseItems(bagItems(cur));
    if (carried(cur)) record([goneMarker(cur)]);
  };
  const loseItems = (ids: ItemId[]) => {
    const work = [...ownedRef.current];
    const add: string[] = [];
    for (const id of ids) {
      const at = itemState(work, id).where.at;
      if (at !== "bag" && at !== "ground") continue;
      const p = losePerk(work, id);
      if (p) {
        add.push(p);
        work.push(p);
      }
    }
    record(add);
  };

  /** One of Henry's gifts won or chosen: it goes in the bag (the gift is marked as earned for the rematch). */
  const claimItem = (item: ItemId) => {
    if (bagItems(ownedRef.current).includes(item)) record([itemPerk(item)]);
    else giveItems([item], true);
  };

  const dumpItem = (id: ItemId): string | null => {
    const top = stackRef.current[stackRef.current.length - 1];
    let spot: Spot | null = top ? (top.h.spot?.() ?? null) : null;
    const scene = sceneRef.current;
    if (!top && scene) {
      const t = scene.tile();
      spot = { map: "f", r: t.r, c: t.c };
    }
    if (!spot) return "You cannot put anything down here.";
    const p = dumpPerk(ownedRef.current, id, spot);
    if (!p) return `You have put the ${ITEM_INFO[id].name} down and picked it up too often. It stays in your bag.`;
    record([p]);
    mutedRef.current.add(id);
    return `You put the ${ITEM_INFO[id].name} down. It will wait here for you.`;
  };

  const useItem = (id: ItemId): string | null => {
    if (id === "waifu") {
      if (screen === "road" || screen === "plain") {
        setBagOpen(false);
        setRoadWaifu(true);
        return null;
      }
      if (screen !== "town") return "She cannot reach you here. Get back to the road first.";
      setBagOpen(false);
      setWaifuOpen(true);
      return null;
    }
    if (id === "chair") {
      if (screen !== "town") return "You can only unfold it in the ghost town.";
      setBagOpen(false);
      toggleSit();
      return null;
    }
    if (id === "horn" && screen === "plain") return stackRef.current[stackRef.current.length - 1]?.h.useTool?.(id) ?? null;
    if (id === "horn") {
      giveCourage(COURAGE_TIME);
      return "You blow the Orc horn. A fine, brave sound. Nothing here is afraid, but your courage will last a whole minute, even on another map. Save it for the flying snakes.";
    }
    if (id === "bike") {
      if (screen !== "town") return "You can only ride it in the ghost town.";
      if (bikeBroken(ownedRef.current)) return "It is broken. Walk it slowly back to Lorimer to be mended, or put it down and leave it.";
      const sc = sceneRef.current;
      if (!sc) return null;
      sc.riding = !sc.riding;
      if (sc.riding) sc.sitting = false;
      sittingRef.current = sc.sitting;
      setSitting(sc.sitting);
      setBagOpen(false);
      return null;
    }
    if (id === "club") return "Hold it on the beach at dusk. It stuns a bard who sings an exaggeration. Never swing it at the truth.";
    if (id === "rope" || id === "spikes") return "You will use it on the canyon wall. There is nothing to do with it here.";
    const top = stackRef.current[stackRef.current.length - 1];
    return top?.h.useTool?.(id) ?? "It is ready whenever you need it.";
  };

  const nearItems = (map: "f" | "r", hx: number, hy: number): ItemId[] => {
    const out: ItemId[] = [];
    for (const g of groundRef.current) {
      if (g.spot.map !== map) continue;
      const d = Math.hypot(g.spot.c + 0.5 - hx, g.spot.r + 0.5 - hy);
      if (d > 2.2) mutedRef.current.delete(g.id);
      else if (d <= 1.6 && !mutedRef.current.has(g.id)) out.push(g.id);
    }
    return out;
  };
  nearRef.current = nearItems;

  const inv: InventoryApi = {
    items,
    ground,
    pending: pendingItems,
    open: bagOpen,
    setOpen: setBagOpen,
    screen,
    registerScreen,
    dump: dumpItem,
    use: useItem,
    pickUp: (id) => giveItems([id]),
    near: nearItems,
    held,
    hold,
    spikes: spikesLeft(owned),
    capacity: bagSize(owned),
    power: (() => {
      const c = carriedPickup(owned);
      if (!c) return null;
      return {
        id: c.id,
        coins: coinsLeft(owned),
        shots: shotsLeft(owned),
        drink: () => {
          const m = shotPerk(ownedRef.current);
          if (!m) return "No shots left.";
          record([m]);
          const song = drinkParty();
          return `You drink a shot. Music starts: "${song}". The whole place is a party, and nobody wants to hurt you.`;
        },
        spin: () => (startSpin() ? null : "You must stand still a little longer first."),
        drop:
          mazeIdx !== null || armillaria
            ? () => {
                const cur = carriedPickup(ownedRef.current);
                if (!cur) return null;
                if (armillaria) {
                  record([goneMarker(ownedRef.current)]);
                  return "You put it down at the edge of the clearing. You carry nothing now.";
                }
                mazeDropRef.current?.(cur.id);
                record([goneMarker(ownedRef.current)]);
                return "You put it down. You carry nothing now. Walk onto it again if you change your mind.";
              }
            : undefined,
        robotControl: {
          available: screen === "town",
          on: robotCtl,
          toggle: () => setRobotCtl((v) => !v),
        },
      };
    })(),
  };

  const startDuel = (npc: Npc, tier: number, prize?: string) => setDuel({ npc, tier, perks: owned, prize });
  const endDuel = (won: boolean) => {
    if (!duel) return;
    const { npc, tier, prize } = duel;
    setDuel(null);
    void spendingRef.current.then(() => finishDuel(won, npc, tier, prize));
  };
  const finishDuel = (won: boolean, npc: Npc, tier: number, prize?: string) => {
    const owned = ownedRef.current;
    let rewards: ReturnType<typeof rollMany> = [];
    let fresh: boolean[] = [];
    if (prize) {
      // A game for one of Henry's gifts: the gift is the prize, not spells.
      if (won) claimItem(prize as ItemId);
      setDuelResult({ key: ++duelKey.current, npcId: npc.id, tier, won, rewards: [], fresh: [], prize });
      return;
    }
    if (won) {
      rewards = rollMany(npc.id, REWARD_COUNTS[tier], owned);
      const items = rewards.map(rewardPerk);
      const markers = grantMarkers(owned, items);
      // A reward is new when it needed a marker: count them in order, as grantMarkers does.
      const cur = [...owned];
      fresh = items.map((it) => {
        const m = gainMarker(cur, it);
        if (m) cur.push(m);
        return m !== null;
      });
      record([beatenPerk(npc.id, tier + 1), ...markers]);
    }
    setDuelResult({ key: ++duelKey.current, npcId: npc.id, tier, won, rewards, fresh });
  };

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || panelRef.current || roadRef.current || followerTalkRef.current) return;
    setLaneNote(false);
    setEastNote(false);
    setNorthNote(false);
    setWakeNote(false);
    setBikeNote(false);
    const rect = cv.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * VIEW_W + scene.cam.x;
    const wy = ((e.clientY - rect.top) / rect.height) * VIEW_H + scene.cam.y;
    const c = Math.floor(wx / TS);
    const r = Math.floor(wy / TS);
    // Tapping the hero himself opens the carried things over the picture.
    if (Math.abs(wx - scene.hx * TS) < 10 && wy > scene.hy * TS - 10 && wy < scene.hy * TS + 9) {
      pendingRef.current = null;
      scene.path = [];
      if (robotCtlRef.current) {
        // Tapping himself takes the robot back.
        setRobotCtl(false);
        return;
      }
      setHeroMenu((o) => !o);
      return;
    }
    // Someone who follows the hero: a little talk (ideas, some space, how are you).
    {
      const f = scene.followerAt(wx, wy);
      if (f && !robotCtlRef.current && !phasmaRef.current) {
        pendingRef.current = null;
        scene.path = [];
        setHeroMenu(false);
        setFollowerTalk(f);
        return;
      }
    }
    if (robotCtlRef.current) {
      // The robot is controlled: it goes where the player taps, and the hero stays where he is.
      scene.free = false;
      setLooking(false);
      scene.sendRobot(r, c);
      return;
    }
    // A person is tapped on their tile or on the tile just above (their head); so is Tmin's table.
    const npc = scene.npcAt(r, c) ?? scene.npcAt(r + 1, c) ?? scene.tableNpc(r, c);
    const sign = npc ? null : scene.signAt(r, c, wx, wy);
    const target: Target | null = npc ? { type: "npc", npc } : sign ? { type: "sign", sign } : null;
    scene.free = false;
    setLooking(false);
    setHeroMenu(false);
    if (target) {
      if (nextTo(scene, target)) {
        pendingRef.current = null;
        arrive(scene, target);
        return;
      }
      const ok = target.type === "npc" ? scene.walkNextTo(target.npc) : scene.walkNextToTile(target.sign.r, target.sign.c);
      if (ok) pendingRef.current = target;
      return;
    }
    pendingRef.current = null;
    scene.walkTo(r, c);
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!d || d.id !== e.pointerId || !scene || !cv || panelRef.current) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 10) return;
    d.moved = true;
    const rect = cv.getBoundingClientRect();
    scene.panBy(-((e.clientX - d.lx) / rect.width) * VIEW_W, -((e.clientY - d.ly) / rect.height) * VIEW_H);
    d.lx = e.clientX;
    d.ly = e.clientY;
    setLooking(true);
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && d.id === e.pointerId && !d.moved) onTap(e);
  };
  const recenter = () => {
    if (sceneRef.current) sceneRef.current.free = false;
    setLooking(false);
  };

  const reading = panel?.type === "sign" ? READINGS[panel.sign.id] : null;
  const saySlot = { el: sayEl, setActive: setSayActive };
  // Where the speaker is on the map, so the bubble can sit next to them.
  const scene = sceneRef.current;
  let bubble: { ax: number; ay: number; heroLeft: boolean } | null = null;
  if (scene && panel) {
    const wx = panel.type === "npc" ? panel.npc.c * TS + TS / 2 : panel.sign.c * TS + TS / 2;
    const wy = panel.type === "npc" ? panel.npc.r * TS + 4 : panel.sign.r * TS;
    bubble = { ax: (wx - scene.cam.x) / VIEW_W, ay: (wy - scene.cam.y) / VIEW_H, heroLeft: scene.hx * TS <= wx };
  }
  // Boxes (percent of the map) for the speaker and the hero, so the comic bubbles can aim at them and keep off them.
  const boxAt = (wx: number, wy: number): PicBox | undefined =>
    scene ? { x: ((wx - 7 - scene.cam.x) / VIEW_W) * 100, y: ((wy - 22 - scene.cam.y) / VIEW_H) * 100, w: (14 / VIEW_W) * 100, h: (26 / VIEW_H) * 100 } : undefined;
  const speakerBox =
    scene && panel ? (panel.type === "npc" ? boxAt(panel.npc.c * TS + TS / 2, panel.npc.r * TS + TS) : boxAt(panel.sign.c * TS + TS / 2, panel.sign.r * TS + TS)) : undefined;
  const heroBox = scene ? boxAt(scene.hx * TS, scene.hy * TS + 4) : undefined;
  const collection = collectionFromPerks(owned);
  // Where the hero is on the picture (as fractions), for the menu beside him.
  const scene0 = sceneRef.current;
  const heroX = scene0 ? (scene0.hx * TS - scene0.cam.x) / VIEW_W : 0.5;
  const heroY = scene0 ? (scene0.hy * TS - 6 - scene0.cam.y) / VIEW_H : 0.5;
  const packProps = {
    // Henry_Suso in the party brings a stool for everyone and the Waifu pillow.
    hasChair: items.includes("chair") || inParty(owned, "henrysuso"),
    hasWaifu: items.includes("waifu") || inParty(owned, "henrysuso"),
    sitting,
    onSit: toggleSit,
    readIds: sceneRef.current ? [...sceneRef.current.read] : [],
    onTeleport: teleportTo,
    near: nearTown,
    onPickUp: (id: ItemId) => giveItems([id]),
    waifuOpen,
    onWaifuOpen: setWaifuOpen,
  };

  return (
    <InventoryContext.Provider value={inv}>
    <div
      className="fixed inset-0 z-50 flex flex-col items-center gap-3 overflow-y-auto bg-black px-3 py-3 text-white"
      data-ocid="quest.forum"
    >
      <div className="flex w-full max-w-[960px] items-center justify-between">
        <button
          type="button"
          onClick={onExit}
          data-ocid="quest.forum.leave"
          className="rounded-full border border-white/50 px-4 py-1.5 text-sm hover:bg-white/10"
        >
          Leave the ghost town
        </button>
        <div className="flex items-center gap-3">
          {sitting ? (
            <button
              type="button"
              onClick={() => {
                todManual.current = true;
                setTod((t) => TIMES_OF_DAY[(TIMES_OF_DAY.indexOf(t) + 1) % TIMES_OF_DAY.length]);
              }}
              data-ocid="quest.forum.time"
              aria-label={`Time of day: ${TIME_LABEL[tod]}. Tap to change.`}
              className="rounded-full border border-white/40 px-3 py-1 text-xs text-white/80 hover:bg-white/10"
            >
              {TIME_LABEL[tod]} · tap to change
            </button>
          ) : (
            <span
              data-ocid="quest.forum.time_label"
              title="Only the folding chair can change the time of day."
              className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/50"
            >
              {TIME_LABEL[tod]}
            </span>
          )}
          <p className="text-sm text-white/70">ICP ghost town, 1726</p>
        </div>
      </div>
      <div ref={setMapEl} className="relative w-full max-w-[960px]">
      <PartyWaves active={partyOn} />
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        data-ocid="quest.forum.canvas"
        className="block w-full touch-none rounded-lg border border-white/20"
        style={{ imageRendering: "pixelated", aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        role="img"
        aria-label="The ghost town. Tap the ground to walk, tap a person to speak to them, or tap a sign or building to read its note."
      />
      {heroMenu && panel === null && !road && !bagOpen && scene0 && (
        <div
          className="absolute z-20 max-h-[85%] w-56 overflow-y-auto rounded-lg border border-amber-200/50 bg-stone-950/90 px-2 py-2"
          style={{
            top: `${Math.min(Math.max(heroY * 100, 30), 70)}%`,
            transform: "translateY(-50%)",
            ...(heroX < 0.55 ? { left: `calc(${heroX * 100}% + 26px)` } : { right: `calc(${(1 - heroX) * 100}% + 26px)` }),
          }}
          data-ocid="quest.forum.hero_menu"
        >
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs text-amber-100">What you carry</p>
            <button type="button" onClick={() => setHeroMenu(false)} data-ocid="quest.forum.hero_menu_close" className="rounded-full border border-white/50 px-2 py-0.5 text-xs hover:bg-white/10">
              Close
            </button>
          </div>
          <ForumPack
            {...packProps}
            compact
            onSit={() => {
              toggleSit();
              setHeroMenu(false);
            }}
            onTeleport={(id) => {
              teleportTo(id);
              setHeroMenu(false);
            }}
            onPickUp={(id) => {
              giveItems([id]);
              setHeroMenu(false);
            }}
          />
          <details className="mt-1.5 rounded-lg border border-white/20 px-2 py-1 text-xs" data-ocid="quest.forum.spellbook">
            <summary className="cursor-pointer text-amber-100">Your spells ({collection.spells.length + collection.shields.length})</summary>
            <ul className="mt-1 space-y-0.5 text-white/80">
              {collection.shields.map((p) => (
                <li key={`shield-${p}`}>Subao Ve, shield of power {p}</li>
              ))}
              {collection.spells.map((sp) => (
                <li key={sp.name}>
                  {sp.name} <span className="text-white/50">({sp.school} · {sp.level})</span>
                </li>
              ))}
            </ul>
            {collection.spells.length + collection.shields.length === 0 && <p className="mt-1 text-white/50">You have no spells yet.</p>}
          </details>
        </div>
      )}
      {!heroMenu && panel === null && !road && !bagOpen && nearTown.length > 0 && (
        <div className="absolute inset-x-2 bottom-2 z-20 flex flex-wrap justify-center gap-2" data-ocid="quest.forum.pickups">
          {nearTown.map((id) => (
            <button key={id} type="button" onClick={() => giveItems([id])} data-ocid="quest.forum.pickup" className="rounded-full border border-emerald-200/70 bg-black/70 px-4 py-1.5 text-sm hover:bg-white/10">
              Pick up the {ITEM_INFO[id].name}
            </button>
          ))}
        </div>
      )}
      {bubble && (
        <HostContext.Provider value={mapEl}>
        <DockContext.Provider value={portrait ? dockEl : null}>
        <PlayerSayContext.Provider value={saySlot}>
        <ForumBubble speaker={speakerBox} avoid={heroBox ? [heroBox] : []} hidden={duel !== null || cups} ax={bubble.ax} ay={bubble.ay} heroLeft={bubble.heroLeft} tone={panel?.type === "sign" ? "note" : "talk"} data-ocid={panel?.type === "sign" ? "quest.forum.reading" : "quest.forum.bubble"}>
          {panel?.type === "npc" && (panel.npc.id === "utregg" || panel.npc.id === "jerry") && (
            <FolkTalk
              key={panel.npc.id}
              id={panel.npc.id}
              name={panel.npc.name}
              owned={owned}
              onStep={(id, n) => record([questPerk(id, n)])}
              onClose={() => setPanel(null)}
            />
          )}
          {panel?.type === "npc" && panel.npc.id === "croc" && (
            <CrocRematch perks={owned} won={crocRematch(owned)} onWon={() => record([CROC_REMATCH])} onClose={() => setPanel(null)} />
          )}
          {panel?.type === "npc" && panel.npc.id !== "utregg" && panel.npc.id !== "jerry" && panel.npc.id !== "croc" && (
            <ForumTalk
              key={panel.npc.id}
              npc={panel.npc}
              first={firstRef.current}
              readNow={readNowRef.current}
              won={wonRef.current}
              owned={owned}
              onReward={onReward}
              onBuy={onBuy}
              onCups={() => setCups(true)}
              onStep={(id, n) => {
                record([questPerk(id, n)]);
                // The dual-cycle is earned: the run of dusks starts again for the ten that follow.
                if (id === "lorimer" && n === 2) {
                  const lost = duskLostPerk(ownedRef.current);
                  if (lost) record([lost]);
                }
              }}
              onMend={() => {
                const mp = bikeMendPerk(ownedRef.current);
                if (mp) record([mp]);
                if (sceneRef.current) sceneRef.current.ridden = 0;
              }}
              onItem={(_id, item) => claimItem(item as ItemId)}
              bag={items}
              onGive={(ids) => giveItems(ids as ItemId[])}
              onTake={(ids) => loseItems(ids as ItemId[])}
              onKit={() => {
                const cur = ownedRef.current;
                const missing = gearMissing(bagItems(cur));
                giveItems(missing);
                // A spare kit also tops the spikes up to ten.
                if (missing.includes("spikes") || spikesLeft(cur) < SPIKES_MAX) record([spikesRefillPerk(cur)]);
              }}
              onPlayPrize={(prize) => startDuel(panel.npc, 3, prize)}
              onEgg={(p) => record(p)}
              onZack={() => setPanel(null)}
              onEggMarch={() => {
                const h = heldRef.current;
                setPanel(null);
                setEggScene({ held: h ? ITEM_INFO[h].name : null });
              }}
              opening={openingRef.current}
              onPlay={(tier) => startDuel(panel.npc, tier)}
              result={duelResult}
              onClose={() => {
                openingRef.current = false;
                setPanel(null);
              }}
            />
          )}
          {reading && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-amber-100">{reading.title}</p>
              {reading.text.map((line) => (
                <p key={line} className="text-sm leading-relaxed text-amber-50/90">
                  {line}
                </p>
              ))}
              <button
                type="button"
                onClick={() => setPanel(null)}
                data-ocid="quest.forum.reading_close"
                className="rounded-lg border border-amber-200/50 px-3 py-1.5 text-sm hover:bg-white/10"
              >
                Walk on
              </button>
            </div>
          )}
        </ForumBubble>
        <ForumBubble speaker={heroBox} avoid={speakerBox ? [speakerBox] : []} hidden={duel !== null || cups || !sayActive || panel?.type !== "npc"} ax={heroX} ay={heroY} heroLeft={!bubble.heroLeft} tone="hero" data-ocid="quest.forum.say">
          <p data-notype className="mb-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#1d4f8a" }}>You</p>
          <div ref={setSayEl} />
        </ForumBubble>
        </PlayerSayContext.Provider>
        </DockContext.Provider>
        </HostContext.Provider>
      )}
      {followerTalk && scene && mapEl && (
        <HostContext.Provider value={mapEl}>
          <DockContext.Provider value={portrait ? dockEl : null}>
            <FollowerTalk id={followerTalk} owned={owned} scene={scene} boxAt={boxAt} onRecord={(p) => record(p)} onGive={(ids) => giveItems(ids, true)} onSit={() => toggleSit()} onWaifu={() => setWaifuOpen(true)} onDone={() => setFollowerTalk(null)} />
          </DockContext.Provider>
        </HostContext.Provider>
      )}
      {boxaHint && scene && mapEl && (
        <HostContext.Provider value={mapEl}>
          <DockContext.Provider value={portrait ? dockEl : null}>
            <PhasmaCut hint scene={scene} boxAt={boxAt} onRecord={(p) => record(p)} onLantern={() => giveItems(["lantern"], true)} onDone={() => setBoxaHint(false)} />
          </DockContext.Provider>
        </HostContext.Provider>
      )}
      {lanternAgain && scene && mapEl && (
        <HostContext.Provider value={mapEl}>
          <DockContext.Provider value={portrait ? dockEl : null}>
            <PhasmaCut
              again
              scene={scene}
              boxAt={boxAt}
              onRecord={(p) => record(p)}
              onLantern={() => giveItems(["lantern"], true)}
              onDone={() => setLanternAgain(false)}
            />
          </DockContext.Provider>
        </HostContext.Provider>
      )}
      {phasmaCut && scene && mapEl && (
        <HostContext.Provider value={mapEl}>
          <DockContext.Provider value={portrait ? dockEl : null}>
            <PhasmaCut
              scene={scene}
              boxAt={boxAt}
              onRecord={(p) => record(p)}
              onLantern={() => giveItems(["lantern"], true)}
              onDone={() => setPhasmaCut(false)}
            />
          </DockContext.Provider>
        </HostContext.Provider>
      )}
      </div>
      {/* On a tall screen, talk and notes go here, under the map. */}
      <Dock setEl={setDockEl} className="max-w-[960px] rounded-lg" />
      {panel === null && (
        <div className="flex max-w-[960px] flex-col items-center gap-2">
          <p className="text-center text-xs text-white/60">
            Tap the ground to walk. Tap a person to speak to them. Tap a sign or a building to read its note (a little scroll
            floats above notes you have not read). Tap yourself to open your bag and what you carry. Drag the map to look around.
          </p>
          {looking && (
            <button
              type="button"
              onClick={recenter}
              data-ocid="quest.forum.recenter"
              className="rounded-full border border-white/50 px-4 py-1.5 text-sm hover:bg-white/10"
            >
              Back to me
            </button>
          )}
        </div>
      )}
      {flash > 0 && (
        <>
          <style>{"@keyframes jflash{from{opacity:.95}to{opacity:0}}"}</style>
          <div className="pointer-events-none fixed inset-0 z-[70] bg-pink-50" style={{ animation: "jflash 0.9s ease-out forwards" }} />
        </>
      )}
      {eastNote && panel === null && !beach && (
        <p className="max-w-[960px] text-center text-sm text-amber-100" data-ocid="quest.forum.east_note">
          The cobbled road goes on east, towards the sound of the sea. Jerry is home and safe now, so there is nothing to find there.
        </p>
      )}
      {bikeNote && panel === null && !beach && (
        <p className="max-w-[960px] text-center text-sm text-red-200" data-ocid="quest.forum.bike_note">
          Crack! You rode the dual-cycle too far and it has broken. Leave it where it lies, or walk it slowly to Lorimer to be mended.
        </p>
      )}
      {laneNote && panel === null && (
        <p className="max-w-[960px] text-center text-sm text-amber-100" data-ocid="quest.forum.lane_note">
          The lane goes on into the trees to the west. You have no reason to go that way yet.
        </p>
      )}
      {road && (
        <CanyonRoad
          key={roadKey}
          startAtCross={roadAt === "cross"}
          onRead={() => {
            const sc = sceneRef.current;
            if (sc && !sc.read.has("crossroads")) recordQuestProgress({ perks: ["forum-read-crossroads"] }, signedIn);
            sc?.read.add("crossroads");
          }}
          tod={tod}
          hasRope={items.includes("rope")}
          hasChair={items.includes("chair")}
          onDied={() => {
            if (lastLimbo().revive) {
              setRoadAt("east");
              setRoadKey((k) => k + 1);
              setHelperNote("The bus brings you back to where the road begins. You kept everything.");
              return;
            }
            onDied?.();
          }}
          spikesLeft={spikesLeft(owned)}
          onSpikes={(left) => {
            const p = spikesUsedPerk(ownedRef.current, SPIKES_MAX - left);
            if (p) record([p]);
            if (left <= 0) loseItems(["spikes"]);
          }}
          phasmaStep={phasmaStep(owned)}
          onPhasma={(perks) => record(perks)}
          onDoxa={() => giveItems(["doxa"], true)}
          dionysusStep={errandStep(owned, "dionysus")}
          onDionysus={(n) => {
            if (errandStep(ownedRef.current, "dionysus") < n) record([questPerk("dionysus", n)]);
          }}
          onBack={() => backFromRoad()}
          onFound={() => {
            if (errandStep(ownedRef.current, "henrysuso") < 4) {
              record([questPerk("henrysuso", 4)]);
              giveItems(["waifu"]);
            }
            backFromRoad(true);
          }}
          onEdge={() => {
            if (errandStep(owned, "henrysuso") < 2) record([questPerk("henrysuso", 2)]);
          }}
          onBottom={() => {
            // The rope stays behind on the wall; the spikes that were not used stay in the bag.
            loseItems(["rope"]);
            if (errandStep(ownedRef.current, "henrysuso") < 3) record([questPerk("henrysuso", 3)]);
          }}
        />
      )}
      {northNote && panel === null && !hills && (
        <p className="max-w-[960px] text-center text-sm text-amber-100" data-ocid="quest.forum.north_note">
          A rough track climbs north into the hills, where the bears are. You have no reason to go that way yet.
        </p>
      )}
      {robotCtl && panel === null && !road && !beach && !hills && !junction && !maze && (
        <p className="max-w-[960px] rounded-full border border-amber-200/60 bg-black/60 px-3 py-1 text-center text-sm text-amber-100" data-ocid="quest.forum.robot_ctl">
          You control the robot: tap where to send it. Tap yourself to take it back.
        </p>
      )}
      {wakeNote && panel === null && !hills && (
        <p className="max-w-[960px] text-center text-sm text-red-200" data-ocid="quest.forum.wake_note">
          You wake in the ghost town with sore ribs. The bears lost interest in you. You can try the hills again.
        </p>
      )}
      {helperNote && panel === null && !beach && !hills && (
        <p className="max-w-[960px] text-center text-sm text-amber-100" data-ocid="quest.forum.helper_note" onClick={() => setHelperNote("")}>
          {helperNote}
        </p>
      )}
      {junction && !hills && (
        <QuestJunction
          key={junction}
          tod={tod}
          owned={owned}
          from={junction}
          onStep={(id, n) => record([questPerk(id, n)])}
          hillsOpen={errandStep(owned, "utregg") < 3}
          mazesReady
          onTown={() => {
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = NORTH_EXIT.c + 0.5;
              sc.hy = 1.5;
              sc.path = [];
              sc.free = false;
              sc.snapCamera();
            }
            setJunction(null);
          }}
          onHills={() => setHills(true)}
          onArmillaria={() => {
            setJunction(null);
            setMazeIdx(0);
          }}
        />
      )}
      {mazeIdx !== null && (
        <QuestMaze
          key={`${mazeIdx}-${mazeKey}`}
          maze={MAZE_ORDER[mazeIdx]}
          entered={mazeIdx > 0}
          carrying={carried(owned)}
          paused={bagOpen}
          dropRef={mazeDropRef}
          onPickup={(id) => record([pickupPerk(ownedRef.current, id)])}
          onLeave={() => {
            setMazeIdx(null);
            setJunction("armillaria");
          }}
          onCleared={() => {
            if (mazeIdx < MAZE_ORDER.length - 1) setMazeIdx(mazeIdx + 1);
            else {
              setMazeIdx(null);
              setArmillaria(true);
            }
          }}
          onDied={() => {
            if (lastLimbo().revive) {
              setMazeKey((k) => k + 1);
              setHelperNote("The bus brings you back to the start of the maze. You kept everything.");
              return;
            }
            // Everything carried is lost: the bag's contents and any distraction. The spells and the empty bag stay.
            setMazeIdx(null);
            setJunction(null);
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = SPAWN.c + 0.5;
              sc.hy = SPAWN.r + 0.5;
              sc.path = [];
              sc.free = false;
              sc.snapCamera();
            }
            setHelperNote(lastLimbo().keep ? "You wake in the ghost town. You kept everything you carried." : "You wake in the ghost town. Everything you carried is gone. Only your spells and your empty bag are left.");
          }}
        />
      )}
      {armillaria && (
        <QuestArmillaria
          carrying={carried(owned)}
          paused={bagOpen}
          onArrived={() => {
            if (errandStep(ownedRef.current, "webtree") < 3) record([questPerk("webtree", 3)]);
          }}
          onZipline={() => {
            // The ride home is a short film (see QuestZipline); the hero lands at WebTree's shop.
            setArmillaria(false);
            setJunction(null);
            // The hero was left on the road-north tile; move him off it now so the town cannot send him back to the junction.
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = 14.5;
              sc.hy = 20.5;
              sc.path = [];
              sc.free = false;
            }
            setRide(true);
          }}
        />
      )}
      {ride && (
        <QuestZipline
          carrying={carried(owned)}
          onDone={() => {
            setRide(false);
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = 14.5;
              sc.hy = 20.5;
              sc.path = [];
              sc.free = false;
              sc.snapCamera();
            }
            setHelperNote("You ride the zipline home and land at WebTree's shop.");
          }}
        />
      )}
      {hills && (
        <BearHills
          key={hillsKey}
          tod={tod}
          owned={owned}
          onStep={(id, n) => record([questPerk(id, n)])}
          onLeave={() => {
            setHills(false);
            setJunction("hills");
          }}
          onRescued={() => {
            record([questPerk("utregg", 3)]);
            setHills(false);
            setJunction("hills");
          }}
          onDied={() => {
            if (lastLimbo().revive) {
              setHillsKey((k) => k + 1);
              setHelperNote("The bus brings you back to the start of the Bear Hills. You kept everything.");
              return;
            }
            setJunction(null);
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = SPAWN.c + 0.5;
              sc.hy = SPAWN.r + 0.5;
              sc.path = [];
              sc.free = false;
              sc.snapCamera();
            }
            setHills(false);
            setWakeNote(true);
          }}
        />
      )}
      {beach && (
        <FudBeach
          tod={tod}
          onTod={(t) => {
            todManual.current = true;
            setTod(t);
          }}
          hasChair={items.includes("chair")}
          streak={streakOf(owned).n}
          goal={errandStep(owned, "lorimer") >= 2 ? 10 : 3}
          onDusk={(r: DuskResult) => {
            if (r.success) record([duskWonPerk(ownedRef.current)]);
            else {
              const lost = duskLostPerk(ownedRef.current);
              if (lost) record([lost]);
            }
          }}
          onLeave={() => {
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = BEACH_EXIT.c - 0.5;
              sc.hy = BEACH_EXIT.r + 0.5;
              sc.face = -1;
              sc.path = [];
              sc.free = false;
              sc.sitting = false;
              sc.snapCamera();
            }
            setBeach(false);
          }}
        />
      )}
      {cups && (
        <div className="fixed inset-0 z-[60]" data-ocid="quest.forum.cups_overlay">
          <ForumCups perks={owned} onResolve={resolveCups} onClose={() => setCups(false)} />
        </div>
      )}
      {zackRun && (
        <ZackQuest
          tod={tod}
          test={zackTest}
          perks={zackTest ? [...owned, ...POOL.map((sp) => rewardPerk({ kind: "spell", ...sp }))] : owned}
          onDone={() => {
            if (!zackTest) record([ZACK_DONE]);
            leaveRiver();
          }}
          onLeave={leaveRiver}
          onDied={() => {
            setZackRun(false);
            const sc = sceneRef.current;
            if (sc) {
              sc.hx = SPAWN.c + 0.5;
              sc.hy = SPAWN.r + 0.5;
              sc.path = [];
              sc.free = false;
              sc.snapCamera();
            }
            setHelperNote(lastLimbo().keep ? "You wake in the ghost town. You kept everything you carried." : "You wake in the ghost town. Everything you carried is gone. Only your spells and your empty bag are left.");
          }}
        />
      )}
      {zackTestMode && !zackRun && (
        <button
          type="button"
          className="fixed bottom-3 left-3 z-[55] rounded-lg border border-emerald-200/70 bg-black/70 px-3 py-1.5 text-sm text-emerald-100"
          onClick={() => {
            setZackTest(true);
            setZackRun(true);
          }}
          data-ocid="quest.forum.zack_test"
        >
          Test the dive and the crocodile (every spell, nothing saved)
        </button>
      )}
      {eggTest && !eggScene && (
        <button
          type="button"
          className="fixed bottom-3 left-3 z-[55] rounded-lg border border-amber-200/70 bg-black/70 px-3 py-1.5 text-sm text-amber-100"
          onClick={() => setEggScene({ held: heldRef.current ? ITEM_INFO[heldRef.current].name : null, test: true })}
          data-ocid="quest.forum.egg_test"
        >
          Test the egging (nothing is saved)
        </button>
      )}
      {phasma && (
        <QuestPhasma
          mode={phasma}
          owned={owned}
          freed={errandStep(owned, "dionysus") >= 4}
          held={held ?? (jobOn(owned, "henrysuso", "torch") ? "torch" : null)}
          onRecord={(p) => record(p)}
          onCut={() => {
            setPhasma(null);
            setPhasmaCut(true);
          }}
          onClose={(scared) => {
            setPhasma(null);
            // Frightened by the window: the hero jumps back, away from the house.
            if (scared) sceneRef.current?.startRecoil(8.5, 28.5);
          }}
        />
      )}
      {eggScene && (
        <QuestEggScene
          party={eggScene.test ? ["dionysus", "webtree", "lorimer", "zackds", "cow", "spoon", "henrysuso"] : partyOf(owned)}
          heldName={eggScene.held}
          onStash={() => hold(null)}
          onDone={(done) => {
            if (done && !eggScene.test) record(["fe-done"]);
            setEggScene(null);
          }}
        />
      )}
      {duel && (
        <div className="fixed inset-0 z-[60]" data-ocid="quest.forum.duel">
          <ForumDuel npc={duel.npc} tier={duel.tier} perks={duel.perks} onWin={() => endDuel(true)} onLeave={() => endDuel(false)} />
        </div>
      )}
      <span className="sr-only">{NPCS.length} people</span>
      {roadWaifu && road && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 text-white" data-ocid="quest.forum.waifu_road">
          <div className="max-h-[90dvh] w-full max-w-md space-y-2 overflow-y-auto rounded-lg border border-pink-200/50 bg-fuchsia-950 px-4 py-3">
            {(() => {
              const places = (sceneRef.current ? [...sceneRef.current.read] : []).filter((id) => READINGS[id]).map((id) => ({ id, title: READINGS[id].title.split(":")[0] }));
              return places.length === 0 ? (
                <p className="text-sm text-pink-100">"I only remember the places you have read. Read a sign or a building's note in the ghost town, or the signpost at the crossroads, and I will remember it."</p>
              ) : (
                <>
                  <p className="text-sm text-pink-100">"Where shall I take you? I remember every note you have read."</p>
                  <div className="flex flex-wrap gap-2">
                    {places.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setRoadWaifu(false);
                          setRoad(false);
                          teleportTo(p.id);
                        }}
                        data-ocid="quest.forum.waifu_road_go"
                        className="rounded-lg border border-pink-200/50 px-3 py-1.5 text-left text-sm hover:bg-white/10"
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                </>
              );
            })()}
            <button type="button" onClick={() => setRoadWaifu(false)} data-ocid="quest.forum.waifu_road_close" className="rounded-lg border border-white/50 px-3 py-1.5 text-sm hover:bg-white/10">
              Close
            </button>
          </div>
        </div>
      )}
      <BagModal />
    </div>
    </InventoryContext.Provider>
  );
}
