// WRITTEN, NOT EXECUTED: the sandbox cannot run the frontend suite.
import "@testing-library/jest-dom/vitest";
import { cleanup, configure, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BattleSetupPage, FrontPage, IdentityPage, QuestHeroPage } from "@/components/login/LoginPages";

configure({ testIdAttribute: "data-ocid" });
afterEach(cleanup);

const noop = () => {};

describe("archway login pages (written, not executed)", () => {
  it("front page offers Quest, Battle and Spectate, with no name box", () => {
    render(<FrontPage tod="dusk" onQuest={noop} onBattle={noop} onSpectate={noop} busy={false} loading={false} spectating={false} showGuide onToggleGuide={noop} error={null} />);
    expect(screen.getByTestId("login.play_quest_button")).toBeInTheDocument();
    expect(screen.getByTestId("login.play_battle_button")).toBeInTheDocument();
    expect(screen.getByTestId("login.spectate_button")).toBeInTheDocument();
    expect(screen.queryByTestId("login.input")).toBeNull();
  });

  it("battle setup page has the name box and the champion picker, and Continue calls back", () => {
    const onContinue = vi.fn();
    render(<BattleSetupPage tod="night" username="" setUsername={noop} sprite="wizard" setSprite={noop} spriteSet="fantasy" setSpriteSet={noop} onContinue={onContinue} onBack={noop} error={null} showGuide onToggleGuide={noop} />);
    expect(screen.getByTestId("login.input")).toBeInTheDocument();
    expect(screen.getByTestId("login.sprite_picker")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("login.continue_button"));
    expect(onContinue).toHaveBeenCalled();
  });

  it("quest hero page lets the player pick male or female", () => {
    const set = vi.fn();
    render(<QuestHeroPage tod="dawn" heroGender="male" setHeroGender={set} onContinue={noop} onBack={noop} showGuide onToggleGuide={noop} />);
    fireEvent.click(screen.getByTestId("login.quest_hero.female"));
    expect(set).toHaveBeenCalledWith("female");
  });

  it("identity page wires the guest and Internet Identity buttons for both worlds", () => {
    for (const kind of ["battle", "quest"] as const) {
      const g = vi.fn();
      const i = vi.fn();
      render(<IdentityPage kind={kind} tod="midday" onGuest={g} onIdentity={i} onBack={noop} busy={false} signingIn={false} error={null} loginError={null} />);
      fireEvent.click(screen.getByTestId("login.entry_step.guest"));
      fireEvent.click(screen.getByTestId("login.entry_step.internet_identity"));
      expect(g).toHaveBeenCalledTimes(1);
      expect(i).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });
});
