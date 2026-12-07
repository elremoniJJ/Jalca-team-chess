import { useEffect, useState } from "react";

import {
  useActiveIdentity,
  useWalletAddress,
} from "@/hooks/use-guest-identity";
import {
  useCastFromSpells,
  useMySpells,
  useRewardDestination,
  useSetRewardDestination,
} from "@/hooks/use-spell-inventory";
import { OisyBurnPanel } from "@/oisy-burn/OisyBurnPanel";
import type { UseOisyBurn } from "@/oisy-burn/use-oisy-burn";

/*
 * SpellSourcePanel: two buttons side by side, "II spells" (or "Guest spells")
 * and "Wallet spells". The one pressed last decides which grid shows below AND
 * where the spell earned at the end of the game is sent, so the active button
 * carries a marker and a line spells it out.
 */

type Source = "account" | "wallet";

export function SpellSourcePanel({
  oisy,
  imageFor,
  onBurnSuccess,
  onBusyChange,
}: {
  oisy: UseOisyBurn;
  imageFor: (spellName: string | null | undefined) => string | null;
  onBurnSuccess?: (tokenKey: string) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const rosterKey = useActiveIdentity();
  const [walletAddress] = useWalletAddress();
  const hasWallet = walletAddress !== "";
  const dest = useRewardDestination(rosterKey);
  const setDest = useSetRewardDestination(rosterKey);
  const bound = dest.data?.bound ?? false;
  const chosen = dest.data?.chosen ?? null;

  // Where the next spell goes by default: a player signed in with an
  // Internet Identity keeps spells in their account, a guest with a wallet
  // connected gets NFTs, any other guest gets temporary guest spells.
  const defaultSource: Source = bound ? "account" : hasWallet ? "wallet" : "account";
  const savedSource: Source =
    chosen === true ? "wallet" : chosen === false ? "account" : defaultSource;

  // Which grid shows, and where rewards go. Both start from the saved choice.
  const [view, setView] = useState<Source | null>(null);
  const [rewards, setRewards] = useState<Source | null>(null);
  const shownView: Source = view ?? savedSource;
  const rewardsTo: Source = rewards ?? savedSource;

  // After pressing Wallet spells with no wallet connected: the destination
  // only changes once the connection succeeds.
  const [wantWallet, setWantWallet] = useState(false);
  const connected = oisy.connection.status === "connected";
  useEffect(() => {
    if (wantWallet && connected) {
      setWantWallet(false);
      setRewards("wallet");
      setDest.mutate(true);
    }
  }, [wantWallet, connected, setDest]);

  const pressAccount = () => {
    setView("account");
    setRewards("account");
    setWantWallet(false);
    setDest.mutate(false);
  };

  const pressWallet = () => {
    setView("wallet");
    if (connected || hasWallet) {
      setRewards("wallet");
      setDest.mutate(true);
      return;
    }
    // Not connected yet: open the connection, then commit the destination.
    setWantWallet(true);
    if (oisy.signerAvailable && oisy.connection.status === "disconnected") {
      void oisy.connect();
    }
  };

  const accountLabel = bound ? "II spells" : "Guest spells";
  const destinationText =
    rewardsTo === "wallet"
      ? hasWallet || connected
        ? "your Oisy wallet (as an NFT)"
        : "your Oisy wallet (connect it first)"
      : bound
        ? "your Internet Identity (II) spells"
        : "your guest spells (lost when you leave)";

  const buttonClass = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 rounded-md border px-3 py-2 font-body text-sm font-semibold transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      active
        ? "border-accent bg-accent/15 text-foreground"
        : "border-border bg-muted/30 text-muted-foreground hover:bg-muted"
    }`;

  return (
    <div className="flex flex-col gap-3" data-ocid="spell_source">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={pressAccount}
          aria-pressed={shownView === "account"}
          data-ocid="spell_source.account_button"
          className={buttonClass(shownView === "account")}
        >
          <span>{accountLabel}</span>
          {rewardsTo === "account" ? (
            <span className="text-[10px] font-normal uppercase tracking-wide text-accent">
              rewards go here
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={pressWallet}
          aria-pressed={shownView === "wallet"}
          data-ocid="spell_source.wallet_button"
          className={buttonClass(shownView === "wallet")}
        >
          <span>Wallet spells</span>
          {rewardsTo === "wallet" ? (
            <span className="text-[10px] font-normal uppercase tracking-wide text-accent">
              rewards go here
            </span>
          ) : null}
        </button>
      </div>
      <p
        className="text-xs text-muted-foreground"
        data-ocid="spell_source.destination"
      >
        Your next spell goes to: <strong>{destinationText}</strong>
      </p>

      {shownView === "wallet" ? (
        <OisyBurnPanel
          oisy={oisy}
          onBurnSuccess={onBurnSuccess}
          onBusyChange={onBusyChange}
        />
      ) : (
        <AccountSpells
          rosterKey={rosterKey}
          bound={bound}
          oisy={oisy}
          imageFor={imageFor}
          onBurnSuccess={onBurnSuccess}
          onBusyChange={onBusyChange}
        />
      )}
    </div>
  );
}

function AccountSpells({
  rosterKey,
  bound,
  oisy,
  imageFor,
  onBurnSuccess,
  onBusyChange,
}: {
  rosterKey: string;
  bound: boolean;
  oisy: UseOisyBurn;
  imageFor: (spellName: string | null | undefined) => string | null;
  onBurnSuccess?: (tokenKey: string) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const spells = useMySpells(rosterKey);
  const cast = useCastFromSpells(rosterKey);
  const [pending, setPending] = useState<bigint | null>(null);

  useEffect(() => {
    if (!onBusyChange) return;
    onBusyChange(cast.isPending);
    // Always release the page's lock when this panel goes away (the window
    // closes right after a successful cast), or the buttons stay disabled.
    return () => onBusyChange(false);
  }, [cast.isPending, onBusyChange]);

  const items = spells.data ?? [];

  const reasonFor = (spellName: string): string | null => {
    if (!oisy.canBurn) return oisy.burnDisabledReason;
    if (oisy.isFirstTurn && spellName !== "Subao Ve") {
      return "On the first turn only a Subao Ve can be played.";
    }
    return null;
  };

  const doCast = (id: bigint) => {
    setPending(null);
    cast.mutate(id, {
      onSuccess: () => onBurnSuccess?.(id.toString()),
    });
  };

  return (
    <div className="flex flex-col gap-2" data-ocid="spell_source.account_panel">
      {spells.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading your spells…</p>
      ) : items.length === 0 ? (
        <p
          className="text-sm text-muted-foreground"
          data-ocid="spell_source.empty_state"
        >
          No spells here yet. At the end of a game there is a coin flip that may
          give you one.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {items.map((item) => {
            const reason = reasonFor(item.spellName);
            const image = imageFor(item.spellName);
            const confirming = pending === item.id;
            return (
              <li
                key={item.id.toString()}
                data-ocid="spell_source.spell_item"
                className="flex flex-col items-center gap-1 rounded-md border border-border bg-muted/30 p-2 text-center"
              >
                {image ? (
                  <img
                    src={image}
                    alt=""
                    className="h-16 w-full object-contain"
                  />
                ) : null}
                <span className="text-sm font-semibold text-foreground">
                  {item.spellName}
                </span>
                <span className="text-xs text-muted-foreground">
                  Game {item.gameNumber.toString()}
                </span>
                {confirming ? (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => doCast(item.id)}
                      data-ocid="spell_source.confirm_cast"
                      className="rounded border border-accent bg-accent/20 px-2 py-1 text-xs font-semibold"
                    >
                      Cast it
                    </button>
                    <button
                      type="button"
                      onClick={() => setPending(null)}
                      className="rounded border border-border px-2 py-1 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={reason !== null || cast.isPending}
                    title={reason ?? undefined}
                    onClick={() => setPending(item.id)}
                    data-ocid="spell_source.cast_button"
                    className="rounded border border-border bg-card px-3 py-1 text-xs font-semibold transition-smooth hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cast
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {cast.isError ? (
        <p className="text-xs text-destructive" role="alert">
          {cast.error instanceof Error ? cast.error.message : "The cast failed."}
        </p>
      ) : null}
      {!bound ? (
        <p
          className="text-xs text-muted-foreground"
          data-ocid="spell_source.guest_note"
        >
          These spells are lost when you leave. To keep your spells, log out and
          sign in with Internet Identity.
        </p>
      ) : null}
    </div>
  );
}
