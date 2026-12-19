"use client";

import React, { memo, useId } from "react";

interface PlayerTokenSubProps {
  color?: string;
  size?: string | number;
  style?: React.CSSProperties;
}

interface PlayerTokenProps extends PlayerTokenSubProps {
  theme?: string;
}

const resolveColor = (color: unknown, fallback: string): string => {
  if (typeof color === "string") {
    const trimmed = color.trim();
    if (trimmed.startsWith("#") || trimmed.startsWith("hsl") || trimmed.startsWith("rgb")) {
      return trimmed;
    }
  }
  return fallback;
};

// 1. CuteBoyCookie (Player-Colored Glossy Medallion & Gingerbread Pawn)
export function CuteBoyCookie({ color, size = "100%", style }: PlayerTokenSubProps) {
  const gid = useId().replace(/:/g, "");
  const c = resolveColor(color, "#ef4444");

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-lg transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${gid}-rim`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.38)" />
        </radialGradient>
        <radialGradient id={`${gid}-well`} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="rgba(0,0,0,0.18)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.48)" />
        </radialGradient>
      </defs>

      {/* Outer glossy coin tinted to player color */}
      <circle cx="50" cy="50" r="47" fill={c} />
      <circle cx="50" cy="50" r="47" fill={`url(#${gid}-rim)`} stroke="rgba(255,255,255,0.85)" strokeWidth="3" />

      {/* Recessed inner disc shaded from player color */}
      <circle cx="50" cy="50" r="38" fill={c} />
      <circle cx="50" cy="50" r="38" fill={`url(#${gid}-well)`} stroke="rgba(255,255,255,0.45)" strokeWidth="2" />

      {/* Center character tinted to player color with bright rim */}
      <path
        d="M50 20C40 20 35 28 35 35C35 45 42 45 42 55C32 55 25 60 25 70C25 78 35 80 40 75C45 70 45 80 50 80C55 80 55 70 60 75C65 80 75 78 75 70C75 60 68 55 58 55C58 45 65 45 65 35C65 28 60 20 50 20Z"
        fill={c}
        stroke="#ffffff"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M50 20C40 20 35 28 35 35C35 45 42 45 42 55C32 55 25 60 25 70C25 78 35 80 40 75C45 70 45 80 50 80C55 80 55 70 60 75C65 80 75 78 75 70C75 60 68 55 58 55C58 45 65 45 65 35C65 28 60 20 50 20Z"
        fill="rgba(255,255,255,0.22)"
      />

      {/* Frosting */}
      <path d="M35 70 Q 40 65 45 70 M55 70 Q 60 65 65 70 M35 35 Q 40 30 45 35 M55 35 Q 60 30 65 35" stroke="rgba(255,255,255,0.9)" strokeWidth="3.5" strokeLinecap="round" />
      {/* Eyes */}
      <circle cx="43" cy="35" r="3.8" fill="#0f172a" stroke="white" strokeWidth="1.2" />
      <circle cx="57" cy="35" r="3.8" fill="#0f172a" stroke="white" strokeWidth="1.2" />
      {/* Smile */}
      <path d="M44 42 Q50 48 56 42" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
      {/* Buttons */}
      <circle cx="50" cy="54" r="4" fill="#ffffff" stroke="rgba(15,23,42,0.5)" strokeWidth="1.5" />
      <circle cx="50" cy="66" r="4" fill="#ffffff" stroke="rgba(15,23,42,0.5)" strokeWidth="1.5" />
    </svg>
  );
}

// 1b. Classic Star Ludo Medallion
export function ClassicPawnToken({ color, size = "100%", style }: PlayerTokenSubProps) {
  const gid = useId().replace(/:/g, "");
  const c = resolveColor(color, "#ef4444");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-lg transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${gid}-classic`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="60%" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.42)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={c} />
      <circle cx="50" cy="50" r="46" fill={`url(#${gid}-classic)`} stroke="rgba(255,255,255,0.9)" strokeWidth="4" />
      <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
      <polygon
        points="50,24 57,41 75,42 61,54 65,72 50,62 35,72 39,54 25,42 43,41"
        fill="rgba(255,255,255,0.92)"
        stroke="rgba(15,23,42,0.25)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// 2. CyberRobotToken
export function CyberRobotToken({ color, size = "100%", style }: PlayerTokenSubProps) {
  const gid = useId().replace(/:/g, "");
  const c = resolveColor(color, "#3b82f6");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-[0_0_8px_rgba(0,0,0,0.5)] transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${gid}-bot`} x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
          <stop stopColor="rgba(255,255,255,0.35)" />
          <stop offset="1" stopColor="rgba(0,0,0,0.35)" />
        </linearGradient>
      </defs>
      <rect x="15" y="15" width="70" height="70" rx="15" fill={c} />
      <rect x="15" y="15" width="70" height="70" rx="15" fill={`url(#${gid}-bot)`} stroke="#ffffff" strokeWidth="3.5" />
      {/* Screen */}
      <rect x="25" y="30" width="50" height="30" rx="6" fill="#0f172a" stroke={c} strokeWidth="2" />
      {/* Eyes */}
      <rect x="30" y="38" width="12" height="12" rx="3" fill={c} className="animate-pulse" />
      <rect x="58" y="38" width="12" height="12" rx="3" fill={c} className="animate-pulse" />
      {/* Antenna */}
      <rect x="47" y="0" width="6" height="15" fill="#64748b" />
      <circle cx="50" cy="5" r="5" fill={c} />
      {/* Bolts */}
      <circle cx="25" cy="25" r="2" fill="#e2e8f0" />
      <circle cx="75" cy="25" r="2" fill="#e2e8f0" />
      <circle cx="25" cy="75" r="2" fill="#e2e8f0" />
      <circle cx="75" cy="75" r="2" fill="#e2e8f0" />
    </svg>
  );
}

// 3. WoodlandFoxToken
export function WoodlandFoxToken({ color, size = "100%", style }: PlayerTokenSubProps) {
  const c = resolveColor(color, "#ea580c");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-md transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="20,50 15,10 45,35" fill={c} stroke="#431407" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="80,50 85,10 55,35" fill={c} stroke="#431407" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="23,45 19,18 40,35" fill="#fef08a" />
      <polygon points="77,45 81,18 60,35" fill="#fef08a" />
      <polygon points="10,45 90,45 50,95" fill={c} stroke="#431407" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="12,47 50,60 50,92" fill="#fff" />
      <polygon points="88,47 50,60 50,92" fill="#fff" />
      <circle cx="50" cy="92" r="5" fill="#171717" />
      <path d="M 30 55 Q 35 50 40 55" stroke="#171717" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M 60 55 Q 65 50 70 55" stroke="#171717" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

// 4. CosmicAstronautToken
export function CosmicAstronautToken({ color, size = "100%", style }: PlayerTokenSubProps) {
  const gid = useId().replace(/:/g, "");
  const c = resolveColor(color, "#a855f7");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-lg transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${gid}-visor`} x1="20" y1="30" x2="80" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0f172a" />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill={c} stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="41" fill="#e2e8f0" stroke={c} strokeWidth="4" />
      <rect x="20" y="30" width="60" height="40" rx="20" fill={`url(#${gid}-visor)`} stroke="#334155" strokeWidth="4" />
      <path d="M 30 40 Q 50 30 70 40 Q 60 45 40 45 Z" fill="rgba(255,255,255,0.4)" />
      <circle cx="30" cy="80" r="4" fill={c} />
      <circle cx="45" cy="80" r="4" fill={c} />
      <circle cx="70" cy="80" r="6" fill={c} />
      <path d="M 15 50 L 5 50 M 95 50 L 85 50" stroke={c} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

// 5. CuteSakuraBunny
export function CuteSakuraBunny({ color, size = "100%", style }: PlayerTokenSubProps) {
  const c = resolveColor(color, "#f472b6");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-md transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="35" cy="30" rx="12" ry="30" fill="white" stroke={c} strokeWidth="3" transform="rotate(-15 35 30)" />
      <ellipse cx="65" cy="30" rx="12" ry="30" fill="white" stroke={c} strokeWidth="3" transform="rotate(15 65 30)" />
      <ellipse cx="35" cy="30" rx="6" ry="20" fill={c} transform="rotate(-15 35 30)" />
      <ellipse cx="65" cy="30" rx="6" ry="20" fill={c} transform="rotate(15 65 30)" />
      <ellipse cx="50" cy="65" rx="35" ry="28" fill="white" stroke={c} strokeWidth="4" />
      <circle cx="38" cy="60" r="4" fill="#0f172a" />
      <circle cx="62" cy="60" r="4" fill="#0f172a" />
      <ellipse cx="28" cy="68" rx="6" ry="4" fill={c} opacity="0.7" />
      <ellipse cx="72" cy="68" rx="6" ry="4" fill={c} opacity="0.7" />
      <path d="M 45 68 Q 50 72 55 68" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

// 6. SweetCupcakeToken
export function SweetCupcakeToken({ color, size = "100%", style }: PlayerTokenSubProps) {
  const gid = useId().replace(/:/g, "");
  const c = resolveColor(color, "#8b5cf6");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style} className="drop-shadow-xl transition-transform hover:scale-110" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${gid}-frost`} x1="15" y1="20" x2="85" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <polygon points="30,95 70,95 80,50 20,50" fill={c} stroke="rgba(0,0,0,0.25)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M 30 50 L 35 95 M 40 50 L 43 95 M 50 50 L 50 95 M 60 50 L 57 95 M 70 50 L 65 95" stroke="rgba(255,255,255,0.35)" strokeWidth="3" />
      <path d="M 15 55 C 15 25 35 25 50 20 C 65 25 85 25 85 55 Q 85 65 75 60 Q 65 65 50 60 Q 35 65 25 60 Q 15 65 15 55 Z" fill={`url(#${gid}-frost)`} stroke="rgba(0,0,0,0.15)" strokeWidth="2.5" />
      <circle cx="50" cy="18" r="8" fill={c} stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

// Router Component
const PlayerToken = memo(function PlayerToken({
  theme = "CuteBoyCookie",
  color,
  size = "100%",
  style,
}: PlayerTokenProps) {
  switch (theme) {
    case "Classic":
      return <ClassicPawnToken color={color} size={size} style={style} />;
    case "CyberRobotToken":
      return <CyberRobotToken color={color} size={size} style={style} />;
    case "WoodlandFoxToken":
      return <WoodlandFoxToken color={color} size={size} style={style} />;
    case "CosmicAstronautToken":
      return <CosmicAstronautToken color={color} size={size} style={style} />;
    case "CuteSakuraBunny":
      return <CuteSakuraBunny color={color} size={size} style={style} />;
    case "SweetCupcakeToken":
      return <SweetCupcakeToken color={color} size={size} style={style} />;
    case "CuteBoyCookie":
    default:
      return <CuteBoyCookie color={color} size={size} style={style} />;
  }
});

export default PlayerToken;
