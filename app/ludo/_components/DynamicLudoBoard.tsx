"use client";

import React, { useMemo } from "react";
import { useTheme } from "@/lib/use-theme";
import PlayerToken from "@/app/_components/PlayerToken";

interface DynamicLudoBoardProps {
  numPlayers: number;
  numPawns: number;
  activeColors: string[];
  boardState: Record<string, number[]>;
  onTokenClick: (color: string, tokenIdx: number) => void;
  currentTurn: string | null;
  pawnTheme?: string;
  eligibleTokenIndices?: number[];
}

interface TokenRenderData {
  key: string;
  color: string;
  tx: number;
  ty: number;
  idx: number;
  isInteractive: boolean;
  hexColor: string;
  tokenPx: number;
}

interface Point {
  x: number;
  y: number;
}

const VIEWBOX_SIZE = 840;
const BOARD_CENTER = VIEWBOX_SIZE / 2;

const NAMED_HEX_COLORS: Record<string, string> = {
  RED: "#ef4444",
  GREEN: "#10b981",
  YELLOW: "#eab308",
  BLUE: "#3b82f6",
  PURPLE: "#9333ea",
  ORANGE: "#f97316",
  CYAN: "#06b6d4",
  PINK: "#ec4899",
};

function hslToHex(h: number, s: number, l: number): string {
  l /= 100;
  const a = (s * Math.min(l, 1 - l)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function resolveColorHex(color: string): string {
  const upper = (color || "").toUpperCase();
  if (NAMED_HEX_COLORS[upper]) return NAMED_HEX_COLORS[upper];

  if (upper.startsWith("COLOR_")) {
    const num = parseInt(upper.replace("COLOR_", ""), 10);
    const hue = (num * 137.5) % 360;
    return hslToHex(hue, 72, 50);
  }

  let hash = 0;
  for (let i = 0; i < color.length; i++) {
    hash = color.charCodeAt(i) + ((hash << 5) - hash);
  }
  return hslToHex(Math.abs(hash % 360), 72, 50);
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function pointsAttr(pts: Point[]): string {
  return pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
}

function starPolygonPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: Point[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
  }
  return pointsAttr(pts);
}

/**
 * Computes yard pawn slot centers around `(yx, yy)` inside radius `yardR`.
 */
function getYardSlotOffsets(numPawns: number, yardR: number): Point[] {
  if (numPawns <= 4) {
    const d = yardR * 0.34;
    const grid: Point[] = [
      { x: -d, y: -d },
      { x: d, y: -d },
      { x: -d, y: d },
      { x: d, y: d },
    ];
    return grid.slice(0, numPawns);
  }
  const ringR = yardR * 0.44;
  return Array.from({ length: numPawns }, (_, idx) => {
    const a = -Math.PI / 2 + (idx * 2 * Math.PI) / numPawns;
    return { x: ringR * Math.cos(a), y: ringR * Math.sin(a) };
  });
}

export function DynamicLudoBoard({
  numPlayers,
  numPawns,
  activeColors,
  boardState,
  onTokenClick,
  currentTurn,
  pawnTheme = "CuteBoyCookie",
  eligibleTokenIndices,
}: DynamicLudoBoardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const colorsList = useMemo(() => {
    if (activeColors.length >= 3) return activeColors;
    const count = Math.max(3, numPlayers);
    return Array.from({ length: count }, (_, i) => activeColors[i] ?? `COLOR_${i + 1}`);
  }, [activeColors, numPlayers]);

  const N = colorsList.length;

  const geometry = useMemo(() => {
    const cx = BOARD_CENTER;
    const cy = BOARD_CENTER;
    const sectorAngle = (2 * Math.PI) / N;
    const baseAngle = -Math.PI / 2;

    // Regular N-gon apothem matching an arm width of 3 * cellSize
    const apothemFactor = 1.5 / Math.tan(Math.PI / N);
    const tipHypotenuseFactor = Math.hypot(apothemFactor + 6, 1.5);
    const maxRadius = 382;
    const cellSize = Math.min(46, maxRadius / tipHypotenuseFactor);
    const rApothem = apothemFactor * cellSize;
    const rOuterTip = rApothem + 6 * cellSize;

    const armFrame = (sectorIdx: number) => {
      const theta = baseAngle + sectorIdx * sectorAngle;
      const ux = Math.cos(theta);
      const uy = Math.sin(theta);
      // Clockwise right-hand perpendicular unit vector when looking outward
      const tx = -uy;
      const ty = ux;
      return { theta, ux, uy, tx, ty };
    };

    const getCellQuad = (sectorIdx: number, col: number, row: number): Point[] => {
      const { ux, uy, tx, ty } = armFrame(sectorIdx);
      const t0 = (-1.5 + col) * cellSize;
      const t1 = t0 + cellSize;
      const r0 = rApothem + row * cellSize;
      const r1 = r0 + cellSize;
      const pt = (r: number, t: number): Point => ({
        x: cx + r * ux + t * tx,
        y: cy + r * uy + t * ty,
      });
      return [pt(r0, t0), pt(r1, t0), pt(r1, t1), pt(r0, t1)];
    };

    const getCellCenter = (sectorIdx: number, col: number, row: number): Point => {
      const { ux, uy, tx, ty } = armFrame(sectorIdx);
      const tMid = (-1 + col) * cellSize;
      const rMid = rApothem + (row + 0.5) * cellSize;
      return {
        x: cx + rMid * ux + tMid * tx,
        y: cy + rMid * uy + tMid * ty,
      };
    };

    // Pocket Yard layout cleanly nestled between Arm i and Arm (i + 1) % N
    const rYardCenter = Math.min(330, rApothem + 4.35 * cellSize);
    const pocketClearance = rYardCenter * Math.sin(sectorAngle / 2) - 1.5 * cellSize;
    const yardRadius = Math.max(24, Math.min(72, pocketClearance - 8));

    const getYardCenter = (sectorIdx: number): Point => {
      const phi = baseAngle + (sectorIdx + 0.5) * sectorAngle;
      return {
        x: cx + rYardCenter * Math.cos(phi),
        y: cy + rYardCenter * Math.sin(phi),
      };
    };

    // Outer backing N-gon vertices enclosing tips + yards neatly
    const outerFrameR = Math.min(410, Math.max(rOuterTip + 24, rYardCenter + yardRadius + 24));
    const outerPolygon: Point[] = [];
    for (let i = 0; i < N; i++) {
      const theta = baseAngle + i * sectorAngle;
      outerPolygon.push({
        x: cx + outerFrameR * Math.cos(theta),
        y: cy + outerFrameR * Math.sin(theta),
      });
      const midTheta = theta + sectorAngle * 0.5;
      outerPolygon.push({
        x: cx + (outerFrameR - 4) * Math.cos(midTheta),
        y: cy + (outerFrameR - 4) * Math.sin(midTheta),
      });
    }

    return {
      cx,
      cy,
      sectorAngle,
      baseAngle,
      cellSize,
      rApothem,
      rOuterTip,
      rYardCenter,
      yardRadius,
      outerPolygon,
      armFrame,
      getCellQuad,
      getCellCenter,
      getYardCenter,
    };
  }, [N]);

  const tokensData = useMemo<TokenRenderData[]>(() => {
    const trackSize = N * 13;
    const homePos = trackSize + 4;
    const homeStretchStart = trackSize - 2;
    const {
      cx,
      cy,
      baseAngle,
      sectorAngle,
      cellSize,
      rApothem,
      yardRadius,
      getCellCenter,
      getYardCenter,
    } = geometry;

    const yardOffsets = getYardSlotOffsets(Math.max(1, numPawns), yardRadius);

    const getAbsTrackIdx = (sectorIndex: number, stepCount: number): number => {
      if (sectorIndex < 0 || stepCount < 0 || stepCount > homeStretchStart) return -1;
      return (sectorIndex * 13 + stepCount) % trackSize;
    };

    const result: TokenRenderData[] = [];

    colorsList.forEach((color, sectorIdx) => {
      const hexColor = resolveColorHex(color);
      const tokens = boardState[color] || [];
      const isTurnOwner = currentTurn === color;

      tokens.forEach((pos, idx) => {
        const isInteractive = eligibleTokenIndices
          ? isTurnOwner && eligibleTokenIndices.includes(idx)
          : isTurnOwner;

        if (pos === -1) {
          const yc = getYardCenter(sectorIdx);
          const off = yardOffsets[idx % yardOffsets.length];
          result.push({
            key: `${color}-${idx}`,
            color,
            tx: yc.x + off.x,
            ty: yc.y + off.y,
            idx,
            isInteractive,
            hexColor,
            tokenPx: Math.max(20, Math.min(34, yardRadius * 0.44)),
          });
          return;
        }

        if (pos >= homePos) {
          const theta = baseAngle + sectorIdx * sectorAngle;
          const sliceR = rApothem * 0.54;
          const finishedCount = tokens.filter((t) => t >= homePos).length;
          const finishedOrder = tokens.slice(0, idx + 1).filter((t) => t >= homePos).length - 1;
          const spread = (finishedOrder - (finishedCount - 1) / 2) * (cellSize * 0.34);
          const tx = cx + sliceR * Math.cos(theta) - Math.sin(theta) * spread;
          const ty = cy + sliceR * Math.sin(theta) + Math.cos(theta) * spread;
          result.push({
            key: `${color}-${idx}`,
            color,
            tx,
            ty,
            idx,
            isInteractive: false,
            hexColor,
            tokenPx: Math.max(16, cellSize * 0.48),
          });
          return;
        }

        if (pos >= trackSize - 1) {
          // Home column cells: 5 steps from row 4 (outer) down to row 0 (center)
          const step = pos - (trackSize - 1);
          const center = getCellCenter(sectorIdx, 1, Math.max(0, 4 - step));

          let sameColCount = 0;
          let sameColIdx = 0;
          tokens.forEach((otherPos, otherIdx) => {
            if (otherPos === pos) {
              if (otherIdx === idx) sameColIdx = sameColCount;
              sameColCount++;
            }
          });

          let tx = center.x;
          let ty = center.y;
          if (sameColCount > 1) {
            const ang = (sameColIdx * 2 * Math.PI) / sameColCount;
            const offsetR = cellSize * 0.16;
            tx += Math.cos(ang) * offsetR;
            ty += Math.sin(ang) * offsetR;
          }

          result.push({
            key: `${color}-${idx}`,
            color,
            tx,
            ty,
            idx,
            isInteractive,
            hexColor,
            tokenPx: sameColCount > 1 ? cellSize * 0.56 : cellSize * 0.78,
          });
          return;
        }

        // Common clockwise outer track (0 .. trackSize - 2)
        const absPos = getAbsTrackIdx(sectorIdx, pos);
        if (absPos === -1) return;

        const ownerSector = Math.floor(absPos / 13);
        const cellIdx = absPos % 13;

        let targetSector = ownerSector;
        let col = 0;
        let row = 0;
        if (cellIdx <= 4) {
          col = 2;
          row = 4 - cellIdx;
        } else if (cellIdx <= 10) {
          targetSector = (ownerSector + 1) % N;
          col = 0;
          row = cellIdx - 5;
        } else if (cellIdx === 11) {
          targetSector = (ownerSector + 1) % N;
          col = 1;
          row = 5;
        } else {
          targetSector = (ownerSector + 1) % N;
          col = 2;
          row = 5;
        }

        const center = getCellCenter(targetSector, col, row);

        // Fan out multiple tokens sharing the exact same absolute track tile
        let sharedCount = 0;
        let mySharedIdx = 0;
        colorsList.forEach((otherColor, otherSector) => {
          (boardState[otherColor] || []).forEach((otherPos, otherIdx) => {
            if (getAbsTrackIdx(otherSector, otherPos) === absPos) {
              if (otherColor === color && otherIdx === idx) mySharedIdx = sharedCount;
              sharedCount++;
            }
          });
        });

        let tx = center.x;
        let ty = center.y;
        if (sharedCount > 1) {
          const ang = (mySharedIdx * 2 * Math.PI) / sharedCount;
          const offsetR = cellSize * (sharedCount <= 3 ? 0.18 : 0.22);
          tx += Math.cos(ang) * offsetR;
          ty += Math.sin(ang) * offsetR;
        }

        result.push({
          key: `${color}-${idx}`,
          color,
          tx,
          ty,
          idx,
          isInteractive,
          hexColor,
          tokenPx:
            sharedCount === 1
              ? cellSize * 0.8
              : sharedCount <= 3
              ? cellSize * 0.56
              : cellSize * 0.46,
        });
      });
    });

    return result;
  }, [N, boardState, colorsList, currentTurn, eligibleTokenIndices, geometry, numPawns]);

  const boardPalette = isDark
    ? {
        hullFill: "#060d1c",
        hullStroke: "rgba(56, 189, 248, 0.32)",
        innerHubBg: "#0b1426",
        cellFill: "#0b1426",
        cellStroke: "#1e293b",
        safeFill: "#16243d",
        safeStar: "#67e8f9",
        yardWellBg: "#040914",
        socketStroke: "rgba(148, 163, 184, 0.45)",
        labelBg: "rgba(4, 9, 20, 0.88)",
        labelText: "#f8fafc",
      }
    : {
        hullFill: "#edf3fa",
        hullStroke: "#cbd5e1",
        innerHubBg: "#ffffff",
        cellFill: "#ffffff",
        cellStroke: "#cbd5e1",
        safeFill: "#e2e8f0",
        safeStar: "#475569",
        yardWellBg: "#f8fafc",
        socketStroke: "rgba(100, 116, 139, 0.5)",
        labelBg: "rgba(255, 255, 255, 0.94)",
        labelText: "#0f172a",
      };

  const yardSlots = getYardSlotOffsets(Math.max(1, numPawns), geometry.yardRadius);

  return (
    <div className="w-full max-w-[min(640px,calc(100vh-146px))] aspect-square bg-card/95 border border-slate-300 dark:border-cyan-500/35 rounded-[8px] p-2 sm:p-3 surface-3d relative select-none">
      <div className="relative w-full h-full">
        <svg
          viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
          className="w-full h-full block"
          role="img"
          aria-label={`${N}-Player Dynamic Ludo Board`}
        >
          {/* Outer Tabletop Backing */}
          <polygon
            points={pointsAttr(geometry.outerPolygon)}
            fill={boardPalette.hullFill}
            stroke={boardPalette.hullStroke}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          {/* Arms (3 x 6 Rectangular Grid per Player) */}
          {colorsList.map((color, sectorIdx) => {
            const playerHex = resolveColorHex(color);
            const startCenter = geometry.getCellCenter(sectorIdx, 2, 4);
            const safeCenter = geometry.getCellCenter(sectorIdx, 0, 3);
            const { theta } = geometry.armFrame(sectorIdx);
            const inwardDeg = (theta * 180) / Math.PI + 180;

            return (
              <g key={`arm-${color}`}>
                {[0, 1, 2].map((col) =>
                  [0, 1, 2, 3, 4, 5].map((row) => {
                    const quad = geometry.getCellQuad(sectorIdx, col, row);
                    const isHomeCol = col === 1 && row <= 4;
                    const isStart = col === 2 && row === 4;
                    const isSafeStar = col === 0 && row === 3;

                    let fill = boardPalette.cellFill;
                    let stroke = boardPalette.cellStroke;
                    if (isHomeCol) {
                      fill = hexWithAlpha(playerHex, isDark ? 0.82 : 0.86);
                      stroke = hexWithAlpha(playerHex, 0.45);
                    } else if (isStart) {
                      fill = playerHex;
                      stroke = playerHex;
                    } else if (isSafeStar) {
                      fill = boardPalette.safeFill;
                    }

                    return (
                      <polygon
                        key={`c-${sectorIdx}-${col}-${row}`}
                        points={pointsAttr(quad)}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={1.25}
                        strokeLinejoin="round"
                      />
                    );
                  })
                )}

                {/* Start Cell Directional Inward Arrow */}
                <g transform={`translate(${startCenter.x}, ${startCenter.y}) rotate(${inwardDeg})`}>
                  <path
                    d={`M ${-geometry.cellSize * 0.24} 0 L ${geometry.cellSize * 0.16} 0 M ${geometry.cellSize * 0.04} ${-geometry.cellSize * 0.16} L ${geometry.cellSize * 0.2} 0 L ${geometry.cellSize * 0.04} ${geometry.cellSize * 0.16}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Safe Star Marker */}
                <polygon
                  points={starPolygonPoints(
                    safeCenter.x,
                    safeCenter.y,
                    geometry.cellSize * 0.28,
                    geometry.cellSize * 0.12
                  )}
                  fill="none"
                  stroke={boardPalette.safeStar}
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Center N-gon Home Finish Triangles */}
          <g>
            {colorsList.map((color, sectorIdx) => {
              const playerHex = resolveColorHex(color);
              const quad = geometry.getCellQuad(sectorIdx, 0, 0);
              const leftInner = quad[0];
              const rightQuad = geometry.getCellQuad(sectorIdx, 2, 0);
              const rightInner = rightQuad[3];
              return (
                <polygon
                  key={`home-tri-${color}`}
                  points={pointsAttr([
                    { x: geometry.cx, y: geometry.cy },
                    leftInner,
                    rightInner,
                  ])}
                  fill={playerHex}
                  fillOpacity={0.92}
                  stroke={boardPalette.innerHubBg}
                  strokeWidth={1.5}
                />
              );
            })}

            <circle
              cx={geometry.cx}
              cy={geometry.cy}
              r={Math.max(12, geometry.cellSize * 0.34)}
              fill={boardPalette.innerHubBg}
              stroke={boardPalette.hullStroke}
              strokeWidth={2}
            />
            <path
              d={`M ${geometry.cx - 5} ${geometry.cy} L ${geometry.cx - 1} ${geometry.cy + 4} L ${geometry.cx + 6} ${geometry.cy - 4}`}
              fill="none"
              stroke={isDark ? "#22d3ee" : "#0284c7"}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Pocket Home Yards (Between Arms) */}
          {colorsList.map((color, sectorIdx) => {
            const playerHex = resolveColorHex(color);
            const yc = geometry.getYardCenter(sectorIdx);
            const r = geometry.yardRadius;
            const isTurn = currentTurn === color;
            const wellR = r * 0.74;
            const socketR = Math.max(8, Math.min(16, r * 0.2));

            const phi = geometry.baseAngle + (sectorIdx + 0.5) * geometry.sectorAngle;
            const badgeDist = Math.min(VIEWBOX_SIZE / 2 - 14, geometry.rYardCenter + r + 13);
            const bx = geometry.cx + badgeDist * Math.cos(phi);
            const by = geometry.cy + badgeDist * Math.sin(phi);

            return (
              <g key={`yard-${color}`}>
                {isTurn && (
                  <circle
                    cx={yc.x}
                    cy={yc.y}
                    r={r + 5}
                    fill="none"
                    stroke={playerHex}
                    strokeWidth={3}
                    strokeOpacity={0.55}
                    strokeDasharray="6 4"
                  />
                )}
                <circle
                  cx={yc.x}
                  cy={yc.y}
                  r={r}
                  fill={hexWithAlpha(playerHex, isDark ? 0.16 : 0.12)}
                  stroke={playerHex}
                  strokeWidth={isTurn ? 3.5 : 2.2}
                />
                <circle
                  cx={yc.x}
                  cy={yc.y}
                  r={wellR}
                  fill={boardPalette.yardWellBg}
                  stroke={hexWithAlpha(playerHex, 0.35)}
                  strokeWidth={1.5}
                />

                {yardSlots.map((slot, sIdx) => (
                  <circle
                    key={`slot-${color}-${sIdx}`}
                    cx={yc.x + slot.x}
                    cy={yc.y + slot.y}
                    r={socketR}
                    fill={hexWithAlpha(playerHex, 0.08)}
                    stroke={boardPalette.socketStroke}
                    strokeWidth={1.25}
                    strokeDasharray="3 2"
                  />
                ))}

                {/* Upright Color Badge */}
                <g transform={`translate(${bx}, ${by})`}>
                  <rect
                    x={-28}
                    y={-9}
                    width={56}
                    height={18}
                    rx={4}
                    fill={boardPalette.labelBg}
                    stroke={isTurn ? playerHex : boardPalette.hullStroke}
                    strokeWidth={isTurn ? 1.8 : 1}
                  />
                  <text
                    x={0}
                    y={3.5}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={800}
                    fontFamily="monospace"
                    fill={isTurn ? playerHex : boardPalette.labelText}
                  >
                    {color.length > 7 ? color.slice(0, 7) : color}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Interactive Player-Colored Pawns Overlay */}
        <div className="pointer-events-none absolute inset-0">
          {tokensData.map((t) => (
            <button
              key={t.key}
              type="button"
              disabled={!t.isInteractive}
              title={`${t.color} Token ${t.idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                if (t.isInteractive) onTokenClick(t.color, t.idx);
              }}
              style={{
                left: `${(t.tx / VIEWBOX_SIZE) * 100}%`,
                top: `${(t.ty / VIEWBOX_SIZE) * 100}%`,
                width: `${(t.tokenPx / VIEWBOX_SIZE) * 100}%`,
                height: `${(t.tokenPx / VIEWBOX_SIZE) * 100}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto flex items-center justify-center transition-all duration-150 ${
                t.isInteractive
                  ? "z-20 scale-115 cursor-pointer animate-pulse drop-shadow-[0_0_8px_rgba(255,255,255,0.85)]"
                  : "z-10 scale-100 cursor-default drop-shadow-md"
              }`}
            >
              <PlayerToken theme={pawnTheme} color={t.hexColor} size="100%" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
