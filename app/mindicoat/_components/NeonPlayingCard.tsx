"use client";

import React, { memo, useId } from "react";
import { MindiSuit, cardRank, cardSuit, formatCardLabel } from "../_lib/mindiEngine";

interface NeonPlayingCardProps {
  card: string;
  interactive?: boolean;
  dimmed?: boolean;
  compact?: boolean;
  isWinner?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * Standard playing-card pip positions inside SVG viewBox `0 0 100 140`.
 * Centered cleanly around (50, 70) with safe clearance from top/bottom corner indices.
 */
const PIP_COORDS: Record<number, [number, number, boolean?][]> = {
  2: [
    [50, 38],
    [50, 102, true],
  ],
  3: [
    [50, 36],
    [50, 70],
    [50, 104, true],
  ],
  4: [
    [35, 38],
    [65, 38],
    [35, 102, true],
    [65, 102, true],
  ],
  5: [
    [35, 38],
    [65, 38],
    [50, 70],
    [35, 102, true],
    [65, 102, true],
  ],
  6: [
    [35, 36],
    [65, 36],
    [35, 70],
    [65, 70],
    [35, 104, true],
    [65, 104, true],
  ],
  7: [
    [35, 35],
    [65, 35],
    [50, 52],
    [35, 70],
    [65, 70],
    [35, 105, true],
    [65, 105, true],
  ],
  8: [
    [35, 35],
    [65, 35],
    [50, 52],
    [35, 70],
    [65, 70],
    [50, 88, true],
    [35, 105, true],
    [65, 105, true],
  ],
  9: [
    [35, 34],
    [65, 34],
    [35, 58],
    [65, 58],
    [50, 70],
    [35, 82, true],
    [65, 82, true],
    [35, 106, true],
    [65, 106, true],
  ],
};

/** Crisp neon-outlined SVG suit paths with `non-scaling-stroke` so small and large glyphs stay sharp. */
function NeonSuitOutline({
  suit,
  stroke,
  fill = "none",
  strokeWidth = 1.65,
  cx,
  cy,
  size,
  flipped = false,
}: {
  suit: MindiSuit;
  stroke: string;
  fill?: string;
  strokeWidth?: number;
  cx: number;
  cy: number;
  size: number;
  flipped?: boolean;
}) {
  const scale = size / 24;
  const transform = `translate(${cx}, ${cy}) scale(${scale}) ${flipped ? "rotate(180)" : ""} translate(-12, -12)`;

  let path = "";
  if (suit === "H") {
    path =
      "M12 21 C12 21 3.2 14.4 3.2 8.6 C3.2 5.4 5.7 3.2 8.6 3.2 C10.4 3.2 11.5 4.2 12 5.5 C12.5 4.2 13.6 3.2 15.4 3.2 C18.3 3.2 20.8 5.4 20.8 8.6 C20.8 14.4 12 21 12 21 Z";
  } else if (suit === "D") {
    path = "M12 2.2 Q15 7.8 20.4 12 Q15 16.2 12 21.8 Q9 16.2 3.6 12 Q9 7.8 12 2.2 Z";
  } else if (suit === "S") {
    path =
      "M12 2.4 C12 2.4 4.0 9.0 4.0 13.4 C4.0 16.0 6.0 17.6 8.4 17.6 C9.8 17.6 10.9 16.9 11.5 15.8 L9.6 21.2 H14.4 L12.5 15.8 C13.1 16.9 14.2 17.6 15.6 17.6 C18.0 17.6 20.0 16.0 20.0 13.4 C20.0 9.0 12 2.4 12 2.4 Z";
  } else {
    path =
      "M12 2.6 C9.6 2.6 7.9 4.4 7.9 6.7 C7.9 8.2 8.6 9.3 9.7 9.9 C8.8 9.5 8.0 9.3 7.1 9.3 C4.8 9.3 3.0 11.1 3.0 13.4 C3.0 15.7 4.8 17.4 7.1 17.4 C8.9 17.4 10.5 16.4 11.3 14.9 L9.3 21.3 H14.7 L12.7 14.9 C13.5 16.4 15.1 17.4 16.9 17.4 C19.2 17.4 21.0 15.7 21.0 13.4 C21.0 11.1 19.2 9.3 16.9 9.3 C16.0 9.3 15.2 9.5 14.3 9.9 C15.4 9.3 16.1 8.2 16.1 6.7 C16.1 4.4 14.4 2.6 12 2.6 Z";
  }

  return (
    <g transform={transform}>
      <path
        d={path}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Single centered neon Royal Portrait (K / Q / J) styled after the neon King playing card aesthetic
 * with golden crown/tiara/plume and clean flowing suit-colored neon line art.
 */
function NeonRoyalBust({
  rank,
  neonPrimary,
  neonSecondary,
  glowFilterId,
}: {
  rank: "K" | "Q" | "J";
  neonPrimary: string;
  neonSecondary: string;
  glowFilterId: string;
}) {
  const crownColor = "#facc15";

  return (
    <g filter={`url(#${glowFilterId})`}>
      {/* Headgear: Crown (K), Tiara (Q), Plumed Cap (J) */}
      {rank === "K" && (
        <>
          <path
            d="M34 49 L34 32 L42 41 L50 28 L58 41 L66 32 L66 49 Z"
            fill="none"
            stroke={crownColor}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <line x1="34" y1="53.5" x2="66" y2="53.5" stroke={neonPrimary} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {rank === "Q" && (
        <>
          <path
            d="M35 50 L38 34 L45 42 L50 29 L55 42 L62 34 L65 50 Z"
            fill="none"
            stroke={crownColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="28" r="2.1" fill={neonSecondary} />
          <line x1="35" y1="54.5" x2="65" y2="54.5" stroke={neonSecondary} strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}

      {rank === "J" && (
        <>
          <path
            d="M34 51 C36 37, 46 31, 65 35 C59 42, 61 46, 66 51 Z"
            fill="none"
            stroke={crownColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M62 35 C72 32, 76 39, 70 46"
            fill="none"
            stroke={neonSecondary}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Flowing Neon Hair Waves */}
      <path
        d="M66 59 C56 62, 46 69, 41 79 M66 66 C57 70, 50 77, 47 85"
        fill="none"
        stroke={neonSecondary}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M37 59 C31 67, 31 78, 36 87 M42 63 C37 70, 38 79, 43 86"
        fill="none"
        stroke={neonSecondary}
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Profile Brow / Nose / Jaw */}
      <path
        d="M66 63 L71 70 L65.5 73.5 L66.5 80"
        fill="none"
        stroke={crownColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Facial Detail: Royal Beard (K), Graceful Chin (Q), Clean Jaw (J) */}
      {rank === "K" && (
        <path
          d="M52 83 C55 91, 65 91, 66.5 83 C62 80, 56 80, 52 83 Z"
          fill="none"
          stroke={neonSecondary}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      )}
      {rank === "Q" && (
        <path
          d="M53 82 C58 86, 63 85, 66 80"
          fill="none"
          stroke={neonPrimary}
          strokeWidth="2.0"
          strokeLinecap="round"
        />
      )}

      {/* Royal Mantle & Collar */}
      <path
        d="M27 92 C29 102, 37 109, 45 111 M47 94 L56 105 L65 94 M70 93 C71 102, 68 109, 60 112"
        fill="none"
        stroke={neonPrimary}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export const NeonPlayingCard = memo(function NeonPlayingCard({
  card,
  interactive = false,
  dimmed = false,
  compact = false,
  isWinner = false,
  onClick,
  className = "",
}: NeonPlayingCardProps) {
  const uid = useId().replace(/:/g, "");
  const rank = cardRank(card);
  const suit = cardSuit(card);
  const isRed = suit === "H" || suit === "D";
  const isTen = rank === "10";

  // Black suits (S, C) rendered in vibrant Neon Purple; Red suits (H, D) in vivid Neon Red
  const neonPrimary = isRed ? "#ff2e55" : "#c026d3";
  const neonSecondary = isRed ? "#fb7185" : "#a855f7";
  const neonFillSoft = isRed ? "rgba(255, 46, 85, 0.16)" : "rgba(192, 38, 211, 0.18)";
  const neonGlowRgba = isRed ? "rgba(255, 46, 85, 0.52)" : "rgba(192, 38, 211, 0.52)";

  const sizeClass = compact
    ? "w-[62px] h-[88px] sm:w-[72px] sm:h-[102px]"
    : "w-[68px] h-[98px] sm:w-[82px] sm:h-[118px]";

  const numericRank = Number(rank);
  const isPipCard = !Number.isNaN(numericRank) && numericRank >= 2 && numericRank <= 9;

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={onClick}
      aria-label={formatCardLabel(card)}
      style={{
        boxShadow: isWinner
          ? "0 0 22px rgba(250, 204, 21, 0.85), 0 8px 20px rgba(2, 6, 23, 0.7)"
          : interactive
          ? `0 0 14px ${neonGlowRgba}, 0 8px 18px rgba(2, 6, 23, 0.65)`
          : "0 6px 14px rgba(2, 6, 23, 0.55)",
      }}
      className={`group relative ${sizeClass} rounded-[8px] overflow-hidden select-none transition-all duration-200 ease-out will-change-transform bg-[#0b1024] ${
        isWinner
          ? "ring-2 ring-amber-400 scale-105"
          : isTen && interactive
          ? "ring-2 ring-amber-400/90"
          : interactive
          ? "cursor-pointer hover:-translate-y-3 hover:scale-[1.06] active:scale-95"
          : dimmed
          ? "opacity-40 cursor-not-allowed saturate-75"
          : "cursor-default"
      } ${className}`}
    >
      <svg
        viewBox="0 0 100 140"
        className="w-full h-full block"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id={`${uid}-glow`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="0.9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#131936" />
            <stop offset="55%" stopColor="#0b1024" />
            <stop offset="100%" stopColor="#070a18" />
          </linearGradient>
          <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isRed ? "rgba(255, 46, 85, 0.14)" : "rgba(192, 38, 211, 0.16)"} />
            <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
          </radialGradient>
        </defs>

        {/* Deep Brick-Midnight Background */}
        <rect x="0" y="0" width="100" height="140" rx="8" fill={`url(#${uid}-bg)`} />

        {/* Subtle Neon Brick-Wall Micro-Lines */}
        <g stroke="rgba(148, 163, 184, 0.08)" strokeWidth="0.7">
          <line x1="0" y1="28" x2="100" y2="28" />
          <line x1="0" y1="56" x2="100" y2="56" />
          <line x1="0" y1="84" x2="100" y2="84" />
          <line x1="0" y1="112" x2="100" y2="112" />
          <line x1="33" y1="0" x2="33" y2="28" />
          <line x1="68" y1="28" x2="68" y2="56" />
          <line x1="30" y1="56" x2="30" y2="84" />
          <line x1="66" y1="84" x2="66" y2="112" />
        </g>

        {/* Soft Feathered Ambient Glow (no hard circle edge) */}
        <rect x="6" y="6" width="88" height="128" rx="6" fill={`url(#${uid}-aura)`} />

        {/* Crisp Glowing White Outer Neon Frame */}
        <rect
          x="5.5"
          y="5.5"
          width="89"
          height="129"
          rx="7"
          fill="none"
          stroke={isWinner || isTen ? "#fde047" : "rgba(248, 250, 252, 0.92)"}
          strokeWidth="1.8"
          filter={`url(#${uid}-glow)`}
        />

        {/* Top-Left Corner Rank & Suit */}
        <text
          x="15"
          y="21"
          textAnchor="middle"
          fontSize={rank === "10" ? "10.5" : "12.5"}
          fontWeight="900"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fill="#f8fafc"
          letterSpacing="-0.5"
        >
          {rank}
        </text>
        <g filter={`url(#${uid}-glow)`}>
          <NeonSuitOutline
            suit={suit}
            stroke={neonPrimary}
            fill="none"
            strokeWidth={1.35}
            cx={15}
            cy={30.5}
            size={10.5}
          />
        </g>

        {/* Bottom-Right Exact 180°-Mirrored Corner Rank & Suit */}
        <g transform="rotate(180 50 70)">
          <text
            x="15"
            y="21"
            textAnchor="middle"
            fontSize={rank === "10" ? "10.5" : "12.5"}
            fontWeight="900"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fill="#f8fafc"
            letterSpacing="-0.5"
          >
            {rank}
          </text>
          <g filter={`url(#${uid}-glow)`}>
            <NeonSuitOutline
              suit={suit}
              stroke={neonPrimary}
              fill="none"
              strokeWidth={1.35}
              cx={15}
              cy={30.5}
              size={10.5}
            />
          </g>
        </g>

        {/* Center Card Artwork */}
        {(rank === "K" || rank === "Q" || rank === "J") && (
          <NeonRoyalBust
            rank={rank}
            neonPrimary={neonPrimary}
            neonSecondary={neonSecondary}
            glowFilterId={`${uid}-glow`}
          />
        )}

        {rank === "A" && (
          <g filter={`url(#${uid}-glow)`}>
            <circle
              cx="50"
              cy="70"
              r="24"
              fill="none"
              stroke="rgba(248, 250, 252, 0.22)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <NeonSuitOutline
              suit={suit}
              stroke={neonPrimary}
              fill={neonFillSoft}
              strokeWidth={2.3}
              cx={50}
              cy={70}
              size={40}
            />
          </g>
        )}

        {rank === "10" && (
          <g filter={`url(#${uid}-glow)`}>
            <rect
              x="29"
              y="31"
              width="42"
              height="78"
              rx="6"
              fill="rgba(250, 204, 21, 0.06)"
              stroke="#facc15"
              strokeWidth="1.3"
              strokeDasharray="4 2"
            />
            <NeonSuitOutline
              suit={suit}
              stroke={neonPrimary}
              fill={neonFillSoft}
              strokeWidth={1.9}
              cx={50}
              cy={47}
              size={20}
            />
            <text
              x="50"
              y="76"
              textAnchor="middle"
              fontSize="16"
              fontWeight="900"
              fill="#fde047"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              10
            </text>
            <NeonSuitOutline
              suit={suit}
              stroke={neonPrimary}
              fill={neonFillSoft}
              strokeWidth={1.9}
              cx={50}
              cy={93}
              size={20}
              flipped
            />
          </g>
        )}

        {isPipCard &&
          (PIP_COORDS[numericRank] || []).map(([px, py, flip], idx) => (
            <g key={idx} filter={`url(#${uid}-glow)`}>
              <NeonSuitOutline
                suit={suit}
                stroke={neonPrimary}
                fill={neonFillSoft}
                strokeWidth={1.75}
                cx={px}
                cy={py}
                size={numericRank <= 5 ? 17.5 : 15}
                flipped={Boolean(flip)}
              />
            </g>
          ))}
      </svg>

      {isTen && (
        <span className="absolute top-1 right-1 px-1 py-[1px] rounded-[3px] bg-amber-400 text-slate-950 font-mono text-[8px] font-black uppercase shadow">
          MINDI
        </span>
      )}
    </button>
  );
});

export const NeonCardBack = memo(function NeonCardBack({
  className = "w-7 h-10",
}: {
  className?: string;
}) {
  return (
    <div
      className={`${className} rounded-[4px] border border-purple-400/60 bg-gradient-to-br from-[#191438] via-[#0e132b] to-[#1a0d2e] shadow-[0_2px_8px_rgba(168,85,247,0.35)] flex items-center justify-center`}
      aria-hidden
    >
      <div className="w-[70%] h-[74%] rounded-[2px] border border-rose-400/45 bg-[radial-gradient(circle,rgba(192,38,211,0.35)_0%,transparent_70%)]" />
    </div>
  );
});
