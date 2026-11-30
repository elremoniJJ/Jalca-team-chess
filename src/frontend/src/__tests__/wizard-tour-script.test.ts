import { describe, expect, it } from "vitest";
import {
  type PollContext,
  WIZARD_TOUR_SCRIPT as S,
  chapterIndexOf,
} from "../lib/wizard-tour-script";

const SPECIAL = new Set(["@next", "@leave"]);

function targets(): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  for (const n of Object.values(S.nodes)) {
    for (const c of n.choices ?? []) out.push({ from: n.id, to: c.go });
    if (n.autoGo) out.push({ from: n.id, to: n.autoGo });
    for (const to of Object.values(n.wait?.outcomes ?? {}))
      out.push({ from: n.id, to: to });
  }
  return out;
}

describe("wizard tour script", () => {
  it("has a start node for every chapter", () => {
    for (const c of S.chapters) expect(S.nodes[c.start], c.id).toBeDefined();
  });

  it("only goes to nodes that exist", () => {
    for (const { from, to } of targets()) {
      if (SPECIAL.has(to)) continue;
      expect(S.nodes[to], `${from} -> ${to}`).toBeDefined();
    }
  });

  it("gives every node an id equal to its key and a way forward", () => {
    for (const [key, n] of Object.entries(S.nodes)) {
      expect(n.id).toBe(key);
      const forward =
        (n.choices?.length ?? 0) > 0 || Boolean(n.autoGo) || Boolean(n.wait);
      expect(forward, `${key} would leave the player stuck`).toBe(true);
    }
  });

  it("lets a waiting node be skipped by the player", () => {
    for (const n of Object.values(S.nodes)) {
      if (n.wait) expect(n.choices?.length, n.id).toBeGreaterThan(0);
    }
  });

  it("reaches every node from the first chapter", () => {
    const seen = new Set<string>();
    const todo = [S.chapters[0].start];
    // Chapters chain with @next, so seed each chapter start too.
    for (const c of S.chapters) todo.push(c.start);
    while (todo.length) {
      const id = todo.pop() as string;
      if (seen.has(id) || !S.nodes[id]) continue;
      seen.add(id);
      for (const t of targets().filter((x) => x.from === id)) todo.push(t.to);
    }
    for (const id of Object.keys(S.nodes)) expect(seen.has(id), id).toBe(true);
  });

  it("puts every node in a known chapter", () => {
    for (const id of Object.keys(S.nodes)) {
      expect(chapterIndexOf(S, id), id).toBeGreaterThanOrEqual(0);
    }
  });

  it("ends each check after three noes with a way out", () => {
    for (const root of Object.keys(S.nodes).filter((k) => k.endsWith(".check"))) {
      let id = root;
      const noes = ["No.", "Say it again.", "Still no.", "No."];
      for (const label of noes) {
        const choice = S.nodes[id].choices?.find((c) => c.label === label);
        expect(choice, `${id} lacks "${label}"`).toBeDefined();
        id = (choice as { go: string }).go;
      }
      const labels = (S.nodes[id].choices ?? []).map((c) => c.label);
      expect(id.endsWith(".esc")).toBe(true);
      expect(labels).toContain("Move on");
      expect(labels).toContain("Leave the tour");
    }
  });

  it("points out the resign button right after the bot", () => {
    expect(S.nodes.bot.choices?.[0].go).toBe("bot.resign");
    expect(S.nodes["bot.resign"].choices?.[0].go).toBe("bot.resign2");
    expect(S.nodes["bot.resign2"].say as string).toMatch(/More than half/);
    const find = (n: string) =>
      typeof S.nodes[n].spot === "function"
        ? (S.nodes[n].spot as (q: (s: string) => Element | null) => string[])(
            (sel) => (sel.includes("resign.panel") ? document.body : null),
          )
        : [];
    expect(find("bot.resign")).toEqual(['[data-ocid="resign.panel"]']);
  });

  it("shows the Players tab for the bot and kick chapters", () => {
    expect(S.nodes.bot.openTab).toBe("players");
    expect(S.nodes.kick.openTab).toBe("players");
  });

  it("keeps the betting example arithmetic right", () => {
    // Three bettors, 10 ICP each, 1.5% fee, two winners.
    const pot = 30;
    const net = pot - pot * 0.015;
    expect(net).toBeCloseTo(29.55, 10);
    expect(net / 2).toBeCloseTo(14.775, 10);
    expect(net / 3).toBeCloseTo(9.85, 10);
    const text = (S.nodes["bet.ex1"].say as string) + (S.nodes["bet.ex2"].say as string);
    for (const figure of ["0.45", "29.55", "14.775", "9.85"]) {
      expect(text).toContain(figure);
    }
  });
});

describe("wizard tour reactions", () => {
  const reply = (nodeId: string, ocid: string, pressed?: string) => {
    const n = S.nodes[nodeId];
    const r = n.react?.find((x) => ocid.startsWith(x.ocidStartsWith));
    const el = document.createElement("button");
    if (pressed) el.setAttribute("aria-pressed", pressed);
    return r?.reply({ ocid, el }) ?? null;
  };

  it("answers each palette swatch", () => {
    for (let i = 1; i <= 6; i++) {
      expect(reply("palette", `header.theme_swatch.${i}`)).toBeTruthy();
    }
  });

  it("lights the board after a palette pick", () => {
    const r = S.nodes.palette.react?.[0];
    expect(r?.flash?.spot).toEqual(['[data-ocid="chess.board"]']);
  });

  it("answers the vote toggles by position", () => {
    expect(reply("vote.window", "voting_window.spell_toggle.1")).toMatch(/afraid/);
    expect(reply("vote.window", "voting_window.spell_toggle.2")).toMatch(/spirit/);
    expect(reply("vote.window", "voting_window.position_toggle.2")).toMatch(/spicy/);
    expect(reply("vote.window", "voting_window.turn_toggle.3")).toMatch(/Not much/);
  });

  it("answers the sound toggles from their real pressed state", () => {
    expect(reply("sound", "board_toolbar.music.toggle", "true")).toMatch(/nice/);
    expect(reply("sound", "board_toolbar.music.toggle", "false")).toMatch(/taste/);
    expect(reply("sound", "board_toolbar.voices.toggle", "true")).toMatch(/jabber/);
    expect(reply("sound", "board_toolbar.voices.toggle", "false")).toMatch(/silence/);
  });
});

describe("wizard tour wallet watching", () => {
  const poll = S.nodes["spells.connect"].wait?.poll as (c: PollContext) => string | null;

  function page(html: string) {
    const root = document.createElement("div");
    root.innerHTML = html;
    document.body.appendChild(root);
    const ctx: PollContext = {
      q: (s) => root.querySelector(s),
      qa: (s) => Array.from(root.querySelectorAll(s)),
      mem: {},
      vars: {},
    };
    return { ctx, root };
  }

  it("waits while disconnected", () => {
    const { ctx, root } = page(
      '<button data-ocid="oisy_burn.connect_button" data-connected="false">Connect Oisy Wallet</button>',
    );
    expect(poll(ctx)).toBeNull();
    root.remove();
  });

  it("notices a failed attempt", () => {
    const { ctx, root } = page(
      '<button data-ocid="oisy_burn.connect_button" data-connected="false">Connecting…</button>',
    );
    expect(poll(ctx)).toBeNull();
    (root.firstElementChild as HTMLElement).textContent = "Connect Oisy Wallet";
    expect(poll(ctx)).toBe("fail");
    root.remove();
  });

  it("counts spells once the list has settled", () => {
    const items = (n: number) =>
      Array.from({ length: n }, (_, i) => `<li data-ocid="oisy_burn.nft_item.${i + 1}"></li>`).join("");
    const cases: [number, string][] = [[0, "none"], [1, "one"], [2, "couple"], [5, "some"]];
    for (const [n, outcome] of cases) {
      const { ctx, root } = page(
        `<div data-ocid="oisy_burn.connect_button" data-connected="true"></div><ul>${items(n)}</ul>`,
      );
      expect(poll(ctx)).toBeNull();
      expect(poll(ctx)).toBeNull();
      expect(poll(ctx)).toBe(outcome);
      root.remove();
    }
  });

  it("waits while the owned list is still loading", () => {
    const { ctx, root } = page(
      '<div data-ocid="oisy_burn.connect_button" data-connected="true"></div><p data-ocid="oisy_burn.nfts_loading_state"></p>',
    );
    for (let i = 0; i < 5; i++) expect(poll(ctx)).toBeNull();
    root.remove();
  });
});
