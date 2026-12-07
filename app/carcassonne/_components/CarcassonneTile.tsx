"use client";

import React from "react";
import {
  COLOR_STYLES,
  CarcColor,
  TILE_TEMPLATES,
  getRotatedFeatures,
} from "../_lib/carcassonneEngine";

interface CarcassonneTileProps {
  tileId: string;
  rot: number;
  meeple?: { owner: CarcColor; feature_id: string } | null;
  claimableFeatures?: string[];
  onClaimFeature?: (featureId: string) => void;
  sizeClass?: string;
}

const EDGE_MID: [number, number][] = [
  [50, 0],   // N
  [100, 50], // E
  [50, 100], // S
  [0, 50],   // W
];

export function CarcassonneTile({
  tileId,
  rot,
  meeple,
  claimableFeatures,
  onClaimFeature,
  sizeClass = "w-full h-full",
}: CarcassonneTileProps) {
  const tmpl = TILE_TEMPLATES[tileId];
  if (!tmpl) return null;

  const features = getRotatedFeatures(tileId, rot);

  // Render cities cleanly per city feature:
  // - Single edge city -> smooth arched bastion along that edge
  // - 2 adjacent edge city -> corner wedge
  // - 2 opposite edge city -> bridge band
  // - 3 or 4 edge city -> connected central castle minus non-city field cutouts
  const renderCityFeature = (f: ReturnType<typeof getRotatedFeatures>[number]) => {
    const edges = [...f.edges].sort((a, b) => a - b);
    const has = (e: number) => edges.includes(e);

    let shape: React.ReactNode = null;
    if (edges.length === 4) {
      shape = <rect x="0" y="0" width="100" height="100" fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />;
    } else if (edges.length === 3) {
      const miss = [0, 1, 2, 3].find((e) => !has(e))!;
      const archPaths: Record<number, string> = {
        0: "M0,100 L100,100 L100,0 Q50,42 0,0 Z",
        1: "M0,0 L100,0 Q58,50 100,100 L0,100 Z",
        2: "M0,0 L100,0 L100,100 Q50,58 0,100 Z",
        3: "M100,0 L100,100 L0,100 Q42,50 0,0 Z",
      };
      shape = <path d={archPaths[miss]} fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />;
    } else if (edges.length === 2) {
      if ((has(0) && has(2)) || (has(1) && has(3))) {
        shape = has(0)
          ? <path d="M0,0 L100,0 Q72,50 100,100 L0,100 Q28,50 0,0 Z" fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />
          : <path d="M0,0 Q50,28 100,0 L100,100 Q50,72 0,100 Z" fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />;
      } else {
        const cornerKey = edges.join(",");
        const cornerPaths: Record<string, string> = {
          "0,1": "M0,0 L100,0 L100,100 Q56,44 0,0 Z",
          "1,2": "M100,0 L100,100 L0,100 Q56,56 100,0 Z",
          "2,3": "M0,100 L100,100 Q44,56 0,0 Z",
          "0,3": "M0,0 L100,0 Q44,44 0,100 Z",
        };
        shape = <path d={cornerPaths[cornerKey]} fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />;
      }
    } else if (edges.length === 1) {
      const singlePaths: Record<number, string> = {
        0: "M0,0 L100,0 Q50,48 0,0 Z",
        1: "M100,0 L100,100 Q52,50 100,0 Z",
        2: "M0,100 L100,100 Q50,52 0,100 Z",
        3: "M0,0 L0,100 Q48,50 0,0 Z",
      };
      shape = <path d={singlePaths[edges[0]]} fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />;
    }

    return (
      <g key={f.id}>
        {shape}
        {f.pennant && (
          <g>
            <path
              d={`M${f.anchor[0] - 7},${f.anchor[1] - 9} L${f.anchor[0] + 7},${f.anchor[1] - 9} L${f.anchor[0] + 7},${f.anchor[1] + 2} L${f.anchor[0]},${f.anchor[1] + 9} L${f.anchor[0] - 7},${f.anchor[1] + 2} Z`}
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1.6"
            />
          </g>
        )}
      </g>
    );
  };

  const renderRoadFeature = (f: ReturnType<typeof getRotatedFeatures>[number]) => {
    const edges = f.edges;
    let d = "";
    if (edges.length === 2) {
      const [e1, e2] = edges;
      const [x1, y1] = EDGE_MID[e1];
      const [x2, y2] = EDGE_MID[e2];
      d = `M${x1},${y1} Q50,50 ${x2},${y2}`;
    } else if (edges.length === 1) {
      const [x1, y1] = EDGE_MID[edges[0]];
      const hasMon = features.some((ft) => ft.type === "monastery");
      const tx = hasMon ? 50 : x1 * 0.18 + 50 * 0.82;
      const ty = hasMon ? 50 : y1 * 0.18 + 50 * 0.82;
      d = `M${x1},${y1} L${tx},${ty}`;
    }
    return (
      <g key={f.id}>
        <path d={d} fill="none" stroke="#475569" strokeWidth="14" strokeLinecap="round" />
        <path d={d} fill="none" stroke="#e2e8f0" strokeWidth="8.5" strokeLinecap="round" />
      </g>
    );
  };

  const renderMonastery = (f: ReturnType<typeof getRotatedFeatures>[number]) => {
    const [cx, cy] = f.anchor;
    return (
      <g key={f.id}>
        <rect x={cx - 17} y={cy - 13} width="34" height="28" rx="4" fill="#991b1b" stroke="#fecaca" strokeWidth="2" />
        <polygon points={`${cx - 20},${cy - 8} ${cx},${cy - 24} ${cx + 20},${cy - 8}`} fill="#dc2626" stroke="#fee2e2" strokeWidth="1.6" />
        <rect x={cx - 5} y={cy + 3} width="10" height="12" rx="2" fill="#fef3c7" />
      </g>
    );
  };

  const activeFeatureAnchor = meeple
    ? features.find((f) => f.id === meeple.feature_id)?.anchor
    : null;

  return (
    <svg viewBox="0 0 100 100" className={sizeClass}>
      {/* Meadow Backdrop */}
      <rect x="0" y="0" width="100" height="100" fill="#15803d" />
      <circle cx="22" cy="78" r="2.5" fill="#22c55e" opacity="0.45" />
      <circle cx="78" cy="24" r="3" fill="#22c55e" opacity="0.45" />

      {/* Roads rendered under Cities/Monasteries */}
      {features.filter((f) => f.type === "road").map(renderRoadFeature)}

      {/* Junction plaza dot when >=3 road ends meet without continuous connection */}
      {features.filter((f) => f.type === "road" && f.edges.length === 1).length >= 3 && (
        <circle cx="50" cy="50" r="8.5" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
      )}

      {/* Cities */}
      {features.filter((f) => f.type === "city").map(renderCityFeature)}

      {/* Monastery */}
      {features.filter((f) => f.type === "monastery").map(renderMonastery)}

      {/* Subtle border */}
      <rect x="0.5" y="0.5" width="99" height="99" fill="none" stroke="rgba(15,23,42,0.45)" strokeWidth="1.2" />

      {/* Placed Meeple */}
      {meeple && activeFeatureAnchor && (
        <g>
          <circle
            cx={activeFeatureAnchor[0]}
            cy={activeFeatureAnchor[1]}
            r="11.5"
            fill={COLOR_STYLES[meeple.owner].fill}
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <text
            x={activeFeatureAnchor[0]}
            y={activeFeatureAnchor[1] + 4}
            textAnchor="middle"
            fill={meeple.owner === "YELLOW" ? "#0f172a" : "#ffffff"}
            fontSize="10"
            fontWeight="900"
            fontFamily="monospace"
          >
            M
          </text>
        </g>
      )}

      {/* Interactive Claim Feature Buttons during place_meeple phase */}
      {claimableFeatures &&
        onClaimFeature &&
        features
          .filter((f) => claimableFeatures.includes(f.id))
          .map((f) => (
            <g
              key={`claim-${f.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onClaimFeature(f.id);
              }}
              className="cursor-pointer"
            >
              <circle
                cx={f.anchor[0]}
                cy={f.anchor[1]}
                r="13"
                fill="rgba(34, 211, 238, 0.35)"
                stroke="#22d3ee"
                strokeWidth="2.5"
                strokeDasharray="3 2"
              />
              <circle cx={f.anchor[0]} cy={f.anchor[1]} r="5" fill="#facc15" />
            </g>
          ))}
    </svg>
  );
}
