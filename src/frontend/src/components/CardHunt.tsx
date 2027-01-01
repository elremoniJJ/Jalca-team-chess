import { useEffect, useRef, useState } from "react";
import { CH, CW, CARD_NAMES, SPOTS, type SpotId, drawCard } from "../lib/quest/forum/phasma";
import { CanyonFrame, FrameBottom, frameBtn } from "./CanyonFrame";

const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const CARD_W = 20;
const CARD_H = 28;

/**
 * Where a startled card runs: roughly away from the noise or the light, but by a random angle and a random
 * distance, and kept off the walls, so it can never be herded into a corner.
 */
function flightTarget(cx: number, cy: number, fromX: number, fromY: number): { x: number; y: number } {
  const away = Math.atan2(cy - fromY, cx - fromX);
  const M = 14;
  let best = { x: cx, y: cy };
  for (let k = 0; k < 12; k++) {
    const ang = away + (Math.random() - 0.5) * Math.PI * 1.5;
    const dist = 35 + Math.random() * 95;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist;
    if (x >= M && x <= CW - CARD_W - M && y >= M && y <= CH - CARD_H - M) return { x, y };
    best = { x: Math.max(M, Math.min(CW - CARD_W - M, x)), y: Math.max(M, Math.min(CH - CARD_H - M, y)) };
  }
  return best;
}

const LIGHT_R = 40;

type G = CanvasRenderingContext2D;

/** The dark place where a card hides: under the bed, under the bookshelf, inside a drawer. */
function drawPlace(g: G, id: SpotId) {
  g.fillStyle = id === "drawer" ? "#3a2a1a" : "#241a12";
  g.fillRect(0, 0, CW, CH);
  const seed = id === "bed" ? 11 : id === "shelf" ? 23 : 37;
  if (id === "drawer") {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#44321f" : "#3d2d1b";
      g.fillRect(0, i * 24, CW, 23);
    }
    g.fillStyle = "#1c130a";
    g.fillRect(0, 0, CW, 6);
    g.fillRect(104, 0, 4, CH);
    g.fillRect(212, 0, 4, CH);
    // Cutlery, string and a candle stub.
    for (let i = 0; i < 9; i++) {
      const x = 12 + rnd(seed + i) * 80;
      const y = 20 + rnd(seed + i * 3) * 130;
      g.fillStyle = "#8c8c94";
      g.fillRect(Math.round(x), Math.round(y), 26, 2);
      g.fillRect(Math.round(x) + 26, Math.round(y) - 2, 5, 6);
    }
    g.fillStyle = "#cfc6a0";
    g.fillRect(140, 70, 12, 22);
    g.fillStyle = "#2a2a2a";
    g.fillRect(145, 66, 2, 4);
    g.fillStyle = "#9a8a60";
    for (let i = 0; i < 14; i++) g.fillRect(230 + Math.round(rnd(i) * 70), 30 + Math.round(rnd(i + 5) * 120), 3, 3);
  } else {
    // Dusty floorboards, with a beam or the foot of the shelf along the top.
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? "#2c2016" : "#251a11";
      g.fillRect(0, i * 16, CW, 15);
    }
    g.fillStyle = "#171009";
    g.fillRect(0, 0, CW, 14);
    if (id === "bed") {
      for (let i = 0; i < 6; i++) g.fillRect(i * 56, 14, 8, 26);
    } else {
      g.fillRect(0, 14, 10, 30);
      g.fillRect(CW - 10, 14, 10, 30);
    }
    // Dust bunnies, a lone sock, torn pages.
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "rgba(150,140,120,0.35)";
      const x = Math.round(rnd(seed + i) * CW);
      const y = 50 + Math.round(rnd(seed + i * 2) * 120);
      g.fillRect(x, y, 5 + (i % 3) * 2, 3);
    }
    g.fillStyle = id === "bed" ? "#5a5a78" : "#cfc6a0";
    g.fillRect(200, 118, 22, 8);
    if (id === "bed") g.fillRect(218, 112, 6, 14);
  }
  // Cobwebs in the corners.
  g.strokeStyle = "rgba(210,210,220,0.35)";
  g.lineWidth = 1;
  for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [CW, 0, -1, 1]] as const) {
    for (let i = 1; i <= 4; i++) {
      g.beginPath();
      g.moveTo(cx + sx * i * 12, cy);
      g.lineTo(cx, cy + sy * i * 12);
      g.stroke();
    }
  }
}

/** A dark place, a lantern to drag about, and a magical card that runs away from the light. */
export function CardHunt({ spot, onFound, onLeave }: { spot: SpotId; onFound: () => void; onLeave: () => void }) {
  const info = SPOTS.find((s) => s.id === spot) ?? SPOTS[0];
  const cv = useRef<HTMLCanvasElement | null>(null);
  const light = useRef({ x: CW / 2, y: CH / 2 });
  const card = useRef({ x: 40 + rnd(info.n) * 200, y: 100 + rnd(info.n + 4) * 50, vx: 0, vy: 0 });
  const drag = useRef<{ x0: number; y0: number; t0: number; moved: boolean } | null>(null);
  const caught = useRef(false);
  const flash = useRef(0);
  const lastLight = useRef({ x: CW / 2, y: CH / 2 });
  const lightSpeed = useRef(0);
  const dash = useRef({ t: 0, tx: 0, ty: 0, rest: 0 });
  const [got, setGot] = useState(false);
  const [, setTick] = useState(0);

  /** How much of the card the light is touching, 0 to 1. */
  const exposure = () => {
    const c = card.current;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) {
        const px = c.x + ((i + 0.5) / 3) * CARD_W;
        const py = c.y + ((j + 0.5) / 4) * CARD_H;
        const d = Math.hypot(px - light.current.x, py - light.current.y);
        sum += Math.max(0, Math.min(1, 1 - (d - LIGHT_R * 0.45) / (LIGHT_R * 0.55)));
        n++;
      }
    }
    return sum / n;
  };

  useEffect(() => {
    const c = cv.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    // The card starts well away from the first glow.
    while (Math.hypot(card.current.x - light.current.x, card.current.y - light.current.y) < 70) card.current.x = (card.current.x + 97) % (CW - CARD_W - 8) + 4;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, CW, CH);
      if (caught.current) {
        g.fillStyle = "#07050a";
        g.fillRect(0, 0, CW, CH);
        const grad = g.createRadialGradient(CW / 2, CH / 2, 10, CW / 2, CH / 2, 120);
        grad.addColorStop(0, "rgba(255,210,110,0.55)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, CW, CH);
        drawCard(g, info.card, CW / 2 - 52, 18, 104, t);
        return;
      }
      // The card is skittish. It stays put only while the lantern creeps: any quick movement of the light near it,
      // or more than the thinnest edge of it lit, and it bolts to the far side of the room and lies low for a moment.
      const cd = card.current;
      const e = exposure();
      const L0 = light.current;
      const sp0 = Math.hypot(L0.x - lastLight.current.x, L0.y - lastLight.current.y) / Math.max(dt, 0.001);
      lastLight.current = { x: L0.x, y: L0.y };
      lightSpeed.current += (sp0 - lightSpeed.current) * Math.min(1, dt * 10);
      const near = Math.hypot(cd.x + CARD_W / 2 - L0.x, cd.y + CARD_H / 2 - L0.y) < LIGHT_R * 1.2;
      if (dash.current.t > 0) {
        dash.current.t -= dt;
        const dx = dash.current.tx - cd.x;
        const dy = dash.current.ty - cd.y;
        const len = Math.hypot(dx, dy);
        if (len < 4) dash.current.t = 0;
        else {
          cd.vx = (dx / len) * 560;
          cd.vy = (dy / len) * 560;
        }
        if (dash.current.t <= 0) {
          cd.vx = 0;
          cd.vy = 0;
          dash.current.rest = 0.5;
        }
      } else {
        dash.current.rest = Math.max(0, dash.current.rest - dt);
        cd.vx *= 0.6;
        cd.vy *= 0.6;
        const spooked = dash.current.rest <= 0 && ((e > 0.3) || (e > 0.01 && lightSpeed.current > 45) || (near && lightSpeed.current > 110));
        if (spooked) {
          // Away from the light, but never to a predictable place.
          const best = flightTarget(cd.x, cd.y, L0.x, L0.y);
          dash.current = { t: 0.5, tx: best.x, ty: best.y, rest: 0 };
        } else if (e > 0.01) {
          // Only a sliver is lit and the light is steady: the card trembles and edges away very slowly.
          const cx = cd.x + CARD_W / 2 - L0.x;
          const cy = cd.y + CARD_H / 2 - L0.y;
          const len = Math.hypot(cx, cy) || 1;
          cd.vx = (cx / len) * 7;
          cd.vy = (cy / len) * 7;
        }
      }
      cd.x = Math.max(4, Math.min(CW - CARD_W - 4, cd.x + cd.vx * dt));
      cd.y = Math.max(4, Math.min(CH - CARD_H - 4, cd.y + cd.vy * dt));

      drawPlace(g, spot);
      // The card is drawn into the scene; the dark that follows hides what the light does not reach.
      const wob = Math.round(Math.sin(t * 40) * Math.min(1.5, e * 6));
      drawCard(g, info.card, cd.x + wob, cd.y, CARD_W);
      const L = light.current;
      const dark = g.createRadialGradient(L.x, L.y, LIGHT_R * 0.45, L.x, L.y, LIGHT_R);
      dark.addColorStop(0, "rgba(10,6,2,0)");
      dark.addColorStop(1, "rgba(4,2,1,0.985)");
      g.fillStyle = dark;
      g.fillRect(0, 0, CW, CH);
      // Warm glow, and a small lantern shape under the light.
      const warm = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, LIGHT_R * 0.8);
      warm.addColorStop(0, `rgba(255,190,90,${0.16 + 0.03 * Math.sin(t * 9)})`);
      warm.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = warm;
      g.fillRect(L.x - LIGHT_R, L.y - LIGHT_R, LIGHT_R * 2, LIGHT_R * 2);
      if (flash.current > 0) {
        flash.current -= dt;
        g.fillStyle = `rgba(255,255,255,${Math.max(0, flash.current * 1.4)})`;
        g.fillRect(0, 0, CW, CH);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [spot, info.card]);

  const at = (ev: React.PointerEvent) => {
    const r = (cv.current as HTMLCanvasElement).getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * CW, y: ((ev.clientY - r.top) / r.height) * CH };
  };
  const down = (ev: React.PointerEvent) => {
    if (caught.current) return;
    (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    const p = at(ev);
    drag.current = { x0: p.x, y0: p.y, t0: performance.now(), moved: false };
  };
  const move = (ev: React.PointerEvent) => {
    const d = drag.current;
    if (!d || caught.current) return;
    const p = at(ev);
    if (!d.moved && Math.hypot(p.x - d.x0, p.y - d.y0) > 5) d.moved = true;
    // The lantern is held a little above the finger, so the finger does not hide what the light shows.
    if (d.moved) light.current = { x: Math.max(0, Math.min(CW, p.x)), y: Math.max(0, Math.min(CH, p.y - 18)) };
  };
  const up = (ev: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || caught.current) return;
    // A quick tap.
    const p = at(ev);
    const c = card.current;
    // The card has real size: a tap on it catches it, lit or not. A tap anywhere else startles it, and it bolts away from the sound, by a random angle and distance.
    if (p.x >= c.x - 2 && p.x <= c.x + CARD_W + 2 && p.y >= c.y - 2 && p.y <= c.y + CARD_H + 2) {
      caught.current = true;
      flash.current = 0.7;
      setGot(true);
      return;
    }
    const best = flightTarget(c.x, c.y, p.x, p.y);
    dash.current = { t: 0.5, tx: best.x, ty: best.y, rest: 0 };
    setTick((v) => v + 1);
  };

  return (
    <CanyonFrame ratio={CW / CH} z={80} ocid="quest.cardhunt">
      <canvas
        ref={cv}
        width={CW}
        height={CH}
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${CW} / ${CH}`, touchAction: "none" }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        aria-label={`Searching ${info.label} in the dark`}
        data-ocid="quest.cardhunt.canvas"
      />
      <FrameBottom>
        <div className="flex justify-end gap-2">
          {got ? (
            <button type="button" className={frameBtn} onClick={onFound} data-ocid="quest.cardhunt.take">
              Take the {CARD_NAMES[info.card]} card
            </button>
          ) : (
            <button type="button" className={frameBtn} onClick={onLeave} data-ocid="quest.cardhunt.leave">
              Stop looking
            </button>
          )}
        </div>
      </FrameBottom>
    </CanyonFrame>
  );
}
