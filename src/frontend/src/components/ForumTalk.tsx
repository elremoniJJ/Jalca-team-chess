import { useEffect, useMemo, useRef, useState } from "react";
import { QUESTIONS, TALKS, type ForumQuestion } from "../lib/quest/forum/dialogue";
import { DUEL_TALK, PROJECTS } from "../lib/quest/forum/duel-talk";
import { GEAR, GEAR_NONE, GEAR_SAY, gearNames, gearOwed } from "../lib/quest/forum/gear";
import { type DuelResult, REWARD_COUNTS, TIER_NAMES, tiersBeaten } from "../lib/quest/forum/duel";
import { READINGS } from "../lib/quest/forum/readings";
import { CUPS_TALK } from "../lib/quest/forum/cups-talk";
import { ERRANDS, errandDone, errandStep, henryPrize } from "../lib/quest/forum/errands";
import { ForumErrand } from "./ForumErrand";
import { ZACK_ON, ZACK_TEXT, zackDone, zackOn } from "../lib/quest/forum/zack";
import { POOL, SCHOOLS, type Reward, answeredPerk, collectionFromPerks, ownsItem, rewardPerk, rollReward } from "../lib/quest/forum/rewards";
import { SPELL_PRICES, coinsLeft } from "../lib/quest/powers";
import type { Npc } from "../lib/quest/forum/world";
import {
  EGG_EXTRA, EGG_NAMES, HENN_PLAN, NEED_NIGHTMARISH, READY_ASK, REMARK_ONLY, RESPECT, RESPECT_CHOICES, RESPECT_REPLY,
  allJoined, eggDone, eggInPerk, eggOkPerk, joinPerks, eggOn, inParty, isRecruit, missingNames,
} from "../lib/quest/forum/egg";

interface ForumTalkProps {
  npc: Npc;
  /** True the first time the player speaks to this person. */
  first: boolean;
  /** Signs read since the last wrong answer on them (this visit). */
  readNow: Set<string>;
  /** Questions already won this visit. */
  won: Set<string>;
  /** Perks the player already owns (spells, shields and games won). */
  owned: string[];
  onReward: (r: Reward, npcId: string) => void;
  /** A spell bought with Yoxa coins. */
  onBuy: (r: Reward, price: number) => void;
  /** Sit down at Tmin's table for the cups and ball game. */
  onCups: () => void;
  /** A step of the person's errand has been reached. */
  onStep: (npcId: string, step: number) => void;
  /** The person's errand gave the player an item (Henry's chair or Waifu). */
  onItem: (npcId: string, item: string) => void;
  /** What the player carries, and how the bag changes (the errand hands out and takes back things). */
  bag: string[];
  onGive: (items: string[]) => void;
  onTake: (items: string[]) => void;
  onKit: () => void;
  /** Lorimer mends the player's dual-cycle. */
  onMend?: () => void;
  /** Play a game of Nightmarish chess for the gift that is still missing. */
  onPlayPrize: (prize: string) => void;
  /** The talk opens straight on the errand (the hero has just come back with the Waifu). */
  opening?: boolean;
  /** Start a game of spell chess at this tier (0 Easy .. 3 Nightmarish). */
  onPlay: (tier: number) => void;
  /** How the last game ended, so the talk can go on from there. */
  result: DuelResult | null;
  /** Henn's egging quest moves on: perks to keep (started, respect given, joined the party). */
  onEgg: (perks: string[]) => void;
  /** Henn leads everyone to the mansion (the egging scene starts). */
  onEggMarch: () => void;
  /** ZackDS's hook: the player jumps into the river. */
  onZack: () => void;
  onClose: () => void;
}

type View =
  | { t: "eggplan"; step: number }
  | { t: "zackhook"; step: number }
  | { t: "eggrecruit" }
  | { t: "eggreply"; kind: "later" | "join" }
  | { t: "eggready" }
  | { t: "egghenn" }
  | { t: "menu" }
  | { t: "gear"; got: boolean }
  | { t: "ask"; q: ForumQuestion; order: number[] }
  | { t: "right"; reward: Reward | null; had: boolean }
  | { t: "wrong"; q: ForumQuestion }
  | { t: "offer"; tier: number }
  | { t: "notnow" }
  | { t: "afterwin"; tier: number; rewards: Reward[]; fresh: boolean[] }
  | { t: "quest"; refused: boolean }
  | { t: "questmore" }
  | { t: "prizewin"; prize: string }
  | { t: "prizelost"; prize: string }
  | { t: "projoffer" }
  | { t: "projects" }
  | { t: "shop"; said?: string };

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const btnQuiet = "rounded-md border border-white/25 px-2.5 py-1 text-xs text-white/60 hover:bg-white/10";
const btn = "rounded-lg border border-white/50 px-3 py-1.5 text-sm hover:bg-white/10";
const btnGold = "rounded-lg border border-amber-200/60 px-3 py-1.5 text-sm hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";
const note = "rounded-lg border border-amber-200/50 bg-amber-100/10 px-3 py-2 text-sm text-amber-100";

const rewardText = (r: Reward) => (r.kind === "spell" ? `${r.name} (${r.school} · ${r.level})` : `Subao Ve shield, power ${r.power}`);

/**
 * Talking to one of the eight people: their greeting and question, the prize for a right answer, the
 * offer of a game of spell chess and its rematches, then the small errand and their projects.
 */
export function ForumTalk({ npc, first, readNow, won, owned, onReward, onBuy, onCups, onStep, onItem, bag, onGive, onTake, onKit, onMend, onPlayPrize, opening, onPlay, result, onEgg, onEggMarch, onZack, onClose }: ForumTalkProps) {
  const talk = TALKS[npc.id];
  const duel = DUEL_TALK[npc.id];
  const [view, setView] = useState<View>(opening && ERRANDS[npc.id] ? { t: "questmore" } : { t: "menu" });
  const [, bump] = useState(0);
  const qs = useMemo(() => QUESTIONS.filter((q) => q.npc === npc.id), [npc.id]);
  // Each person asks their special question once. After it is answered right (perk fa-<id>, or a game already
  // played in an older save) it is never asked again, and only then do the games and the person's own quest open.
  const beaten = tiersBeaten(owned, npc.id);
  const questionDone = owned.includes(answeredPerk(npc.id)) || beaten >= 1;
  const current = questionDone ? undefined : qs.find((q) => !won.has(q.id));
  const chatLine = useMemo(() => (talk.chat ? talk.chat[Math.floor(Math.random() * talk.chat.length)] : ""), [talk]);
  const col = collectionFromPerks(owned);
  const haveSpell = col.spells.length + col.shields.length > 0;
  // The people only play spell chess with someone who has answered their question correctly.
  const answered = qs.length === 0 || owned.includes(answeredPerk(npc.id)) || beaten >= 1;
  const projects = PROJECTS[npc.id] ?? [];
  // The egging quest (Henn's plan) and the people who only talk.
  const talkOnly = REMARK_ONLY.has(npc.id);
  const eggStarted = eggOn(owned);
  const hennReady = npc.id === "henn" && owned.includes(answeredPerk("henn"));
  const recruit = isRecruit(npc.id) ? npc.id : null;

  // Carry on from a game that has just ended.
  const lastKey = useRef(0);
  useEffect(() => {
    if (!result || result.npcId !== npc.id || result.key === lastKey.current) return;
    lastKey.current = result.key;
    if (result.prize) {
      setView(result.won ? { t: "prizewin", prize: result.prize } : { t: "prizelost", prize: result.prize });
      return;
    }
    setView(result.won ? { t: "afterwin", tier: result.tier, rewards: result.rewards, fresh: result.fresh } : { t: "offer", tier: result.tier });
  }, [result, npc.id]);

  const answer = (q: ForumQuestion, picked: number) => {
    if (picked === q.answer) {
      won.add(q.id);
      const reward = rollReward(npc.id);
      const had = reward ? ownsItem(owned, rewardPerk(reward)) : false;
      if (reward) onReward(reward, npc.id);
      setView({ t: "right", reward, had });
    } else {
      // The question stays locked until the player has read the sign again.
      readNow.delete(q.sign);
      bump((n) => n + 1);
      setView({ t: "wrong", q });
    }
  };

  const signTitle = (id: string) => READINGS[id]?.title.split(":")[0] ?? "sign";
  const ready = current ? readNow.has(current.sign) : false;
  const decline = (tier: number) => setView(tier === 0 ? { t: "notnow" } : { t: "quest", refused: true });

  /** The offer of the game at this tier, with Play and Not now. */
  const offer = (tier: number, playLabel: string) => (
    <>
      <p className="text-sm leading-relaxed">{duel.offer[tier]}</p>
      <p className="text-xs text-white/60">
        {TIER_NAMES[tier]} game: win it and take {REWARD_COUNTS[tier]} spells.
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" onClick={() => onPlay(tier)} data-ocid="quest.forum.play" className={btnGold}>
          {playLabel}
        </button>
        <button type="button" onClick={() => decline(tier)} data-ocid="quest.forum.notnow" className={btn}>
          {tier === 0 ? "Not now" : "No more games"}
        </button>
      </div>
    </>
  );

  const questBlock = (refused: boolean) =>
    errandDone(owned, npc.id) && npc.id !== "henrysuso" ? null : (
    <>
      {refused && <p className="text-sm leading-relaxed text-white/80">{duel.refuse}</p>}
      <p className="text-sm leading-relaxed">
        {npc.id === "henrysuso" && errandStep(owned, npc.id) >= 4
          ? "Before you go: about the Waifu, and what I owe you. Shall we talk?"
          : errandStep(owned, npc.id) >= 1
            ? "Before you go: how is my errand coming along? Do you need anything?"
            : duel.quest}
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" onClick={() => setView(npc.id === "zackds" && !zackDone(owned) ? { t: "zackhook", step: zackOn(owned) ? 3 : 0 } : { t: "questmore" })} data-ocid="quest.forum.quest_more" className={btnGold}>
          Tell me about it
        </button>
        <button type="button" onClick={() => setView({ t: "projoffer" })} data-ocid="quest.forum.quest_no" className={btn}>
          Not now
        </button>
      </div>
    </>
  );

  return (
    <div className="space-y-2" data-ocid="quest.forum.talk">
      <p className="text-sm font-medium text-amber-100">
        {npc.name} <span className="text-xs font-normal text-white/60">{npc.role}</span>
      </p>

      {view.t === "menu" && (
        <>
          <p className="text-sm leading-relaxed">{first ? talk.meet : talk.greet}</p>
          {qs.length === 0 && <p className="text-sm leading-relaxed text-white/80">{chatLine}</p>}
          {EGG_EXTRA[npc.id] && (npc.id === "henn" ? !hennReady : !talkOnly || eggStarted) && <p className="text-sm leading-relaxed text-white/80">{EGG_EXTRA[npc.id]}</p>}
          {hennReady && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setView(!eggStarted ? { t: "eggplan", step: 0 } : { t: "egghenn" })}
                data-ocid="quest.forum.egg_henn"
                className={btnGold}
              >
                {eggStarted ? "About the egging" : "What are you watching for?"}
              </button>
            </div>
          )}
          {npc.id === "zackds" && beaten >= 1 && zackDone(owned) && <p className="text-sm leading-relaxed text-amber-100">{ZACK_TEXT.after}</p>}
          {npc.id === "zackds" && beaten >= 1 && !zackDone(owned) && (
            <div className="pt-1">
              <button type="button" onClick={() => setView({ t: "zackhook", step: zackOn(owned) ? 3 : 0 })} data-ocid="quest.forum.zack_hook" className={btnGold}>
                Anything I can do for you?
              </button>
            </div>
          )}
          {recruit && eggStarted && inParty(owned, recruit) && (
            <p className="text-sm leading-relaxed text-amber-100">I am with you, hero. Lead on.</p>
          )}
          {recruit && eggStarted && !inParty(owned, recruit) && beaten < 4 && (
            <p className="text-sm leading-relaxed text-amber-100">{NEED_NIGHTMARISH[recruit]}</p>
          )}
          {recruit && eggStarted && !inParty(owned, recruit) && beaten >= 4 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setView(owned.includes(eggOkPerk(recruit)) ? { t: "eggready" } : { t: "eggrecruit" })}
                data-ocid="quest.forum.egg_recruit"
                className={btnGold}
              >
                {owned.includes(eggOkPerk(recruit)) ? "Ready to join?" : "About Henn's plan"}
              </button>
            </div>
          )}
          {current && (
            <>
              <p className="text-sm leading-relaxed text-amber-100">{talk.hints[current.id]}</p>
              {!ready && (
                <p className="text-xs text-white/60">
                  Read the sign first: tap {signTitle(current.sign).toLowerCase()} on the map. Then come back to me.
                </p>
              )}
              <button
                type="button"
                disabled={!ready}
                onClick={() => setView({ t: "ask", q: current, order: shuffled(current.options.length) })}
                data-ocid="quest.forum.ask"
                className={btnGold}
              >
                Answer {npc.name}'s question
              </button>
            </>
          )}
          {npc.id === "tmin" && haveSpell && (
            <div className="space-y-1 pt-1">
              <p className="text-sm leading-relaxed text-amber-100">{CUPS_TALK.offer}</p>
              <button type="button" onClick={onCups} data-ocid="quest.forum.cups" className={btnGold}>
                Cups and ball
              </button>
            </div>
          )}
          {!talkOnly && ((answered && beaten < 4) || beaten >= 1) ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {answered && beaten < 4 && (
                <button type="button" onClick={() => setView({ t: "offer", tier: beaten })} data-ocid="quest.forum.chess" className={btnGold}>
                  {beaten === 0 ? "Spell chess" : `Spell chess: ${TIER_NAMES[beaten]}`}
                </button>
              )}
              {beaten >= 1 && !(errandDone(owned, npc.id) && npc.id !== "henrysuso") && (
                <button
                  type="button"
                  onClick={() => setView(npc.id === "webtree" ? { t: "questmore" } : { t: "quest", refused: false })}
                  data-ocid="quest.forum.errand"
                  className={btn}
                >
                  {npc.id === "webtree"
                    ? errandStep(owned, npc.id) >= 1
                      ? "About my journey"
                      : "Can I confide in you?"
                    : "About that errand"}
                </button>
              )}
              {beaten >= 4 && GEAR[npc.id] && gearOwed(owned, npc.id).length > 0 && (
                <button type="button" onClick={() => setView({ t: "gear", got: false })} data-ocid="quest.forum.gear" className={btn}>
                  {npc.id === "dionysus" ? "Can I have my Orc horn again?" : "I lost some of your things."}
                </button>
              )}
              {beaten >= 1 && (
                <button type="button" onClick={() => setView({ t: "projoffer" })} data-ocid="quest.forum.projects" className={btn}>
                  What are you working on?
                </button>
              )}
            </div>
          ) : null}
          {coinsLeft(owned) > 0 && SCHOOLS[npc.id] && (
            <div className="pt-1">
              <button type="button" onClick={() => setView({ t: "shop" })} data-ocid="quest.forum.shop" className={btnGold}>
                Buy a spell with Yoxa coins
              </button>
            </div>
          )}
        </>
      )}

      {view.t === "eggplan" && (
        <>
          <p className="text-sm leading-relaxed">{[HENN_PLAN.intro, HENN_PLAN.idea, HENN_PLAN.how][view.step]}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {view.step < 2 ? (
              <button type="button" onClick={() => setView({ t: "eggplan", step: view.step + 1 })} data-ocid="quest.forum.egg_next" className={btnGold}>
                {["What idea?", "Will the others help?"][view.step]}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onEgg(["fe-on"]);
                  setView({ t: "menu" });
                }}
                data-ocid="quest.forum.egg_accept"
                className={btnGold}
              >
                Count me in
              </button>
            )}
            <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.egg_later" className={btn}>
              Not now
            </button>
          </div>
        </>
      )}

      {view.t === "zackhook" && (
        <>
          <p className="text-sm leading-relaxed">{view.step === 0 ? ZACK_TEXT.swim : view.step === 1 ? ZACK_TEXT.never : view.step === 3 ? ZACK_TEXT.waiting : ZACK_TEXT.ask}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {view.step === 0 && (
              <>
                <button type="button" onClick={() => setView({ t: "zackhook", step: 2 })} data-ocid="quest.forum.zack_swim_yes" className={btnGold}>
                  {ZACK_TEXT.swimYes}
                </button>
                <button type="button" onClick={() => setView({ t: "zackhook", step: 1 })} data-ocid="quest.forum.zack_swim_no" className={btn}>
                  {ZACK_TEXT.swimNo}
                </button>
              </>
            )}
            {view.step === 2 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onEgg([ZACK_ON]);
                    onZack();
                  }}
                  data-ocid="quest.forum.zack_yes"
                  className={btnGold}
                >
                  {ZACK_TEXT.yes}
                </button>
                <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.zack_no" className={btn}>
                  {ZACK_TEXT.no}
                </button>
              </>
            )}
            {(view.step === 1 || view.step === 3) && (
              <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.zack_back" className={btn}>
                Back
              </button>
            )}
          </div>
        </>
      )}

      {view.t === "egghenn" && (
        <>
          <p className="text-sm leading-relaxed">{eggDone(owned) ? HENN_PLAN.after : allJoined(owned) ? HENN_PLAN.ready : HENN_PLAN.waiting(missingNames(owned))}</p>
          {allJoined(owned) && !eggDone(owned) && (
            <button type="button" onClick={onEggMarch} data-ocid="quest.forum.egg_march" className={btnGold}>
              Let's go!
            </button>
          )}
          <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.egg_henn_back" className={btn}>
            Back
          </button>
        </>
      )}

      {view.t === "eggrecruit" && recruit && (
        <>
          <p className="text-sm leading-relaxed">{RESPECT[recruit]}</p>
          <div className="grid gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onEgg([eggOkPerk(recruit)]);
                setView({ t: "eggreply", kind: "later" });
              }}
              data-ocid="quest.forum.egg_later_choice"
              className={btnGold}
            >
              {RESPECT_CHOICES.later}
            </button>
            <button
              type="button"
              onClick={() => {
                onEgg([eggOkPerk(recruit), ...joinPerks(owned, recruit)]);
                setView({ t: "eggreply", kind: "join" });
              }}
              data-ocid="quest.forum.egg_join"
              className={btnGold}
            >
              {RESPECT_CHOICES.join}
            </button>
          </div>
        </>
      )}

      {view.t === "eggready" && recruit && (
        <>
          <p className="text-sm leading-relaxed">{READY_ASK[recruit]}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onEgg(joinPerks(owned, recruit));
                setView({ t: "eggreply", kind: "join" });
              }}
              data-ocid="quest.forum.egg_ready_join"
              className={btnGold}
            >
              Yes, come with me
            </button>
            <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.egg_not_yet" className={btn}>
              Not yet
            </button>
          </div>
        </>
      )}

      {view.t === "eggreply" && recruit && (
        <>
          <p className="text-sm leading-relaxed">{RESPECT_REPLY[view.kind][recruit]}</p>
          {view.kind === "join" && (
            <p className="text-xs text-white/60">{EGG_NAMES[recruit]} joins your party{allJoined([...owned, ...joinPerks(owned, recruit)]) ? ". That is everyone! Go back to Henn." : "."}</p>
          )}
          <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.egg_reply_ok" className={btn}>
            Back
          </button>
        </>
      )}

      {view.t === "shop" && (
        <>
          <p className="text-sm leading-relaxed">
            {view.said ?? "I see you carry a heavy purse. Then we can do business. A spell for coin: the better the spell, the heavier the price."}
          </p>
          <p className="text-xs text-white/60" data-ocid="quest.forum.coins">
            You have {coinsLeft(owned)} Yoxa coins.
          </p>
          <div className="grid gap-2">
            {SPELL_PRICES.map(({ level, price }) => {
              const pool = POOL.filter((sp) => SCHOOLS[npc.id]?.includes(sp.school) && sp.level === level);
              const fresh = pool.filter((sp) => !ownsItem(owned, rewardPerk({ kind: "spell", ...sp })));
              const off = coinsLeft(owned) < price || fresh.length === 0;
              return (
                <button
                  key={level}
                  type="button"
                  disabled={off}
                  onClick={() => {
                    const pick = fresh[Math.floor(Math.random() * fresh.length)];
                    onBuy({ kind: "spell", ...pick }, price);
                    setView({ t: "shop", said: `A fine choice. Here: ${pick.name} (${pick.school} · ${pick.level}). It is yours.` });
                  }}
                  data-ocid="quest.forum.buy"
                  className="flex items-center justify-between rounded-lg border border-white/40 px-3 py-1.5 text-left text-sm hover:bg-white/10 disabled:opacity-40"
                >
                  <span>{level} spell</span>
                  <span className="text-amber-200">{fresh.length === 0 ? "none I can sell you" : `${price} coins`}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.shop_back" className={btn}>
            Back
          </button>
        </>
      )}

      {view.t === "ask" && (
        <>
          <p className="text-sm leading-relaxed">{view.q.prompt}</p>
          <div className="grid gap-2">
            {view.order.map((i) => (
              <button
                key={view.q.options[i]}
                type="button"
                onClick={() => answer(view.q, i)}
                data-ocid="quest.forum.option"
                className="rounded-lg border border-white/40 px-3 py-1.5 text-left text-sm hover:bg-white/10"
              >
                {view.q.options[i]}
              </button>
            ))}
          </div>
        </>
      )}

      {view.t === "right" && (
        <>
          <p className="text-sm leading-relaxed">{talk.right}</p>
          {view.reward?.kind === "spell" && (
            <p className={note}>
              You win the spell {view.reward.name} ({view.reward.school} · {view.reward.level}).
              {view.had ? " It was already in your collection." : " It is added to your collection."}
            </p>
          )}
          {view.reward?.kind === "shield" && (
            <p className={note}>
              You win a Subao Ve shield of power {view.reward.power}.
              {view.had ? " You already had one of that power." : " It is added to your collection."}
            </p>
          )}
          {view.reward && beaten < 4 && offer(beaten, "Play spell chess")}
        </>
      )}

      {view.t === "wrong" && (
        <>
          <p className="text-sm leading-relaxed">{talk.wrong}</p>
          <p className="text-xs text-amber-100">
            Go and read the {signTitle(view.q.sign).toLowerCase()} again. Then come back and I will ask once more.
          </p>
        </>
      )}

      {view.t === "offer" && offer(view.tier, view.tier === 0 ? "Play spell chess" : "Play the rematch")}

      {view.t === "notnow" && <p className="text-sm leading-relaxed">{duel.notNow}</p>}

      {view.t === "gear" &&
        (() => {
          const owed = gearOwed(owned, npc.id);
          return (
            <>
              <p className="text-sm leading-relaxed" data-ocid="quest.forum.gear_say">
                {view.got || owed.length === 0 ? (view.got ? "There you are." : GEAR_NONE[npc.id]) : GEAR_SAY[npc.id](owed)}
              </p>
              {!view.got && owed.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onGive(owed);
                    setView({ t: "gear", got: true });
                  }}
                  data-ocid="quest.forum.gear_take"
                  className={btnGold}
                >
                  Take {gearNames(owed)}
                </button>
              )}
            </>
          );
        })()}

      {view.t === "afterwin" && (
        <>
          <p className="text-sm leading-relaxed">{duel.win[view.tier]}</p>
          <div className={note}>
            <p>You beat {npc.name} at {TIER_NAMES[view.tier]} and win {view.rewards.length} spells:</p>
            <ul className="mt-1 list-disc pl-5 text-xs text-amber-50/90">
              {view.rewards.map((r, i) => (
                <li key={`${rewardText(r)}-${i}`}>
                  {rewardText(r)}
                  {view.fresh[i] === false && <span className="text-white/50"> (you already had this)</span>}
                </li>
              ))}
            </ul>
          </div>
          {view.tier < 3 ? offer(view.tier + 1, "Play the rematch") : questBlock(false)}
        </>
      )}

      {view.t === "quest" && questBlock(view.refused)}

      {view.t === "questmore" &&
        (ERRANDS[npc.id] ? (
          <ForumErrand
            errand={ERRANDS[npc.id]}
            step={errandStep(owned, npc.id)}
            owned={owned}
            onStep={(n) => onStep(npc.id, n)}
            onItem={(item) => onItem(npc.id, item)}
            bag={bag}
            onGive={onGive}
            onTake={onTake}
            onKit={onKit}
            onMend={onMend}
            onPlay={() => {
              const prize = npc.id === "henrysuso" ? henryPrize(owned) : null;
              if (prize) onPlayPrize(prize);
            }}
          />
        ) : (
          <p className="text-sm leading-relaxed">{duel.questMore}</p>
        ))}

      {view.t === "prizewin" && (
        <>
          <p className="text-sm leading-relaxed">
            Well, I will be. A gentleman knows when he has been beaten, and by a better player, at that. Take it, with my compliments.
          </p>
          <p className={note}>
            {view.prize === "chair"
              ? "Henry gives you the folding chair as well. Open your bag to sit down anywhere. While you sit, the time-of-day button at the top works."
              : "The Waifu is yours as well. A button under the map asks her to teleport you to any sign you have read."}
          </p>
        </>
      )}

      {view.t === "prizelost" && (
        <>
          <p className="text-sm leading-relaxed">Ha! Not yet, my friend, not yet. The offer stands. Come back whenever you feel brave.</p>
          <button type="button" onClick={() => onPlayPrize(view.prize)} data-ocid="quest.forum.prize_again" className={btnGold}>
            Play again
          </button>
        </>
      )}

      {view.t === "projoffer" && (
        <>
          <p className="text-sm leading-relaxed">{duel.projects}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={() => setView({ t: "projects" })} data-ocid="quest.forum.projects_yes" className={btnGold}>
              Show me
            </button>
            <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.projects_no" className={btn}>
              No thanks
            </button>
          </div>
        </>
      )}

      {view.t === "projects" && (
        <>
          <p className="text-sm leading-relaxed">{projects.length > 0 ? duel.showing : duel.none}</p>
          {projects.length > 0 && (
            <ul className="space-y-1">
              {projects.map((p) => (
                <li key={p.url}>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-ocid="quest.forum.project_link"
                    className="text-sm text-sky-300 underline underline-offset-2"
                  >
                    {p.title}
                  </a>
                  {p.blurb && <span className="block text-xs text-white/60">{p.blurb}</span>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        {view.t !== "menu" && view.t !== "ask" && (
          <button type="button" onClick={() => setView({ t: "menu" })} data-ocid="quest.forum.next" className={btnQuiet}>
            Change topic
          </button>
        )}
        <button type="button" onClick={onClose} data-ocid="quest.forum.talk_close" className={btnQuiet}>
          Walk on
        </button>
      </div>
    </div>
  );
}
