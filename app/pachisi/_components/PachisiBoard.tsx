"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Crown, Shield, Award } from "lucide-react";
import {
  ARM_FOR_COLOR,
  CASTLE_SET,
  COWRIE_TABLE,
  PachisiBoardState,
  PachisiColor,
  coordForProgress,
  legalPawnMoves,
  rotCcw,
} from "../_lib/pachisiEngine";

interface PachisiBoardProps {
  boardState: PachisiBoardState;
  currentTurn: PachisiColor | null;
  myColor?: PachisiColor | null;
  isMyTurn: boolean;
  playerNames?: Partial<Record<PachisiColor, string>>;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export const PACHISI_COLOR_META: Record<
  PachisiColor,
  { label: string; fill: string; light: string; stroke: string; pill: string; text: string }
> = {
  RED: { label: "Crimson", fill: "#dc2626", light: "#7f1d1d", stroke: "#fca5a5", pill: "bg-rose-600", text: "text-rose-300" },
  BLUE: { label: "Royal Blue", fill: "#2563eb", light: "#1e3a8a", stroke: "#93c5fd", pill: "bg-blue-600", text: "text-blue-300" },
  GREEN: { label: "Emerald", fill: "#16a34a", light: "#14532d", stroke: "#86efac", pill: "bg-emerald-600", text: "text-emerald-300" },
  YELLOW: { label: "Saffron", fill: "#d97706", light: "#78350f", stroke: "#fde047", pill: "bg-amber-600", text: "text-amber-300" },
};

const CELL = 28;

// Build all 72 arm cells cleanly (4 arms x 3 cols x 8 rows) + which arm's middle column it belongs to
function buildCrossCells() {
  const cells: Array<{ x: number; y: number; homeColor?: PachisiColor; castle: boolean }> = [];
  const colorByArm: PachisiColor[] = ["RED", "GREEN", "BLUE", "YELLOW"];
  const seen = new Set<string>();

  for (let arm = 0; arm < 4; arm++) {
    for (let lx = 8; lx <= 10; lx++) {
      for (let ly = 11; ly <= 18; ly++) {
        const [gx, gy] = rotCcw(lx, ly, arm);
        const key = `${gx},${gy}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const homeColor = lx === 9 && ly <= 17 ? colorByArm[arm] : undefined;
        cells.push({ x: gx, y: gy, homeColor, castle: CASTLE_SET.has(key) });
      }
    }
  }
  return cells;
}

const CROSS_CELLS = buildCrossCells();

interface ThrowPose {
  x: number;
  y: number;
  rot: number;
  spin: number;
  arcX: number;
  arcY: number;
  jitter: number;
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function NaturalCowrieSvg({
  up,
  idx,
  x,
  y,
  rot,
  scale,
  shadowDx,
  shadowDy,
  shadowAlpha,
}: {
  up: boolean;
  idx: number;
  x: number;
  y: number;
  rot: number;
  scale: number;
  shadowDx: number;
  shadowDy: number;
  shadowAlpha: number;
}) {
  // Natural Monetaria moneta marine cowrie shape (asymmetric organic ovate silhouette with slight terminal calluses)
  const shellPath =
    "M 0 -17.5 C 5.8 -17.2, 12.6 -10.5, 12.4 0.5 C 12.2 10.8, 5.4 17.6, 0.2 17.8 C -5.5 17.6, -11.4 10.6, -11.6 -0.2 C -11.8 -10.6, -5.2 -17.3, 0 -17.5 Z";
  const denticleY = [-10.5, -8, -5.5, -3, -0.5, 2, 4.5, 7, 9.5];

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {/* Dynamic soft shadow below shell on cloth */}
      <g transform={`translate(${shadowDx.toFixed(1)}, ${shadowDy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(scale * 0.96).toFixed(3)})`}>
        <path d={shellPath} fill={`rgba(5, 2, 3, ${shadowAlpha.toFixed(2)})`} />
      </g>

      {/* Main rotating natural cowrie shell */}
      <g transform={`rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})`} aria-label={`Cowrie Shell ${idx + 1}`}>
        {up ? (
          <>
            {/* Creamy porcelain ventral lip base + golden-amber outer callus */}
            <path d={shellPath} fill="url(#cowrieVentral)" stroke="#a16207" strokeWidth="1.15" />
            <path
              d="M 0 -15.8 C 4.8 -15.4, 10.6 -9.4, 10.4 0.5 C 10.2 9.4, 4.4 15.6, 0.2 15.8 C -4.6 15.6, -9.4 9.5, -9.6 -0.2 C -9.8 -9.4, -4.4 -15.4, 0 -15.8 Z"
              fill="url(#cowriePorcelain)"
            />
            {/* Slight S-curved dark interior aperture canal */}
            <path
              d="M -0.4 -13.2 C 0.8 -6.5, -1.1 5.5, 0.3 13.4"
              fill="none"
              stroke="#240e04"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            {/* Carved serrated ivory labial teeth along both sides of the slit */}
            {denticleY.map((dy, tIdx) => {
              const curveX = Math.sin(dy * 0.22) * -0.55;
              return (
                <g key={tIdx}>
                  <line
                    x1={(curveX - 5.2).toFixed(2)}
                    y1={dy}
                    x2={(curveX - 1.1).toFixed(2)}
                    y2={dy - 0.3}
                    stroke="#fdf6e3"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                  />
                  <line
                    x1={(curveX + 1.1).toFixed(2)}
                    y1={dy + 0.3}
                    x2={(curveX + 5.2).toFixed(2)}
                    y2={dy}
                    stroke="#fdf6e3"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                  />
                  <line
                    x1={(curveX - 5.2).toFixed(2)}
                    y1={dy + 1.1}
                    x2={(curveX - 1.3).toFixed(2)}
                    y2={dy + 0.8}
                    stroke="rgba(120,53,15,0.42)"
                    strokeWidth="0.65"
                  />
                  <line
                    x1={(curveX + 1.3).toFixed(2)}
                    y1={dy + 1.3}
                    x2={(curveX + 5.2).toFixed(2)}
                    y2={dy + 1.0}
                    stroke="rgba(120,53,15,0.42)"
                    strokeWidth="0.65"
                  />
                </g>
              );
            })}
            {/* Porcelain lip specular crescent */}
            <path
              d="M 5.6 -10.5 C 8.4 -5.5, 8.6 3.5, 5.8 9.5"
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {/* Glossy mottled hazel-amber & cream dorsal dome */}
            <path d={shellPath} fill="url(#cowrieDorsal)" stroke="#5c2d0c" strokeWidth="1.2" />
            {/* Natural dorsal mantle ring & organic spots */}
            <ellipse cx="0.2" cy="-0.4" rx="7.6" ry="12.5" fill="none" stroke="rgba(254,243,199,0.28)" strokeWidth="2.1" />
            <circle cx="-4.2" cy="-6.8" r="1.4" fill="rgba(92,45,12,0.45)" />
            <circle cx="5.2" cy="5.4" r="1.6" fill="rgba(92,45,12,0.40)" />
            <circle cx="4.4" cy="-8.2" r="1.1" fill="rgba(92,45,12,0.38)" />
            <circle cx="-4.8" cy="7.6" r="1.2" fill="rgba(92,45,12,0.35)" />
            {/* Pearlescent glossy dome highlight */}
            <path
              d="M -4.4 -11.2 C -7.4 -5.2, -7.2 4.2, -3.4 9.8"
              fill="none"
              stroke="rgba(255,252,240,0.58)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <ellipse cx="-3.6" cy="-7.5" rx="1.6" ry="3.2" transform="rotate(-14 -3.6 -7.5)" fill="rgba(255,255,255,0.48)" />
          </>
        )}
      </g>
    </g>
  );
}

export function PachisiBoard({
  boardState,
  currentTurn,
  isMyTurn,
  playerNames,
  onAction,
}: PachisiBoardProps) {
  const activeColor = (currentTurn ?? boardState.turn_order[0]) as PachisiColor;

  // Deterministic free scatter pose per throw + live 60fps arc/tumble physics burst
  const throwSignature = `${boardState.log.length}|${(boardState.last_throw?.shells ?? []).join(",")}`;
  const isInitialMountRef = useRef(true);
  const [animProgress, setAnimProgress] = useState<number>(1);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    if (!boardState.last_throw) return;

    let rafId = 0;
    const durationMs = 640;
    const startTs = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTs;
      const p = Math.min(1, elapsed / durationMs);
      setAnimProgress(p);
      if (p < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [throwSignature, boardState.last_throw]);

  const shellPoses: ThrowPose[] = useMemo(() => {
    // 6 spacious natural zones inside a 300x128 velvet tray with random jitter per throw
    const anchors: Array<[number, number]> = [
      [54, 44],
      [126, 38],
      [202, 42],
      [252, 54],
      [88, 86],
      [174, 88],
    ];
    let hash = 17;
    for (let k = 0; k < throwSignature.length; k++) {
      hash = (hash * 31 + throwSignature.charCodeAt(k)) % 100000;
    }
    // Shuffle anchor assignment based on throw seed so shells scatter organically across rolls
    const order = [0, 1, 2, 3, 4, 5];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(seededUnit(hash + i * 7) * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    return [0, 1, 2, 3, 4, 5].map((i) => {
      const [ax, ay] = anchors[order[i]];
      const rx = (seededUnit(hash + i * 19 + 1) - 0.5) * 26;
      const ry = (seededUnit(hash + i * 23 + 2) - 0.5) * 18;
      const rot = (seededUnit(hash + i * 29 + 3) - 0.5) * 124;
      const spin = (seededUnit(hash + i * 37 + 4) > 0.5 ? 1 : -1) * (340 + seededUnit(hash + i * 41) * 320);
      const arcX = 285 + (seededUnit(hash + i * 43) - 0.5) * 35;
      const arcY = 128 + (seededUnit(hash + i * 47) - 0.5) * 25;
      const jitter = seededUnit(hash + i * 53) * 0.12;
      return {
        x: Math.max(30, Math.min(272, ax + rx)),
        y: Math.max(26, Math.min(102, ay + ry)),
        rot,
        spin,
        arcX,
        arcY,
        jitter,
      };
    });
  }, [throwSignature]);

  const legalMoves = useMemo(() => {
    if (!isMyTurn || boardState.phase !== "move" || boardState.pending_steps === null) return new Set<number>();
    return new Set(legalPawnMoves(boardState, activeColor, boardState.pending_steps, boardState.pending_grace));
  }, [isMyTurn, boardState, activeColor]);

  // Group active pawns by grid coordinate so stacked pieces fan out cleanly
  const pawnRenderList = useMemo(() => {
    const groups: Record<string, Array<{ color: PachisiColor; idx: number; progress: number; px: number; py: number }>> = {};

    boardState.turn_order.forEach((c) => {
      const arm = ARM_FOR_COLOR[c];
      (boardState.players[c] ?? []).forEach((pr, idx) => {
        if (pr === 0 || pr === 83) {
          // Place neatly inside player's Charkoni triangle quadrant
          const baseOffset: Array<[number, number]> = [
            [-0.45, 0.95],
            [0.45, 0.95],
            [-0.25, 1.3],
            [0.25, 1.3],
          ];
          const [ox, oy] = baseOffset[idx];
          const [rx, ry] = rotCcw(9 + ox, 9 + oy, arm);
          const gx = rx * CELL + CELL / 2;
          const gy = ry * CELL + CELL / 2;
          const k = `center-${c}-${idx}`;
          groups[k] = [{ color: c, idx, progress: pr, px: gx, py: gy }];
        } else {
          const [cx, cy] = coordForProgress(c, pr);
          const k = `${cx},${cy}`;
          (groups[k] ??= []).push({
            color: c,
            idx,
            progress: pr,
            px: cx * CELL + CELL / 2,
            py: cy * CELL + CELL / 2,
          });
        }
      });
    });

    const flat: Array<{ color: PachisiColor; idx: number; progress: number; px: number; py: number }> = [];
    Object.values(groups).forEach((arr) => {
      arr.forEach((item, subIdx) => {
        if (arr.length === 1) {
          flat.push(item);
        } else {
          const angle = (subIdx / arr.length) * Math.PI * 2;
          flat.push({
            ...item,
            px: item.px + Math.cos(angle) * 6.5,
            py: item.py + Math.sin(angle) * 6.5,
          });
        }
      });
    });
    return flat;
  }, [boardState]);

  const sizePx = 19 * CELL;

  return (
    <div className="space-y-4">
      {/* Turn Order & Player Score Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {boardState.turn_order.map((c) => {
          const pawns = boardState.players[c] ?? [];
          const homeCount = pawns.filter((x) => x === 83).length;
          const meta = PACHISI_COLOR_META[c];
          const isTurn = currentTurn === c && boardState.phase !== "finished";
          return (
            <div
              key={c}
              className={`rounded-xl p-3 border ${
                isTurn ? "bg-[#141c33] border-amber-400 ring-1 ring-amber-400/50" : "bg-card/95 border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-extrabold ${meta.text}`}>{playerNames?.[c] ?? c}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${meta.pill}`}>
                  {homeCount}/4 Home
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Captures: <strong className="text-amber-600 dark:text-amber-300">{boardState.captures[c] ?? 0}</strong></span>
                <span className="text-muted-foreground">
                  {pawns.map((p) => (p === 83 ? "★" : p === 0 ? "•" : p)).join(" ")}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Layout: Royal Mughal Chaupar Cross SVG + Cowrie Shell Tray */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Royal Silk & Zari Chaupar Cross Board */}
        <div className="lg:col-span-8 rounded-2xl bg-gradient-to-br from-[#2a0810] via-[#1b050a] to-[#110306] border-2 border-amber-500/50 shadow-2xl shadow-amber-900/20 p-3 sm:p-4 flex flex-col items-center">
          <svg
            viewBox={`-18 -18 ${sizePx + 36} ${sizePx + 36}`}
            className="w-full max-w-[560px] aspect-square select-none"
          >
            <defs>
              <linearGradient id="zariGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="35%" stopColor="#eab308" />
                <stop offset="70%" stopColor="#92400e" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
              <radialGradient id="royalSilkBg" cx="50%" cy="50%" r="65%">
                <stop offset="0%" stopColor="#4c0d19" />
                <stop offset="65%" stopColor="#2b060f" />
                <stop offset="100%" stopColor="#160308" />
              </radialGradient>
              <pattern id="zariBrocade" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M12 0 L24 12 L12 24 L0 12 Z" fill="none" stroke="rgba(251,191,36,0.11)" strokeWidth="0.9" />
                <circle cx="12" cy="12" r="1.4" fill="rgba(251,191,36,0.14)" />
              </pattern>
              <linearGradient id="ivorySilkA" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff9eb" />
                <stop offset="100%" stopColor="#eed9b1" />
              </linearGradient>
              <linearGradient id="ivorySilkB" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#faeac6" />
                <stop offset="100%" stopColor="#e2c286" />
              </linearGradient>
              <linearGradient id="velvetRED" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#991b1b" />
                <stop offset="100%" stopColor="#580b0b" />
              </linearGradient>
              <linearGradient id="velvetBLUE" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <linearGradient id="velvetGREEN" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#15803d" />
                <stop offset="100%" stopColor="#064e3b" />
              </linearGradient>
              <linearGradient id="velvetYELLOW" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
              <linearGradient id="gotiRED" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#f87171" />
                <stop offset="45%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#7f1d1d" />
              </linearGradient>
              <linearGradient id="gotiBLUE" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="45%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </linearGradient>
              <linearGradient id="gotiGREEN" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#4ade80" />
                <stop offset="45%" stopColor="#16a34a" />
                <stop offset="100%" stopColor="#14532d" />
              </linearGradient>
              <linearGradient id="gotiYELLOW" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="45%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
            </defs>

            {/* Royal Maroon Velvet Tapestry & Zari Double Frame */}
            <rect x="-15" y="-15" width={sizePx + 30} height={sizePx + 30} rx="22" fill="url(#royalSilkBg)" stroke="url(#zariGold)" strokeWidth="4" />
            <rect x="-8" y="-8" width={sizePx + 16} height={sizePx + 16} rx="16" fill="url(#zariBrocade)" stroke="rgba(251,191,36,0.45)" strokeWidth="1.2" strokeDasharray="5 3" />

            {/* 4 Mughal Lotus Corner Mandalas in the Cross Quadrants */}
            {[
              [3.8 * CELL, 3.8 * CELL],
              [15.2 * CELL, 3.8 * CELL],
              [3.8 * CELL, 15.2 * CELL],
              [15.2 * CELL, 15.2 * CELL],
            ].map(([mx, my], mIdx) => (
              <g key={`mandala-${mIdx}`} transform={`translate(${mx}, ${my})`} opacity="0.78" pointerEvents="none">
                <circle cx="0" cy="0" r="68" fill="rgba(20,4,8,0.55)" stroke="url(#zariGold)" strokeWidth="1.4" />
                <circle cx="0" cy="0" r="56" fill="none" stroke="rgba(251,191,36,0.35)" strokeWidth="1" strokeDasharray="4 3" />
                {Array.from({ length: 8 }, (_, k) => (
                  <g key={k} transform={`rotate(${k * 45})`}>
                    <path d="M 0 -52 C 12 -36, 12 -18, 0 -8 C -12 -18, -12 -36, 0 -52 Z" fill="rgba(180,83,9,0.28)" stroke="rgba(253,224,71,0.55)" strokeWidth="1" />
                    <path d="M 0 -32 C 6 -22, 6 -12, 0 -5 C -6 -12, -6 -22, 0 -32 Z" fill="rgba(220,38,38,0.35)" stroke="rgba(251,191,36,0.5)" strokeWidth="0.7" />
                  </g>
                ))}
                <circle cx="0" cy="0" r="11" fill="url(#zariGold)" stroke="#450a0a" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="5" fill="#991b1b" />
              </g>
            ))}

            {/* Ornate Zari Outer Backing under the 4 Cross Arms */}
            <rect x={8 * CELL - 3} y={0 - 3} width={3 * CELL + 6} height={19 * CELL + 6} rx="4" fill="#3a1808" stroke="url(#zariGold)" strokeWidth="2.5" />
            <rect x={0 - 3} y={8 * CELL - 3} width={19 * CELL + 6} height={3 * CELL + 6} rx="4" fill="#3a1808" stroke="url(#zariGold)" strokeWidth="2.5" />

            {/* 72 Cross Arm Silk Cloth Squares */}
            {CROSS_CELLS.map(({ x, y, homeColor, castle }) => {
              const px = x * CELL;
              const py = y * CELL;
              const fill = homeColor ? `url(#velvet${homeColor})` : (x + y) % 2 === 0 ? "url(#ivorySilkA)" : "url(#ivorySilkB)";
              const stroke = homeColor ? "#fbbf24" : "#b45309";
              return (
                <g key={`${x},${y}`}>
                  <rect x={px} y={py} width={CELL} height={CELL} fill={fill} stroke={stroke} strokeWidth="1.15" />
                  <rect x={px + 2} y={py + 2} width={CELL - 4} height={CELL - 4} fill="none" stroke={homeColor ? "rgba(254,240,138,0.32)" : "rgba(180,83,9,0.22)"} strokeWidth="0.7" />
                  {castle && (
                    <g transform={`translate(${px + CELL / 2}, ${py + CELL / 2})`} pointerEvents="none">
                      {Array.from({ length: 8 }, (_, p) => (
                        <path
                          key={p}
                          transform={`rotate(${p * 45})`}
                          d="M 0 -10.5 Q 3.2 -5.5 0 0 Q -3.2 -5.5 0 -10.5 Z"
                          fill={homeColor ? "rgba(253,224,71,0.55)" : "rgba(185,28,28,0.45)"}
                          stroke={homeColor ? "#fef08a" : "#b45309"}
                          strokeWidth="0.65"
                        />
                      ))}
                      <circle cx="0" cy="0" r="3.4" fill="url(#zariGold)" stroke="#450a0a" strokeWidth="0.8" />
                    </g>
                  )}
                </g>
              );
            })}

            {/* Central 3x3 Royal Charkoni Throne Sanctuary */}
            <g>
              <rect x={8 * CELL} y={8 * CELL} width={3 * CELL} height={3 * CELL} fill="#1f070c" stroke="url(#zariGold)" strokeWidth="2.5" />
              <polygon points={`${8 * CELL},${11 * CELL} ${11 * CELL},${11 * CELL} ${9.5 * CELL},${9.5 * CELL}`} fill="url(#velvetRED)" stroke="url(#zariGold)" strokeWidth="1.2" />
              <polygon points={`${11 * CELL},${8 * CELL} ${11 * CELL},${11 * CELL} ${9.5 * CELL},${9.5 * CELL}`} fill="url(#velvetGREEN)" stroke="url(#zariGold)" strokeWidth="1.2" />
              <polygon points={`${8 * CELL},${8 * CELL} ${11 * CELL},${8 * CELL} ${9.5 * CELL},${9.5 * CELL}`} fill="url(#velvetBLUE)" stroke="url(#zariGold)" strokeWidth="1.2" />
              <polygon points={`${8 * CELL},${8 * CELL} ${8 * CELL},${11 * CELL} ${9.5 * CELL},${9.5 * CELL}`} fill="url(#velvetYELLOW)" stroke="url(#zariGold)" strokeWidth="1.2" />
              {/* Center Gold Charkoni Star Rosette */}
              <g transform={`translate(${9.5 * CELL}, ${9.5 * CELL})`}>
                {Array.from({ length: 8 }, (_, k) => (
                  <path
                    key={k}
                    transform={`rotate(${k * 45})`}
                    d="M 0 -15 L 3.8 -5 L 0 0 L -3.8 -5 Z"
                    fill="url(#zariGold)"
                    stroke="#450a0a"
                    strokeWidth="0.7"
                  />
                ))}
                <circle cx="0" cy="0" r="6.5" fill="#7f1d1d" stroke="#fef08a" strokeWidth="1.4" />
                <circle cx="0" cy="0" r="2.5" fill="#fef08a" />
              </g>
            </g>

            {/* All Carved Mughal Royal Goti Pawns */}
            {pawnRenderList.map(({ color, idx, progress, px, py }) => {
              const isLegal = color === activeColor && legalMoves.has(idx);
              const isDone = progress === 83;
              const sc = isDone ? 0.85 : 1;
              return (
                <g
                  key={`${color}-${idx}`}
                  transform={`translate(${px}, ${py}) scale(${sc})`}
                  onClick={() => isLegal && onAction("move", { pawn_idx: idx })}
                  className={isLegal ? "cursor-pointer" : undefined}
                >
                  {isLegal && (
                    <circle cx="0" cy="-2" r="14.5" fill="rgba(250,204,21,0.18)" stroke="#fef08a" strokeWidth="2" strokeDasharray="3.5 2" />
                  )}
                  {/* Soft cloth drop shadow */}
                  <ellipse cx="0" cy="8.5" rx="9.5" ry="3.8" fill="rgba(0,0,0,0.55)" />
                  {/* Carved Gold Plinth Rim */}
                  <ellipse cx="0" cy="7" rx="8.8" ry="3.2" fill="url(#zariGold)" stroke="#451a03" strokeWidth="0.9" />
                  {/* Conical Mughal Beehive Goti Body */}
                  <path
                    d="M -7.8 6.5 C -7.4 0.5, -5.2 -6.5, 0 -9.5 C 5.2 -6.5, 7.4 0.5, 7.8 6.5 Z"
                    fill={`url(#goti${color})`}
                    stroke={isLegal ? "#ffffff" : "#fef08a"}
                    strokeWidth={isLegal ? 1.5 : 1}
                  />
                  {/* Antique Gold Waist Ring & Specular Sheath */}
                  <path d="M -6.3 2.2 Q 0 4.2 6.3 2.2" fill="none" stroke="url(#zariGold)" strokeWidth="1.3" />
                  <path d="M -3 -5.5 C -4 -1, -4.2 3, -3.6 5.2" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinecap="round" />
                  {/* Top Turned Kalash Finial Pearl */}
                  <circle cx="0" cy="-10.8" r="2.6" fill="url(#zariGold)" stroke="#451a03" strokeWidth="0.8" />
                  <circle cx="-0.6" cy="-11.4" r="0.8" fill="#ffffff" opacity="0.8" />
                  {/* Crisp Piece Number / Crown Badge */}
                  <text x="0" y="1" textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffffff" stroke="#0f172a" strokeWidth="0.35" pointerEvents="none">
                    {isDone ? "★" : idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Cowrie Shell Tray + Controls + Rules */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-2xl bg-card/95 border border-amber-500/35 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Cowrie Shells (6)
              </h3>
              {boardState.winner && (
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> {boardState.winner} Wins
                </span>
              )}
            </div>

            <div
              onClick={() => isMyTurn && boardState.phase === "roll" && onAction("roll", {})}
              title={isMyTurn && boardState.phase === "roll" ? "Click tray to toss Cowrie Shells!" : undefined}
              className={`rounded-xl bg-gradient-to-br from-[#2a0810] via-[#1b050b] to-[#110306] border border-amber-500/40 p-1.5 shadow-inner ${
                isMyTurn && boardState.phase === "roll" ? "cursor-pointer hover:border-amber-400 transition-colors" : ""
              }`}
            >
              <svg viewBox="0 0 300 128" className="w-full h-[126px] select-none overflow-visible">
                <defs>
                  <radialGradient id="trayCloth" cx="50%" cy="50%" r="65%">
                    <stop offset="0%" stopColor="#4c0d19" />
                    <stop offset="70%" stopColor="#26050d" />
                    <stop offset="100%" stopColor="#140207" />
                  </radialGradient>
                  <radialGradient id="cowrieVentral" cx="50%" cy="45%" r="58%">
                    <stop offset="0%" stopColor="#fff8e8" />
                    <stop offset="65%" stopColor="#edd39d" />
                    <stop offset="100%" stopColor="#b87e34" />
                  </radialGradient>
                  <radialGradient id="cowriePorcelain" cx="45%" cy="42%" r="56%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="60%" stopColor="#fbf0d9" />
                    <stop offset="100%" stopColor="#dfc08b" />
                  </radialGradient>
                  <radialGradient id="cowrieDorsal" cx="38%" cy="34%" r="62%">
                    <stop offset="0%" stopColor="#fff5df" />
                    <stop offset="30%" stopColor="#deb373" />
                    <stop offset="68%" stopColor="#9d5821" />
                    <stop offset="100%" stopColor="#4f2207" />
                  </radialGradient>
                </defs>
                <rect x="2" y="2" width="296" height="124" rx="12" fill="url(#trayCloth)" stroke="rgba(245,158,11,0.45)" strokeWidth="1.3" />
                <rect x="7" y="7" width="286" height="114" rx="9" fill="none" stroke="rgba(251,191,36,0.25)" strokeWidth="0.9" strokeDasharray="4 3" />

                {(boardState.last_throw?.shells ?? [1, 0, 1, 0, 1, 0]).map((val, i) => {
                  const pose = shellPoses[i];
                  const localT = animProgress >= 1 ? 1 : Math.max(0, Math.min(1, (animProgress - pose.jitter) / (1 - pose.jitter)));
                  const easeOut = 1 - Math.pow(1 - localT, 3);
                  // Parabolic height arc + micro bounce on impact at localT ~ 0.78
                  const mainArc = localT < 0.78 ? Math.sin((localT / 0.78) * Math.PI) : 0;
                  const microBounce = localT >= 0.78 ? Math.sin(((localT - 0.78) / 0.22) * Math.PI) * 0.22 : 0;
                  const height = mainArc + microBounce;

                  const cx = pose.arcX + (pose.x - pose.arcX) * easeOut;
                  const cy = pose.arcY + (pose.y - pose.arcY) * easeOut - height * 22;
                  const rot = pose.rot + (1 - easeOut) * pose.spin;
                  const scale = 1 + height * 0.34;
                  const shadowDx = 2.5 + height * 11;
                  const shadowDy = 3.5 + height * 16;
                  const shadowAlpha = Math.max(0.22, 0.58 - height * 0.32);

                  // Visual mid-air flip before landing cleanly on final shell orientation
                  const displayUp = localT < 0.56 ? (Math.floor(localT * 10 + i) % 2 === 0) : val === 1;

                  return (
                    <NaturalCowrieSvg
                      key={i}
                      up={displayUp}
                      idx={i}
                      x={cx}
                      y={cy}
                      rot={rot}
                      scale={scale}
                      shadowDx={shadowDx}
                      shadowDy={shadowDy}
                      shadowAlpha={shadowAlpha}
                    />
                  );
                })}
              </svg>
            </div>

            {boardState.last_throw && (
              <div className="text-center space-y-1">
                <div className="text-lg font-black text-white">{boardState.last_throw.label}</div>
                <div className="flex items-center justify-center gap-2 text-[11px]">
                  <span className="text-muted-foreground">{boardState.last_throw.mouths_up} mouths up</span>
                  {boardState.last_throw.grace && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                      Grace (Unlocks Pawn)
                    </span>
                  )}
                  {boardState.last_throw.bonus && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                      +1 Bonus Cast
                    </span>
                  )}
                </div>
              </div>
            )}

            {isMyTurn && boardState.phase === "roll" && (
              <button
                type="button"
                onClick={() => onAction("roll", {})}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-extrabold text-sm tracking-wide shadow-lg btn-3d"
              >
                Cast 6 Cowrie Shells
              </button>
            )}

            {isMyTurn && boardState.phase === "move" && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-200 text-center">
                  Move {boardState.pending_steps} spaces — click a highlighted piece or button:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from(legalMoves).map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onAction("move", { pawn_idx: idx })}
                      className="py-2 rounded-xl bg-card hover:bg-slate-800 border border-amber-400/60 text-amber-200 text-xs font-bold"
                    >
                      Move Piece #{idx + 1} ({boardState.players[activeColor][idx]})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Traditional Cowrie Table + Safe Castle Rule */}
          <div className="rounded-2xl bg-card/95 border border-border p-3.5 space-y-2 text-xs">
            <div className="font-bold text-foreground flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Traditional Cowrie Table
            </div>
            <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
              {Object.entries(COWRIE_TABLE).map(([m, info]) => (
                <div key={m} className="flex justify-between bg-card/90 px-2 py-1 rounded border border-border">
                  <span>{m} up:</span>
                  <strong className={info.grace ? "text-amber-300" : "text-white"}>{info.label}</strong>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-muted-foreground flex items-start gap-1.5 pt-1">
              <Shield className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>Sacred Lotus Castles are safe havens. Capturing on any normal square or reaching Home grants a Bonus Cast!</span>
            </div>
          </div>

          {/* Match Log */}
          <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Chaupar Log</div>
            <div className="max-h-36 overflow-y-auto space-y-1 text-xs text-muted-foreground">
              {[...boardState.log].reverse().map((line, i) => (
                <div key={i} className="border-b border-slate-800/50 pb-1">{line}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
