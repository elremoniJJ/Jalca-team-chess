import { Compass, Eye, LogIn, Swords } from "lucide-react";
import type { ReactNode } from "react";
import { SPRITES, SPRITE_SETS, writeChosenSprite } from "../../lib/sprites";
import type { Tod } from "../../lib/login-scene";
import { type HeroGender, writeHeroGender } from "../../lib/quest/hero-gender";
import { HeroPortrait } from "../HeroPortrait";
import { Sprite } from "../Sprite";
import { Door } from "./LoginArt";

const FANCY = "[font-family:Cinzel,'Palatino_Linotype',Palatino,Georgia,serif]";
const PANEL = "w-[330px] max-w-[92vw] rounded-2xl border border-[#556b3a] bg-[rgba(18,22,16,.86)] p-4 text-[#e6ead8] backdrop-blur-[2px]";
const BTN =
  `${FANCY} tracking-wide flex w-full items-center justify-center gap-2 rounded-xl bg-[#6b8f3a] px-4 py-3 text-center text-[15px] font-bold text-white transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#e8c86a] disabled:cursor-not-allowed disabled:opacity-50`;
const BTN_GHOST =
  `${FANCY} tracking-wide flex w-full items-center justify-center gap-2 rounded-xl border border-[#4a5a3a] bg-[#1d231a] px-4 py-2.5 text-center text-sm font-medium text-[#e6ead8] transition hover:bg-[#262e22] focus:outline-none focus:ring-2 focus:ring-[#e8c86a] disabled:cursor-not-allowed disabled:opacity-50`;
const SMALL = `${FANCY} text-[11px] font-semibold uppercase tracking-[.15em] text-[#c8a24a] text-center`;
const DOOR = "h-[200px] w-[min(290px,78vw)] md:h-[260px] md:w-[290px]";

const Err = ({ children, ocid }: { children: ReactNode; ocid: string }) => (
  <p role="alert" data-ocid={ocid} className="mt-3 rounded-lg border border-red-400/40 bg-red-950/70 px-3 py-2 text-sm text-red-200">
    {children}
  </p>
);

const BackLink = ({ onBack }: { onBack: () => void }) => (
  <button type="button" onClick={onBack} data-ocid="login.back" className="mt-3 w-full text-center text-sm text-[#a9b79a] underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-[#e8c86a]">
    ◂ Back
  </button>
);

/** The Tour guide switch, shown on the front page and on both character-choice pages. */
export function GuideToggle({ showGuide, onToggle }: { showGuide: boolean; onToggle: () => void }) {
  return (
      <div className="flex w-[260px] items-center justify-between gap-3 rounded-xl border border-[#4a5a3a] bg-[rgba(18,22,16,.86)] px-3 py-2.5 text-[#e6ead8]">
        <span id="show-guide-label" className={`${FANCY} text-sm font-medium`}>
          Tour guide
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={showGuide}
          aria-labelledby="show-guide-label"
          onClick={onToggle}
          data-ocid="login.guide_toggle"
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c86a] ${showGuide ? "bg-[#6b8f3a]" : "bg-[#3a4630]"}`}
        >
          <span aria-hidden="true" className={`size-4 rounded-full bg-white shadow-sm transition ${showGuide ? "translate-x-4" : "translate-x-0.5"}`} />
        </button>
      </div>
  );
}

/** Page 1: two doors. Quest on one side; the Battle arena, and spectating it, on the other. */
export function FrontPage(p: {
  tod: Tod;
  onQuest: () => void;
  onBattle: () => void;
  onSpectate: () => void;
  busy: boolean;
  loading: boolean;
  spectating: boolean;
  showGuide: boolean;
  onToggleGuide: () => void;
  error: string | null;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex flex-col items-center gap-10 md:flex-row md:items-start md:justify-center">
        <Door side="quest" tod={p.tod} icon="♛" className={DOOR}>
          <div className={`${PANEL} mt-5`} data-ocid="login.quest_row">
            <div className={`${SMALL} mb-2`}>Adventure · single player</div>
            <button type="button" onClick={p.onQuest} disabled={p.busy} data-ocid="login.play_quest_button" className={BTN}>
              <Compass className="size-4" aria-hidden="true" />
              Play Quest
            </button>
          </div>
        </Door>
        <Door side="battle" tod={p.tod} icon="♞" className={DOOR}>
          <div className={`${PANEL} mt-5`} data-ocid="login.entry_buttons">
            <div className={`${SMALL} mb-2`}>Live spell chess</div>
            <button type="button" onClick={p.onBattle} disabled={p.busy} data-ocid="login.play_battle_button" className={BTN}>
              <Swords className="size-4 shrink-0" aria-hidden="true" />
              {p.loading ? "Joining…" : "Play Battle arena"}
            </button>
            <button type="button" onClick={p.onSpectate} disabled={p.busy} data-ocid="login.spectate_button" className={`${BTN_GHOST} mt-2`}>
              <Sprite id="ghost" scale={1} />
              <Eye className="size-4 shrink-0" aria-hidden="true" />
              {p.spectating ? "Entering…" : "Spectate the Battle arena"}
            </button>
          </div>
        </Door>
      </div>
      {p.error && <Err ocid="login.error_state">{p.error}</Err>}
      <GuideToggle showGuide={p.showGuide} onToggle={p.onToggleGuide} />
    </div>
  );
}

/** Page 2 (Battle): your name and your champion. */
export function BattleSetupPage(p: {
  tod: Tod;
  username: string;
  setUsername: (v: string) => void;
  sprite: string;
  setSprite: (id: string) => void;
  spriteSet: string;
  setSpriteSet: (id: string) => void;
  onContinue: () => void;
  onBack: () => void;
  error: string | null;
  showGuide: boolean;
  onToggleGuide: () => void;
}) {
  const group = SPRITE_SETS.find((g) => g.id === p.spriteSet) ?? SPRITE_SETS[0];
  return (
    <div className="flex w-full flex-col items-center gap-5 md:flex-row md:items-start md:justify-center md:gap-10">
      <div className="flex flex-col items-center">
        <div className="z-10 -mb-3 w-[240px] rounded-xl border border-[#6a5a3a] bg-[rgba(58,40,20,.94)] p-3">
          <label htmlFor="username" className="block text-center [font-family:Cinzel,Georgia,serif] text-[13px] text-[#d8c8a0]">
            Your name, traveller
          </label>
          <input
            id="username"
            type="text"
            value={p.username}
            onChange={(e) => p.setUsername(e.target.value)}
            placeholder="Enter username"
            autoComplete="off"
            maxLength={24}
            aria-label="Username"
            data-ocid="login.input"
            className="mt-1.5 w-full rounded-lg border border-[#6a5a3a] bg-[#1a140c] px-3 py-2 text-center text-[#f0e4c0] placeholder:text-[#8a7a5a] focus:outline-none focus:ring-2 focus:ring-[#e8c86a]"
            onKeyDown={(e) => {
              if (e.key === "Enter") p.onContinue();
            }}
          />
        </div>
        <Door side="battle" tod={p.tod} icon="♞" className={DOOR} />
      </div>
      <div className={`${PANEL} md:mt-6`} data-ocid="login.sprite_picker">
        <div className={`${SMALL} mb-2`}>Choose your champion</div>
        <div className="mb-3 flex flex-wrap justify-center gap-1.5">
          {SPRITE_SETS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => p.setSpriteSet(g.id)}
              aria-pressed={p.spriteSet === g.id}
              data-ocid={`login.sprite_set.${g.id}`}
              className={`rounded-md border px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c86a] ${p.spriteSet === g.id ? "border-[#e8c86a] text-[#f3d98a]" : "border-[#3a4630] text-[#9aa88a]"}`}
            >
              {g.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {group.ids.map((id) => {
            const on = p.sprite === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  p.setSprite(id);
                  writeChosenSprite(id);
                }}
                aria-pressed={on}
                aria-label={SPRITES[id].name}
                title={SPRITES[id].name}
                data-ocid={`login.sprite.${id}`}
                className="flex flex-col items-center rounded-lg border-2 px-1 pb-0.5 pt-0.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c86a]"
                style={{
                  borderColor: on ? "#ffe08a" : "#3a4630",
                  background: on ? "#4a4216" : "#10140d",
                  boxShadow: on ? "0 0 0 2px rgba(232,200,106,.4), 0 0 18px 6px rgba(232,184,58,.8), inset 0 0 12px rgba(232,184,58,.5)" : "none",
                }}
              >
                <Sprite id={id} scale={2} stale={!on} />
                <span className="text-[9px] text-[#a9b79a]">{SPRITES[id].name}</span>
              </button>
            );
          })}
        </div>
        {p.error && <Err ocid="login.error_state">{p.error}</Err>}
        <div className="mt-4 flex justify-center">
          <GuideToggle showGuide={p.showGuide} onToggle={p.onToggleGuide} />
        </div>
        <button type="button" onClick={p.onContinue} data-ocid="login.continue_button" className={`${BTN} mt-3`}>
          Continue ▸
        </button>
        <BackLink onBack={p.onBack} />
      </div>
    </div>
  );
}

/** Page 2 (Quest): which hero walks the road. */
export function QuestHeroPage(p: { tod: Tod; heroGender: HeroGender; setHeroGender: (g: HeroGender) => void; onContinue: () => void; onBack: () => void; showGuide: boolean; onToggleGuide: () => void }) {
  return (
    <div className="flex w-full flex-col items-center gap-5 md:flex-row md:items-start md:justify-center md:gap-10">
      <Door side="quest" tod={p.tod} icon="♛" className={DOOR} />
      <div className={`${PANEL} md:mt-6`}>
        <div className={`${SMALL} mb-3`}>Who walks the road?</div>
        <div className="flex gap-3" role="group" aria-label="Quest hero" data-ocid="login.quest_hero">
          {(["male", "female"] as HeroGender[]).map((g) => {
            const on = p.heroGender === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => {
                  p.setHeroGender(g);
                  writeHeroGender(g);
                }}
                aria-pressed={on}
                aria-label={g === "male" ? "Male hero" : "Female hero"}
                data-ocid={`login.quest_hero.${g}`}
                className="flex flex-1 flex-col items-center rounded-xl border-2 px-2 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c86a]"
                style={{
                  borderColor: on ? "#ffe08a" : "#3a4630",
                  background: on ? "#4a4216" : "#10140d",
                  boxShadow: on ? "0 0 0 2px rgba(232,200,106,.4), 0 0 26px 8px rgba(232,184,58,.8), inset 0 0 18px rgba(232,184,58,.5)" : "none",
                }}
              >
                <HeroPortrait female={g === "female"} scale={4} />
                <span className={`mt-1 [font-family:Cinzel,Georgia,serif] text-base ${on ? "text-[#f3d98a]" : "text-[#9aa88a]"}`}>{g === "male" ? "Male" : "Female"}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex justify-center">
          <GuideToggle showGuide={p.showGuide} onToggle={p.onToggleGuide} />
        </div>
        <button type="button" onClick={p.onContinue} data-ocid="login.continue_button" className={`${BTN} mt-3`}>
          Continue ▸
        </button>
        <BackLink onBack={p.onBack} />
      </div>
    </div>
  );
}

/** Page 3: guest or Internet Identity, for Battle (unranked or ranked) and for Quest (forgotten or remembered). */
export function IdentityPage(p: {
  kind: "battle" | "quest";
  tod: Tod;
  onGuest: () => void;
  onIdentity: () => void;
  onBack: () => void;
  busy: boolean;
  signingIn: boolean;
  error: string | null;
  loginError: string | null;
}) {
  const battle = p.kind === "battle";
  const T = battle
    ? [
        ["Unranked Guest", "Wins do not count for the competition or the prize.", "Continue as guest"],
        ["Ranked Internet Identity", "Your wins count for the competition and the prize.", "Internet Identity (ranked)"],
      ]
    : [
        ["Forgotten Guest", "Your progress stays in this browser only.", "Continue as guest"],
        ["Remembered Internet Identity", "Your progress is saved to your account.", "Sign in with Internet Identity"],
      ];
  return (
    <div className="flex w-full flex-col items-center gap-5" data-ocid="login.entry_step">
      <div className="flex flex-col items-center gap-10 md:flex-row md:items-start md:justify-center">
        <Door side={p.kind} tod={p.tod} mood="faded" icon="☁" className={DOOR}>
          <div className={`${PANEL} mt-5 text-center`}>
            <div className="[font-family:Cinzel,Georgia,serif] text-xl text-[#b9c3d6]">{T[0][0]}</div>
            <p className="mb-3 mt-1 text-xs text-[#aab69a]">{T[0][1]}</p>
            <button type="button" onClick={p.onGuest} disabled={p.busy} data-ocid="login.entry_step.guest" className={BTN_GHOST}>
              {T[0][2]}
            </button>
          </div>
        </Door>
        <Door side={p.kind} tod={p.tod} mood="glow" icon="♚" className={DOOR}>
          <div className={`${PANEL} mt-5 text-center`}>
            <div className="[font-family:Cinzel,Georgia,serif] text-xl text-[#f3d98a]">{T[1][0]}</div>
            <p className="mb-3 mt-1 text-xs text-[#aab69a]">{T[1][1]}</p>
            <button type="button" onClick={p.onIdentity} disabled={p.busy || p.signingIn} data-ocid="login.entry_step.internet_identity" className={BTN}>
              <LogIn className="size-4" aria-hidden="true" />
              {p.signingIn ? "Signing in…" : T[1][2]}
            </button>
          </div>
        </Door>
      </div>
      {p.error && <Err ocid="login.error_state">{p.error}</Err>}
      {p.loginError && <Err ocid="login.internet_identity_error">{p.loginError}</Err>}
      <div className="w-[160px]">
        <BackLink onBack={p.onBack} />
      </div>
    </div>
  );
}
