"use client";
interface DiceProps {
  val: number;
  isRolling: boolean;
  onClick: () => void;
  disabled: boolean;
  color?: string; // RED, GREEN, YELLOW, BLUE, COLOR_5, etc.
  themeStyle?: string; // default "player"/"neon", "forest", "space", "sakura", "candy"
}

const HSLToHex = (h: number, s: number, l: number) => {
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
};

const NAMED_COLORS: Record<string, string> = {
  RED: "#ef4444",
  SCARLET: "#ef4444",
  GREEN: "#10b981",
  YELLOW: "#eab308",
  MUSTARD: "#eab308",
  BLUE: "#3b82f6",
  PEACOCK: "#2563eb",
  PURPLE: "#a855f7",
  PLUM: "#9333ea",
  ORCHID: "#ec4899",
  PINK: "#ec4899",
  ORANGE: "#f97316",
  CYAN: "#06b6d4",
  WHITE: "#f1f5f9",
  SENTE: "#f59e0b",
  GOTE: "#475569",
  BLACK: "#1e293b",
};

const getCSSColor = (color: string): string => {
  const clean = (color || "RED").trim();
  const upper = clean.toUpperCase();
  if (NAMED_COLORS[upper]) return NAMED_COLORS[upper];
  if (upper.startsWith("COLOR_")) {
    const num = parseInt(upper.replace("COLOR_", ""), 10);
    const hue = (num * 137.5) % 360;
    return HSLToHex(hue, 75, 50);
  }
  return clean.startsWith("#") || clean.startsWith("rgb") || clean.startsWith("hsl") ? clean : "#ef4444";
};

function parseHexRgb(hex: string): [number, number, number] | null {
  const m = hex.replace("#", "").trim();
  if (m.length === 3) {
    return [
      parseInt(m[0] + m[0], 16),
      parseInt(m[1] + m[1], 16),
      parseInt(m[2] + m[2], 16),
    ];
  }
  if (m.length === 6) {
    return [
      parseInt(m.slice(0, 2), 16),
      parseInt(m.slice(2, 4), 16),
      parseInt(m.slice(4, 6), 16),
    ];
  }
  return null;
}

function mixRgb(rgb: [number, number, number], target: [number, number, number], amount: number): string {
  const r = Math.round(rgb[0] + (target[0] - rgb[0]) * amount);
  const g = Math.round(rgb[1] + (target[1] - rgb[1]) * amount);
  const b = Math.round(rgb[2] + (target[2] - rgb[2]) * amount);
  return `rgb(${r}, ${g}, ${b})`;
}

function getRelativeLuminance([r, g, b]: [number, number, number]): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function Dice({ val, isRolling, onClick, disabled, color = "RED", themeStyle = "neon" }: DiceProps) {
  const value = val || 1;
  const cssColor = getCSSColor(color);
  const rgb = parseHexRgb(cssColor);

  const lightStop = rgb ? mixRgb(rgb, [255, 255, 255], 0.34) : cssColor;
  const darkStop = rgb ? mixRgb(rgb, [15, 23, 42], 0.36) : cssColor;
  const borderStop = rgb ? mixRgb(rgb, [255, 255, 255], 0.52) : "rgba(255,255,255,0.65)";
  const glowColor = rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.55)` : "rgba(255,255,255,0.35)";
  const isBrightFace = rgb ? getRelativeLuminance(rgb) > 0.62 : color.toUpperCase() === "YELLOW";

  const getRotation = (num: number) => {
    switch (num) {
      case 1: return "rotateX(0deg) rotateY(0deg)";
      case 6: return "rotateX(180deg) rotateY(0deg)";
      case 4: return "rotateX(0deg) rotateY(90deg)";
      case 3: return "rotateX(0deg) rotateY(-90deg)";
      case 2: return "rotateX(-90deg) rotateY(0deg)";
      case 5: return "rotateX(90deg) rotateY(0deg)";
      default: return "rotateX(0deg) rotateY(0deg)";
    }
  };

  const renderFaceDots = (num: number) => {
    let dots: { row: number; col: number }[] = [];
    if (num === 1) {
      dots = [{ row: 2, col: 2 }];
    } else if (num === 2) {
      dots = [{ row: 1, col: 1 }, { row: 3, col: 3 }];
    } else if (num === 3) {
      dots = [{ row: 1, col: 1 }, { row: 2, col: 2 }, { row: 3, col: 3 }];
    } else if (num === 4) {
      dots = [{ row: 1, col: 1 }, { row: 1, col: 3 }, { row: 3, col: 1 }, { row: 3, col: 3 }];
    } else if (num === 5) {
      dots = [{ row: 1, col: 1 }, { row: 1, col: 3 }, { row: 2, col: 2 }, { row: 3, col: 1 }, { row: 3, col: 3 }];
    } else if (num === 6) {
      dots = [
        { row: 1, col: 1 }, { row: 1, col: 3 },
        { row: 2, col: 1 }, { row: 2, col: 3 },
        { row: 3, col: 1 }, { row: 3, col: 3 },
      ];
    }

    const isForest = themeStyle === "forest";
    const isSpace = themeStyle === "space";
    const isSakura = themeStyle === "sakura";
    const isCandy = themeStyle === "candy";

    let dotBg = isBrightFace ? "#1e293b" : "#ffffff";
    let dotShadow = isBrightFace
      ? "inset 0 1.5px 2px rgba(0,0,0,0.6), 0 1px 1px rgba(255,255,255,0.45)"
      : "inset 0 -1px 2px rgba(0,0,0,0.28), 0 1.5px 2px rgba(0,0,0,0.35)";
    let clipPath: string | undefined = undefined;
    let dotSize = "8.5px";
    let borderRadius: string | undefined = "50%";

    if (isForest) {
      dotBg = "#451a03";
      dotShadow = "inset 0 1px 1px rgba(0,0,0,0.6)";
    } else if (isSpace) {
      dotBg = "#fef08a";
      dotShadow = "0 0 6px #fef08a";
      clipPath = "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)";
      dotSize = "10px";
    } else if (isSakura) {
      dotBg = cssColor;
      dotShadow = `0 0 6px ${glowColor}`;
      clipPath = "polygon(50% 0%, 80% 30%, 100% 60%, 80% 90%, 50% 100%, 20% 90%, 0% 60%, 20% 30%)";
      dotSize = "11px";
    } else if (isCandy) {
      dotBg = "#ffffff";
      dotShadow = `0 0 6px ${glowColor}`;
      borderRadius = "4px";
      dotSize = "10px";
    }

    return (
      <div
        style={{
          display: "grid",
          gridTemplate: "repeat(3, 1fr) / repeat(3, 1fr)",
          width: "100%",
          height: "100%",
          padding: "6px",
          boxSizing: "border-box",
        }}
      >
        {dots.map((d, i) => (
          <div
            key={i}
            style={{
              gridRow: d.row,
              gridColumn: d.col,
              width: dotSize,
              height: dotSize,
              background: dotBg,
              borderRadius: isSpace || isSakura ? undefined : borderRadius,
              boxShadow: dotShadow,
              clipPath,
              alignSelf: "center",
              justifySelf: "center",
            }}
          />
        ))}
      </div>
    );
  };

  // Player-color themed 3D glossy cube by default
  let faceBg = `linear-gradient(145deg, ${lightStop} 0%, ${cssColor} 52%, ${darkStop} 100%)`;
  let faceBorder = `1.5px solid ${borderStop}`;
  let faceShadow = `0 0 14px ${glowColor}, inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -3px 5px rgba(0,0,0,0.38)`;

  if (themeStyle === "forest") {
    faceBg = `linear-gradient(135deg, ${cssColor}dd 0%, #92400e 100%)`;
    faceBorder = "1.5px solid #78350f";
    faceShadow = "inset 0 2px 4px rgba(251, 191, 36, 0.25), inset 0 -2px 4px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3)";
  } else if (themeStyle === "space") {
    faceBg = `radial-gradient(circle, ${cssColor}dd 0%, #1e1b4b 100%)`;
    faceBorder = `1.5px solid ${borderStop}`;
    faceShadow = `0 0 14px ${glowColor}, inset 0 2px 4px rgba(255,255,255,0.3), inset 0 -2px 4px rgba(0,0,0,0.45)`;
  } else if (themeStyle === "sakura") {
    faceBg = `linear-gradient(135deg, #fff1f2 0%, ${lightStop} 100%)`;
    faceBorder = `2px solid ${cssColor}`;
    faceShadow = `0 0 12px ${glowColor}, inset 0 2px 4px white, inset 0 -2px 4px rgba(0,0,0,0.18)`;
  } else if (themeStyle === "candy") {
    faceBg = `linear-gradient(135deg, ${lightStop} 0%, ${cssColor} 60%, ${darkStop} 100%)`;
    faceBorder = `2px solid ${borderStop}`;
    faceShadow = `0 0 14px ${glowColor}, inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -2px 4px rgba(0,0,0,0.35)`;
  }

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      aria-label={`Roll ${color} Dice`}
      className={`relative rounded-xl transition-transform ${!disabled ? "hover:scale-105 cursor-pointer" : "opacity-75 cursor-not-allowed"}`}
      style={{
        width: "80px",
        height: "80px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        perspective: "600px",
        margin: "0.25rem 0",
        background: !disabled
          ? `radial-gradient(circle, ${glowColor} 0%, transparent 72%)`
          : "transparent",
        border: "none",
        outline: "none",
      }}
    >
      <style>{`
        @keyframes dice-3d-spin {
          0% { transform: rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
          100% { transform: rotateX(720deg) rotateY(1080deg) rotateZ(360deg); }
        }
        .dice-3d-cube {
          width: 50px;
          height: 50px;
          position: relative;
          transform-style: preserve-3d;
          transition: transform 0.6s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .dice-3d-cube.spinning {
          animation: dice-3d-spin 0.6s infinite linear;
        }
        .dice-3d-face {
          position: absolute;
          width: 50px;
          height: 50px;
          border-radius: 8px;
          backface-visibility: hidden;
        }
      `}</style>

      <div
        className={`dice-3d-cube ${isRolling ? "spinning" : ""}`}
        style={{
          transform: isRolling ? undefined : getRotation(value),
        }}
      >
        {/* Face 1 (Front) */}
        <div className="dice-3d-face" style={{ background: faceBg, border: faceBorder, boxShadow: faceShadow, transform: "rotateY(0deg) translateZ(25px)" }}>
          {renderFaceDots(1)}
        </div>
        {/* Face 6 (Back) */}
        <div className="dice-3d-face" style={{ background: faceBg, border: faceBorder, boxShadow: faceShadow, transform: "rotateY(180deg) translateZ(25px)" }}>
          {renderFaceDots(6)}
        </div>
        {/* Face 4 (Left) */}
        <div className="dice-3d-face" style={{ background: faceBg, border: faceBorder, boxShadow: faceShadow, transform: "rotateY(-90deg) translateZ(25px)" }}>
          {renderFaceDots(4)}
        </div>
        {/* Face 3 (Right) */}
        <div className="dice-3d-face" style={{ background: faceBg, border: faceBorder, boxShadow: faceShadow, transform: "rotateY(90deg) translateZ(25px)" }}>
          {renderFaceDots(3)}
        </div>
        {/* Face 2 (Top) */}
        <div className="dice-3d-face" style={{ background: faceBg, border: faceBorder, boxShadow: faceShadow, transform: "rotateX(90deg) translateZ(25px)" }}>
          {renderFaceDots(2)}
        </div>
        {/* Face 5 (Bottom) */}
        <div className="dice-3d-face" style={{ background: faceBg, border: faceBorder, boxShadow: faceShadow, transform: "rotateX(-90deg) translateZ(25px)" }}>
          {renderFaceDots(5)}
        </div>
      </div>
    </button>
  );
}
