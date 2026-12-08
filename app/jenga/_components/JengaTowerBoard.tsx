"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  RotateCcw,
  RotateCw,
  Compass,
  Gauge,
  AlertTriangle,
  Hand,
  ArrowUpFromLine,
  Trophy,
  Sparkles,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";
import {
  BlockDiagnostic,
  JengaBlock,
  JengaBoardState,
  JengaColor,
  WoodGrain,
  getExtractableBlockIds,
} from "../_lib/jengaEngine";

export const JENGA_COLOR_META: Record<
  JengaColor,
  { label: string; hex: string; badge: string; ring: string }
> = {
  RED: { label: "Red", hex: "#ef4444", badge: "bg-red-500 text-white", ring: "ring-red-400" },
  BLUE: { label: "Blue", hex: "#3b82f6", badge: "bg-blue-500 text-white", ring: "ring-blue-400" },
  GREEN: { label: "Green", hex: "#10b981", badge: "bg-emerald-500 text-white", ring: "ring-emerald-400" },
  YELLOW: { label: "Yellow", hex: "#eab308", badge: "bg-amber-400 text-slate-950", ring: "ring-amber-300" },
  PURPLE: { label: "Purple", hex: "#a855f7", badge: "bg-purple-500 text-white", ring: "ring-purple-400" },
  ORANGE: { label: "Orange", hex: "#f97316", badge: "bg-orange-500 text-white", ring: "ring-orange-400" },
};

const WOOD_PALETTE: Record<WoodGrain, { top: string; end: string; side: string; grain: string }> = {
  maple: { top: "#e7be89", end: "#be864b", side: "#d39e63", grain: "#b77f45" },
  oak: { top: "#dcac73", end: "#ae753e", side: "#c48d53", grain: "#9c6734" },
  birch: { top: "#f0cca0", end: "#c8965d", side: "#deb078", grain: "#b9864e" },
  teak: { top: "#cf985c", end: "#9c6230", side: "#b77d42", grain: "#865225" },
};

const SLOT_COORDS = [-1.0, 0.0, 1.0];
const BLOCK_HEIGHT = 0.56;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedBox {
  id: string;
  block?: JengaBlock;
  depth: number;
  faces: Array<{
    points: string;
    fill: string;
    stroke: string;
    strokeWidth: number;
  }>;
  topCenter: { x: number; y: number };
  extractable: boolean;
  diagnostic?: BlockDiagnostic;
  isGhostSlot?: boolean;
  ghostSlotIndex?: number;
}

interface CollapseShard {
  id: string;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  delay: number;
}

interface JengaTowerBoardProps {
  boardState: JengaBoardState;
  playerNames: Partial<Record<JengaColor, string>>;
  myColor?: JengaColor;
  canAct: boolean;
  onExtract: (blockId: string, precision: number) => void;
  onPlace: (slot: number) => void;
  onRestart?: () => void;
}

export function JengaTowerBoard({
  boardState,
  playerNames,
  myColor,
  canAct,
  onExtract,
  onPlace,
  onRestart,
}: JengaTowerBoardProps) {
  const [yawDeg, setYawDeg] = useState(38);
  const [pitchDeg, setPitchDeg] = useState(21);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [pullProgress, setPullProgress] = useState(0); // 0..100 slide out preview
  const [steadinessTarget, setSteadinessTarget] = useState(50);
  const [sweetSpotCursor, setSweetSpotCursor] = useState(50);
  const [pullDirectionSign, setPullDirectionSign] = useState<1 | -1>(1);
  const [collapseElapsed, setCollapseElapsed] = useState(0);

  const isDraggingOrbitRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; yaw: number; pitch: number }>({
    x: 0,
    y: 0,
    yaw: 38,
    pitch: 21,
  });

  // Oscillating steadiness needle when a block is selected for interactive skill pull
  useEffect(() => {
    if (!selectedBlockId || !canAct || boardState.phase !== "selecting") {
      return;
    }
    const diag = boardState.diagnostics?.[selectedBlockId];
    const tightness = diag?.tightness ?? 0.5;
    const speed = 2.0 + tightness * 2.2;
    let frameId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const val = 50 + Math.sin(t * speed) * 44;
      setSweetSpotCursor(val);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [selectedBlockId, canAct, boardState.phase, boardState.diagnostics]);

  // Animate collapsing blocks smoothly when tower topples
  useEffect(() => {
    if (boardState.phase !== "collapsed") {
      return;
    }
    let frameId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const sec = Math.min(2.6, (now - start) / 1000);
      setCollapseElapsed(sec);
      if (sec < 2.6) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [boardState.phase]);

  // Clear selection automatically when turn or phase transitions
  const activeSelectionId =
    canAct &&
    boardState.phase === "selecting" &&
    selectedBlockId &&
    boardState.blocks.some((b) => b.id === selectedBlockId)
      ? selectedBlockId
      : null;

  const extractableSet = useMemo(
    () => getExtractableBlockIds(boardState.blocks),
    [boardState.blocks]
  );

  // Deterministic collapse velocity profile per block
  const collapseShards = useMemo<Record<string, CollapseShard>>(() => {
    const out: Record<string, CollapseShard> = {};
    const cVec = boardState.stability?.collapseVector || [0.7, 0.5];
    const cLayer = boardState.stability?.collapseLayer ?? 4;
    boardState.blocks.forEach((b, idx) => {
      const hFactor = Math.max(0.2, (b.layer - cLayer + 4) / 12);
      const seedA = Math.sin((idx + 1) * 19.31) * 43758.5;
      const randA = (seedA - Math.floor(seedA)) * 2 - 1;
      const seedB = Math.cos((idx + 3) * 31.7) * 24634.6;
      const randB = (seedB - Math.floor(seedB)) * 2 - 1;
      out[b.id] = {
        id: b.id,
        vx: cVec[0] * (1.8 + hFactor * 1.4) + randA * 1.35,
        vy: Math.max(-0.4, randB * 0.7),
        vz: cVec[1] * (1.8 + hFactor * 1.4) + randB * 1.35,
        spin: randA * 1.2,
        delay: Math.max(0, (b.layer - cLayer) * 0.02),
      };
    });
    return out;
  }, [boardState.blocks, boardState.stability]);

  const towerHeightUnits = Math.max(18, boardState.towerHeight + 1) * BLOCK_HEIGHT;
  const yawRad = (yawDeg * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);

  // View vectors in world space:
  // Right = (cosY, 0, sinY)
  // Up = (sinY * sinP, cosP, -cosY * sinP)
  // CamDir (toward camera) = (-sinY * cosP, sinP, cosY * cosP)
  const camVec: Vec3 = {
    x: -sinY * cosP,
    y: sinP,
    z: cosY * cosP,
  };

  const scale = Math.min(34, 420 / Math.max(10.5, towerHeightUnits * 1.06));
  const svgW = 640;
  const svgH = 560;
  const originX = svgW / 2;
  const originY = svgH - 72;

  const projectPoint = (p: Vec3): { x: number; y: number; depth: number } => {
    const rx = p.x * cosY + p.z * sinY;
    const rz = -p.x * sinY + p.z * cosY;
    const depth = rz * cosP + p.y * sinP;
    const upCoord = p.y * cosP - rz * sinP;
    return {
      x: originX + rx * scale,
      y: originY - upCoord * scale,
      depth,
    };
  };

  const buildBoxFaces = (
    cx: number,
    cy: number,
    cz: number,
    hx: number,
    hy: number,
    hz: number,
    colors: { top: string; end: string; side: string },
    stroke: string,
    strokeWidth: number,
    tiltX = 0,
    tiltZ = 0
  ) => {
    const verts: Vec3[] = [
      { x: cx - hx, y: cy - hy, z: cz - hz }, // 0
      { x: cx + hx, y: cy - hy, z: cz - hz }, // 1
      { x: cx + hx, y: cy - hy, z: cz + hz }, // 2
      { x: cx - hx, y: cy - hy, z: cz + hz }, // 3
      { x: cx - hx, y: cy + hy, z: cz - hz }, // 4
      { x: cx + hx, y: cy + hy, z: cz - hz }, // 5
      { x: cx + hx, y: cy + hy, z: cz + hz }, // 6
      { x: cx - hx, y: cy + hy, z: cz + hz }, // 7
    ].map((v) => ({
      x: v.x + (v.y - cy) * tiltX,
      y: v.y,
      z: v.z + (v.y - cy) * tiltZ,
    }));

    const projected = verts.map(projectPoint);
    const faceDefs: Array<{ idx: [number, number, number, number]; n: Vec3; fill: string }> = [
      { idx: [4, 5, 6, 7], n: { x: 0, y: 1, z: 0 }, fill: colors.top },
      { idx: [3, 2, 6, 7], n: { x: 0, y: 0, z: 1 }, fill: colors.side },
      { idx: [0, 1, 5, 4], n: { x: 0, y: 0, z: -1 }, fill: colors.side },
      { idx: [1, 2, 6, 5], n: { x: 1, y: 0, z: 0 }, fill: colors.end },
      { idx: [0, 3, 7, 4], n: { x: -1, y: 0, z: 0 }, fill: colors.end },
    ];

    const faces = faceDefs
      .filter((f) => f.n.x * camVec.x + f.n.y * camVec.y + f.n.z * camVec.z > -0.02)
      .map((f) => ({
        points: f.idx.map((i) => `${projected[i].x.toFixed(1)},${projected[i].y.toFixed(1)}`).join(" "),
        fill: f.fill,
        stroke,
        strokeWidth,
      }));

    const topP = projectPoint({ x: cx, y: cy + hy, z: cz });
    const depth = cx * camVec.x + cy * camVec.y + cz * camVec.z;
    return { faces, topCenter: { x: topP.x, y: topP.y }, depth };
  };

  // Pedestal base slab (y in [-0.35, 0])
  const pedestal = useMemo(() => {
    return buildBoxFaces(
      0,
      -0.22,
      0,
      2.2,
      0.22,
      2.2,
      { top: "#3b2618", end: "#1f120b", side: "#2b1a10" },
      "#593923",
      1.2
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yawDeg, pitchDeg, scale]);

  // All rendered 3D blocks sorted back-to-front
  const projectedBoxes = useMemo<ProjectedBox[]>(() => {
    const items: ProjectedBox[] = [];
    const comX = boardState.stability?.comX || 0;
    const comZ = boardState.stability?.comZ || 0;

    for (const b of boardState.blocks) {
      const lateral = SLOT_COORDS[b.slot] ?? 0;
      const isEven = b.layer % 2 === 0;
      let cx = (isEven ? b.slideOffset : lateral) + b.jitterX;
      let cz = (isEven ? lateral : b.slideOffset) + b.jitterZ;
      let cy = b.layer * BLOCK_HEIGHT + BLOCK_HEIGHT / 2;

      // Upper tower subtle lean proportional to structural stress
      const heightRatio = b.layer / Math.max(1, boardState.towerHeight);
      const leanFactor = heightRatio * 0.36;
      cx += comX * leanFactor;
      cz += comZ * leanFactor;

      // Preview block slide-out during interactive pull
      if (activeSelectionId === b.id && pullProgress > 0) {
        const slideDist = (pullProgress / 100) * 2.55 * pullDirectionSign;
        if (isEven) cx += slideDist;
        else cz += slideDist;
      }

      // Collapse tumble trajectory
      let collapseTiltX = 0;
      let collapseTiltZ = 0;
      const activeCollapse = boardState.phase === "collapsed" ? collapseElapsed : 0;
      if (boardState.phase === "collapsed" && activeCollapse > 0) {
        const shard = collapseShards[b.id];
        if (shard) {
          const dt = Math.max(0, activeCollapse - shard.delay);
          cx += shard.vx * dt * 1.45;
          cz += shard.vz * dt * 1.45;
          cy = Math.max(0.28, cy + shard.vy * dt - 4.6 * dt * dt);
          collapseTiltX = shard.spin * Math.min(1.1, dt * 1.1);
          collapseTiltZ = -shard.spin * 0.7 * Math.min(1.1, dt * 1.1);
        }
      }

      const hx = isEven ? 1.48 : 0.48;
      const hz = isEven ? 0.48 : 1.48;
      const pal = WOOD_PALETTE[b.grain] || WOOD_PALETTE.maple;
      const isExtractable = canAct && boardState.phase === "selecting" && extractableSet.has(b.id);
      const isSelected = activeSelectionId === b.id;
      const isHovered = hoveredBlockId === b.id;
      const diag = boardState.diagnostics?.[b.id];

      let strokeColor = "#754720";
      let strokeW = 0.9;
      let faceColors = { top: pal.top, end: pal.end, side: pal.side };

      if (isSelected) {
        strokeColor = "#fbbf24";
        strokeW = 2.2;
        faceColors = { top: "#fde68a", end: "#d97706", side: "#f59e0b" };
      } else if (isHovered && isExtractable) {
        if (diag?.grip === "Critical") {
          strokeColor = "#fb7185";
          faceColors = { top: "#fda4af", end: "#be123c", side: "#f43f5e" };
        } else if (diag?.grip === "Heavy") {
          strokeColor = "#fb923c";
          faceColors = { top: "#fdba74", end: "#c2410c", side: "#f97316" };
        } else {
          strokeColor = "#34d399";
          faceColors = { top: "#a7f3d0", end: "#047857", side: "#34d399" };
        }
        strokeW = 1.9;
      }

      const box = buildBoxFaces(
        cx,
        cy,
        cz,
        hx,
        BLOCK_HEIGHT * 0.485,
        hz,
        faceColors,
        strokeColor,
        strokeW,
        collapseTiltX,
        collapseTiltZ
      );

      items.push({
        id: b.id,
        block: b,
        depth: box.depth + b.layer * 0.002,
        faces: box.faces,
        topCenter: box.topCenter,
        extractable: isExtractable,
        diagnostic: diag,
      });
    }

    // Floating placement ghost slots on top layer during placing phase
    if (boardState.phase === "placing" && boardState.heldBlock) {
      const targetLayer = boardState.placementTarget.layer;
      const isEven = targetLayer % 2 === 0;
      const hx = isEven ? 1.48 : 0.48;
      const hz = isEven ? 0.48 : 1.48;
      const cy = targetLayer * BLOCK_HEIGHT + BLOCK_HEIGHT / 2;

      for (const slot of boardState.placementTarget.openSlots) {
        const lat = SLOT_COORDS[slot];
        const cx = isEven ? 0 : lat;
        const cz = isEven ? lat : 0;
        const box = buildBoxFaces(
          cx,
          cy,
          cz,
          hx,
          BLOCK_HEIGHT * 0.485,
          hz,
          {
            top: canAct ? "rgba(52, 211, 153, 0.55)" : "rgba(148, 163, 184, 0.35)",
            end: canAct ? "rgba(16, 185, 129, 0.45)" : "rgba(100, 116, 139, 0.3)",
            side: canAct ? "rgba(16, 185, 129, 0.5)" : "rgba(100, 116, 139, 0.32)",
          },
          canAct ? "#34d399" : "#94a3b8",
          1.7
        );
        items.push({
          id: `ghost_slot_${slot}`,
          depth: box.depth + targetLayer * 0.002 + 0.01,
          faces: box.faces,
          topCenter: box.topCenter,
          extractable: false,
          isGhostSlot: true,
          ghostSlotIndex: slot,
        });
      }
    }

    items.sort((a, b) => a.depth - b.depth);
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    boardState.blocks,
    boardState.phase,
    boardState.heldBlock,
    boardState.placementTarget,
    boardState.stability,
    boardState.diagnostics,
    boardState.towerHeight,
    activeSelectionId,
    hoveredBlockId,
    pullProgress,
    pullDirectionSign,
    collapseElapsed,
    collapseShards,
    canAct,
    yawDeg,
    pitchDeg,
    scale,
  ]);

  const selectedBlock = useMemo(
    () => (activeSelectionId ? boardState.blocks.find((b) => b.id === activeSelectionId) || null : null),
    [activeSelectionId, boardState.blocks]
  );
  const selectedDiag = activeSelectionId ? boardState.diagnostics?.[activeSelectionId] : undefined;

  const inspectedId = hoveredBlockId || activeSelectionId;
  const inspectedBlock = inspectedId ? boardState.blocks.find((b) => b.id === inspectedId) || null : null;
  const inspectedDiag = inspectedId ? boardState.diagnostics?.[inspectedId] : undefined;

  const computedSkillPrecision = useMemo(() => {
    // Precision combines distance from sweet spot center (50) and current block tightness tolerance
    const dist = Math.abs(sweetSpotCursor - 50) / 50; // 0 = dead center, 1 = edge
    const steadyFactor = Math.max(0.45, 1 - dist * 0.48);
    return Math.round(steadyFactor * 100) / 100;
  }, [sweetSpotCursor]);

  const handleConfirmSkillPull = () => {
    if (!activeSelectionId || !canAct) return;
    onExtract(activeSelectionId, computedSkillPrecision);
    setSelectedBlockId(null);
    setPullProgress(0);
  };

  const handleSliderRelease = () => {
    if (!activeSelectionId || !canAct) return;
    if (pullProgress >= 75) {
      const dist = Math.abs(steadinessTarget - 50) / 50;
      const prec = Math.max(0.55, Math.min(0.99, 1 - dist * 0.42));
      onExtract(activeSelectionId, Math.round(prec * 100) / 100);
      setSelectedBlockId(null);
      setPullProgress(0);
    }
  };

  const turnColor = boardState.currentTurn;
  const turnMeta = turnColor ? JENGA_COLOR_META[turnColor] : null;
  const stabilityScore = boardState.stability?.stabilityScore ?? 100;

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left / Main 3D Tower Stage */}
      <div className="lg:col-span-8 flex flex-col gap-3">
        {/* Top Player Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {boardState.playerOrder.map((col) => {
            const meta = JENGA_COLOR_META[col];
            const isTurn = boardState.currentTurn === col && boardState.phase !== "collapsed";
            const isWin = boardState.winner === col;
            const isLose = boardState.loser === col;
            const name = playerNames[col] || meta.label;
            return (
              <div
                key={col}
                className={`rounded-xl px-3 py-2 border transition-all ${
                  isWin
                    ? "bg-emerald-500/15 border-emerald-500 shadow-lg shadow-emerald-500/20"
                    : isLose
                    ? "bg-rose-500/15 border-rose-500/50 opacity-80"
                    : isTurn
                    ? "bg-card border-amber-500 ring-2 ring-amber-400/40 shadow-md"
                    : "bg-card/80 border-border"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${meta.badge}`}>
                    {meta.label}
                  </span>
                  {myColor === col && (
                    <span className="text-[10px] font-bold text-amber-600 dark:text-amber-300 uppercase">You</span>
                  )}
                </div>
                <p className="text-xs font-semibold text-heading truncate mt-1" title={name}>
                  {name}
                </p>
              </div>
            );
          })}
        </div>

        {/* Turn Status & Camera Controls */}
        <div className="rounded-2xl bg-card/90 border border-border p-3 flex flex-wrap items-center justify-between gap-3 surface-3d">
          <div className="flex items-center gap-2.5 min-w-0">
            {boardState.phase === "collapsed" ? (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300 font-bold text-sm">
                <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                <span>
                  {boardState.winner
                    ? `${playerNames[boardState.winner] || JENGA_COLOR_META[boardState.winner].label} Wins!`
                    : "Tower Collapsed!"}
                </span>
              </div>
            ) : turnMeta ? (
              <>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${turnMeta.badge}`}>
                  {playerNames[turnColor!] || turnMeta.label}
                </span>
                <span className="text-xs sm:text-sm text-muted-foreground truncate">
                  {boardState.phase === "placing"
                    ? "Stack the pulled block onto a green top slot"
                    : canAct
                    ? "Click any wooden block below the top completed row to extract"
                    : "Waiting for opponent's pull..."}
                </span>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setYawDeg((d) => d - 30)}
              className="px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface-hover border border-border text-xs font-semibold text-foreground flex items-center gap-1 cursor-pointer"
              title="Rotate camera left"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Rotate L
            </button>
            <button
              type="button"
              onClick={() => {
                setYawDeg(38);
                setPitchDeg(21);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface-hover border border-border text-xs font-semibold text-foreground flex items-center gap-1 cursor-pointer"
              title="Reset view angle"
            >
              <Compass className="w-3.5 h-3.5" />
              {Math.round(((yawDeg % 360) + 360) % 360)}°
            </button>
            <button
              type="button"
              onClick={() => setYawDeg((d) => d + 30)}
              className="px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface-hover border border-border text-xs font-semibold text-foreground flex items-center gap-1 cursor-pointer"
              title="Rotate camera right"
            >
              Rotate R
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3D Isometric SVG Tower Canvas */}
        <div
          className="relative rounded-2xl bg-gradient-to-b from-board-canvas via-board-surface to-amber-500/10 border border-amber-500/25 overflow-hidden shadow-xl select-none"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).dataset.interactiveBlock === "true") return;
            isDraggingOrbitRef.current = true;
            dragStartRef.current = { x: e.clientX, y: e.clientY, yaw: yawDeg, pitch: pitchDeg };
          }}
          onPointerMove={(e) => {
            if (!isDraggingOrbitRef.current) return;
            const dx = e.clientX - dragStartRef.current.x;
            const dy = e.clientY - dragStartRef.current.y;
            setYawDeg(dragStartRef.current.yaw + dx * 0.45);
            setPitchDeg(Math.max(8, Math.min(42, dragStartRef.current.pitch + dy * 0.2)));
          }}
          onPointerUp={() => {
            isDraggingOrbitRef.current = false;
          }}
          onPointerLeave={() => {
            isDraggingOrbitRef.current = false;
          }}
        >
          {/* Floating Tower Stats Overlay */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
            <div className="px-3 py-1.5 rounded-xl bg-card/85 border border-border backdrop-blur-sm flex items-center gap-3 text-xs">
              <span className="text-amber-600 dark:text-amber-300 font-bold">Height: {boardState.towerHeight} Stories</span>
              <span className="text-subtle-foreground">·</span>
              <span className="text-foreground">Blocks: {boardState.blocks.length}</span>
              <span className="text-subtle-foreground">·</span>
              <span className="text-foreground">Moves: {boardState.movesCompleted}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-card/85 border border-border backdrop-blur-sm flex items-center gap-2 text-xs">
              <Gauge
                className={`w-4 h-4 ${
                  stabilityScore >= 65
                    ? "text-emerald-500 dark:text-emerald-400"
                    : stabilityScore >= 35
                    ? "text-amber-500 dark:text-amber-400"
                    : "text-rose-500 dark:text-rose-400"
                }`}
              />
              <span className="font-bold text-heading">Stability {stabilityScore}%</span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[460px] sm:h-[520px] cursor-grab active:cursor-grabbing"
          >
            <defs>
              <radialGradient id="stageGlow" cx="50%" cy="76%" r="55%">
                <stop offset="0%" stopColor="rgba(245, 158, 11, 0.24)" />
                <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
              </radialGradient>
            </defs>

            <rect x="0" y="0" width={svgW} height={svgH} fill="url(#stageGlow)" />

            {/* Hardwood Table Pedestal */}
            <g>
              {pedestal.faces.map((f, idx) => (
                <polygon
                  key={`ped_${idx}`}
                  points={f.points}
                  fill={f.fill}
                  stroke={f.stroke}
                  strokeWidth={f.strokeWidth}
                  strokeLinejoin="round"
                />
              ))}
            </g>

            {/* Depth-Sorted 3D Wooden Blocks + Top Placement Ghost Slots */}
            {projectedBoxes.map((box) => {
              if (box.isGhostSlot && box.ghostSlotIndex !== undefined) {
                return (
                  <g
                    key={box.id}
                    data-interactive-block="true"
                    className={canAct ? "cursor-pointer" : "pointer-events-none"}
                    onClick={() => {
                      if (canAct) onPlace(box.ghostSlotIndex!);
                    }}
                  >
                    {box.faces.map((f, fi) => (
                      <polygon
                        key={`${box.id}_f_${fi}`}
                        data-interactive-block="true"
                        points={f.points}
                        fill={f.fill}
                        stroke={f.stroke}
                        strokeWidth={f.strokeWidth}
                        strokeDasharray="4 2"
                        strokeLinejoin="round"
                      />
                    ))}
                    <text
                      x={box.topCenter.x}
                      y={box.topCenter.y + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#ecfdf5"
                      className="pointer-events-none select-none"
                    >
                      +{box.ghostSlotIndex + 1}
                    </text>
                  </g>
                );
              }

              return (
                <g
                  key={box.id}
                  data-interactive-block="true"
                  className={box.extractable ? "cursor-pointer" : "cursor-default"}
                  onMouseEnter={() => {
                    if (box.extractable) setHoveredBlockId(box.id);
                  }}
                  onMouseLeave={() => {
                    if (hoveredBlockId === box.id) setHoveredBlockId(null);
                  }}
                  onClick={() => {
                    if (!box.extractable || !box.block) return;
                    setSelectedBlockId(box.id);
                    setPullProgress(18);
                    setSteadinessTarget(50);
                  }}
                >
                  {box.faces.map((f, fi) => (
                    <polygon
                      key={`${box.id}_f_${fi}`}
                      data-interactive-block="true"
                      points={f.points}
                      fill={f.fill}
                      stroke={f.stroke}
                      strokeWidth={f.strokeWidth}
                      strokeLinejoin="round"
                    />
                  ))}
                </g>
              );
            })}
          </svg>

          {/* Collapse Victory Banner */}
          {boardState.phase === "collapsed" && (
            <div className="p-4 bg-rose-950/90 border-t border-rose-500/40 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  TIMBER! {boardState.stability?.collapseReason || "The Jenga tower collapsed!"}
                </p>
                <p className="text-xs text-rose-700 dark:text-rose-200 mt-0.5">{boardState.lastAction?.summary}</p>
              </div>
              {onRestart && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Stack New Tower
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Control Panel: Extraction Controls, Structural Scope & Log */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {/* Extraction / Placement Action Box */}
        <div className="rounded-2xl bg-card/95 border border-border p-4 flex flex-col gap-3 surface-3d">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
              <Hand className="w-4 h-4" />
              {boardState.phase === "placing"
                ? "Stack Block on Top"
                : boardState.phase === "collapsed"
                ? "Tower Toppled"
                : "Extract a Wooden Block"}
            </h3>
            {boardState.phase !== "collapsed" && (
              <span className="text-[11px] font-semibold text-muted-foreground">
                Top Safe Row: {Math.max(1, boardState.towerHeight - 1)}
              </span>
            )}
          </div>

          {boardState.phase === "placing" && boardState.heldBlock ? (
            <div className="flex flex-col gap-3">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
                <ArrowUpFromLine className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                <span>
                  Extracted smoothly from Layer {boardState.heldBlock.layer + 1}! Pick an open slot on Layer{" "}
                  <strong>{boardState.placementTarget.layer + 1}</strong>:
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((slot) => {
                  const open = boardState.placementTarget.openSlots.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={!open || !canAct}
                      onClick={() => onPlace(slot)}
                      className={`py-2.5 rounded-xl font-bold text-xs border transition-all ${
                        open && canAct
                          ? "bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-500 text-emerald-800 dark:text-emerald-100 cursor-pointer"
                          : "bg-surface-subtle border-border-subtle text-subtle-foreground cursor-not-allowed"
                      }`}
                    >
                      Slot {slot + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : selectedBlock && canAct && boardState.phase === "selecting" ? (
            <div className="flex flex-col gap-3">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                <div className="flex items-center justify-between font-bold text-amber-700 dark:text-amber-200">
                  <span>
                    Selected: Layer {selectedBlock.layer + 1} · Slot {selectedBlock.slot + 1}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] ${
                      selectedDiag?.grip === "Critical"
                        ? "bg-rose-500/20 text-rose-700 dark:text-rose-200"
                        : selectedDiag?.grip === "Heavy"
                        ? "bg-orange-500/20 text-orange-700 dark:text-orange-200"
                        : selectedDiag?.grip === "Snug"
                        ? "bg-amber-500/20 text-amber-800 dark:text-amber-200"
                        : "bg-emerald-500/20 text-emerald-700 dark:text-emerald-200"
                    }`}
                  >
                    {selectedDiag?.grip || "Snug"} Grip
                  </span>
                </div>
                <p className="text-muted-foreground mt-1">
                  Predicted stability after pull:{" "}
                  <strong>{selectedDiag?.safeAfterPull ? `${selectedDiag.postStability}%` : "LIKELY COLLAPSE!"}</strong>
                </p>
              </div>

              {/* Interactive Skill Sweet-Spot Pull */}
              <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-2">
                  <span>Steady Pull Timing</span>
                  <span className="font-bold text-amber-600 dark:text-amber-300">Precision {Math.round(computedSkillPrecision * 100)}%</span>
                </div>
                <div className="relative h-5 rounded-full bg-pill-bg overflow-hidden border border-border">
                  <div className="absolute inset-y-0 left-[35%] w-[30%] bg-emerald-500/30 border-x border-emerald-500/60" />
                  <div
                    className="absolute top-0.5 bottom-0.5 w-2 rounded-full bg-amber-500 shadow"
                    style={{ left: `calc(${Math.max(2, Math.min(96, sweetSpotCursor))}% - 4px)` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleConfirmSkillPull}
                  className="mt-2.5 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs cursor-pointer shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  Pull Block Smoothly ({Math.round(computedSkillPrecision * 100)}%)
                </button>
              </div>

              {/* Manual Slide-Out Extraction Slider */}
              <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
                  <span className="flex items-center gap-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Slide Out Preview ({pullProgress}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => setPullDirectionSign((s) => (s === 1 ? -1 : 1))}
                    className="text-amber-600 dark:text-amber-300 underline cursor-pointer"
                  >
                    Flip End
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={pullProgress}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPullProgress(v);
                    setSteadinessTarget(50 + Math.sin(v * 0.14) * 14);
                  }}
                  onMouseUp={handleSliderRelease}
                  onTouchEnd={handleSliderRelease}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <p className="text-[10px] text-subtle-foreground mt-1">
                  Drag past 75% and release to extract straight from the row.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedBlockId(null);
                  setPullProgress(0);
                }}
                className="text-xs text-muted-foreground hover:text-foreground underline self-center cursor-pointer"
              >
                Cancel & Inspect Another Block
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-muted-foreground leading-relaxed">
              {inspectedBlock && inspectedDiag ? (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-bold text-heading">
                    <span>
                      Hover: Layer {inspectedBlock.layer + 1} · Slot {inspectedBlock.slot + 1}
                    </span>
                    <span className="text-amber-600 dark:text-amber-300">{inspectedDiag.grip}</span>
                  </div>
                  <span className="text-muted-foreground">
                    Post-pull tower balance:{" "}
                    {inspectedDiag.safeAfterPull ? `${inspectedDiag.postStability}%` : "Danger — will tip!"}
                  </span>
                </div>
              ) : (
                <span>
                  Click any wooden block below the top completed row to test its grip tightness and pull it free. Drag on empty space to orbit the tower 360°.
                </span>
              )}
            </div>
          )}
        </div>

        {/* Center of Mass & Stability Meter */}
        <div className="rounded-2xl bg-card/95 border border-border p-4 flex items-center justify-between gap-4 surface-3d">
          <div className="flex-1">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-heading">
              Center of Mass Scope
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              Keep the golden plumb-bob inside the safe emerald zone.
            </p>
            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold text-foreground">
                Offset X: {boardState.stability?.comX?.toFixed(2) ?? "0.00"} · Z:{" "}
                {boardState.stability?.comZ?.toFixed(2) ?? "0.00"}
              </span>
            </div>
          </div>
          <div className="relative w-20 h-20 rounded-full bg-surface-subtle border border-border shrink-0 flex items-center justify-center">
            <div className="w-11 h-11 rounded-full border border-emerald-500/50 bg-emerald-500/10" />
            <div className="absolute inset-x-2 top-1/2 h-px bg-border" />
            <div className="absolute inset-y-2 left-1/2 w-px bg-border" />
            <div
              className="absolute w-3 h-3 rounded-full bg-amber-400 border border-white shadow"
              style={{
                left: `calc(50% + ${Math.max(-30, Math.min(30, (boardState.stability?.comX || 0) * 28))}px - 6px)`,
                top: `calc(50% + ${Math.max(-30, Math.min(30, (boardState.stability?.comZ || 0) * 28))}px - 6px)`,
              }}
            />
          </div>
        </div>

        {/* Tower Action Log */}
        <div className="rounded-2xl bg-card/95 border border-border p-4 surface-3d">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
            Tower Log
          </h4>
          <div className="max-h-40 overflow-y-auto flex flex-col gap-1.5 text-xs">
            {boardState.log.map((entry, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg ${
                  idx === 0
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-200 border border-amber-500/25"
                    : "text-muted-foreground bg-surface-subtle"
                }`}
              >
                {entry}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
