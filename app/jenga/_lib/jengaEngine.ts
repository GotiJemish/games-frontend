export type JengaColor = "RED" | "BLUE" | "GREEN" | "YELLOW" | "PURPLE" | "ORANGE";

export const JENGA_COLORS: JengaColor[] = ["RED", "BLUE", "GREEN", "YELLOW", "PURPLE", "ORANGE"];

export type WoodGrain = "maple" | "oak" | "birch" | "teak";

export interface JengaBlock {
  id: string;
  layer: number;
  slot: number;
  mass: number;
  friction: number;
  grain: WoodGrain;
  jitterX: number;
  jitterZ: number;
  slideOffset: number;
}

export interface JengaStability {
  stable: boolean;
  stabilityScore: number;
  collapseLayer: number | null;
  collapseReason: string | null;
  comX: number;
  comZ: number;
  layerStress: Record<string, number>;
  collapseVector: [number, number];
}

export interface BlockDiagnostic {
  grip: "Loose" | "Snug" | "Heavy" | "Critical";
  tightness: number;
  safeAfterPull: boolean;
  postStability: number;
  isLastInRow: boolean;
  isOuterPivot: boolean;
}

export interface JengaBoardState {
  game: "jenga";
  difficulty: string;
  playerOrder: JengaColor[];
  currentTurn: JengaColor | null;
  phase: "selecting" | "placing" | "collapsed";
  blocks: JengaBlock[];
  heldBlock: JengaBlock | null;
  topLayer: number;
  placementTarget: { layer: number; openSlots: number[] };
  movesCompleted: number;
  lastSafePlayer: JengaColor | null;
  winner: JengaColor | null;
  loser: JengaColor | null;
  lastAction?: {
    player: JengaColor | null;
    type: string;
    blockId?: string;
    fromLayer?: number;
    toLayer?: number;
    slot?: number;
    precision?: number;
    summary: string;
  };
  stability: JengaStability;
  diagnostics: Record<string, BlockDiagnostic>;
  towerHeight: number;
  turnWobble: number;
  log: string[];
}

const SLOT_COORDS = [-1.0, 0.0, 1.0];
const BLOCK_HALF_WIDTH = 0.5;
const BLOCK_HALF_LENGTH = 1.5;
const WOOD_GRAINS: WoodGrain[] = ["maple", "oak", "birch", "teak"];

function seededJitter(seed: number, amp: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const frac = s - Math.floor(s);
  return Math.round(((frac * 2 - 1) * amp) * 10000) / 10000;
}

export function groupByLayer(blocks: JengaBlock[]): Map<number, JengaBlock[]> {
  const map = new Map<number, JengaBlock[]>();
  for (const b of blocks) {
    const arr = map.get(b.layer) || [];
    arr.push(b);
    map.set(b.layer, arr);
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => a.slot - b.slot);
  }
  return map;
}

export function getTopLayerIndex(blocks: JengaBlock[]): number {
  if (!blocks.length) return 0;
  return Math.max(...blocks.map((b) => b.layer));
}

export function getHighestCompleteLayer(blocks: JengaBlock[]): number {
  const layers = groupByLayer(blocks);
  if (!layers.size) return 0;
  const top = Math.max(...layers.keys());
  const topBlocks = layers.get(top) || [];
  if (topBlocks.length >= 3) return top;
  return Math.max(0, top - 1);
}

export function getExtractableBlockIds(blocks: JengaBlock[]): Set<string> {
  const highestComplete = getHighestCompleteLayer(blocks);
  const out = new Set<string>();
  for (const b of blocks) {
    if (b.layer < highestComplete) out.add(b.id);
  }
  return out;
}

export function getAvailableTopSlots(blocks: JengaBlock[]): { layer: number; openSlots: number[] } {
  const layers = groupByLayer(blocks);
  if (!layers.size) return { layer: 0, openSlots: [0, 1, 2] };
  const top = Math.max(...layers.keys());
  const occupied = new Set((layers.get(top) || []).map((b) => b.slot));
  if (occupied.size >= 3) return { layer: top + 1, openSlots: [0, 1, 2] };
  return {
    layer: top,
    openSlots: [0, 1, 2].filter((s) => !occupied.has(s)),
  };
}

function blockCenter(b: JengaBlock): [number, number] {
  const lateral = SLOT_COORDS[b.slot] ?? 0;
  if (b.layer % 2 === 0) {
    return [b.slideOffset + b.jitterX, lateral + b.jitterZ];
  }
  return [lateral + b.jitterX, b.slideOffset + b.jitterZ];
}

function layerSupportBounds(layerBlocks: JengaBlock[], layerIdx: number): [number, number, number, number] {
  if (!layerBlocks.length) return [0, 0, 0, 0];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const b of layerBlocks) {
    const [cx, cz] = blockCenter(b);
    const hx = layerIdx % 2 === 0 ? BLOCK_HALF_LENGTH : BLOCK_HALF_WIDTH;
    const hz = layerIdx % 2 === 0 ? BLOCK_HALF_WIDTH : BLOCK_HALF_LENGTH;
    minX = Math.min(minX, cx - hx);
    maxX = Math.max(maxX, cx + hx);
    minZ = Math.min(minZ, cz - hz);
    maxZ = Math.max(maxZ, cz + hz);
  }
  return [minX, maxX, minZ, maxZ];
}

export function evaluateTowerStability(blocks: JengaBlock[], extraWobble = 0): JengaStability {
  const layers = groupByLayer(blocks);
  if (!layers.size) {
    return {
      stable: false,
      stabilityScore: 0,
      collapseLayer: 0,
      collapseReason: "No blocks remain in the tower.",
      comX: 0,
      comZ: 0,
      layerStress: {},
      collapseVector: [0.4, 0.3],
    };
  }

  const top = Math.max(...layers.keys());
  let totalMassAbove = 0;
  let momentXAbove = 0;
  let momentZAbove = 0;
  let minMargin = 1.0;
  let collapseLayer: number | null = null;
  let collapseReason: string | null = null;
  let collapseVector: [number, number] = [0, 0];
  const layerStress: Record<string, number> = {};

  for (let l = top; l >= 0; l--) {
    const lblks = layers.get(l) || [];
    if (!lblks.length) {
      return {
        stable: false,
        stabilityScore: 0,
        collapseLayer: l,
        collapseReason: `Layer ${l + 1} has zero supporting blocks left!`,
        comX: totalMassAbove ? momentXAbove / totalMassAbove : 0,
        comZ: totalMassAbove ? momentZAbove / totalMassAbove : 0,
        layerStress,
        collapseVector: [0.6, 0.4],
      };
    }

    if (totalMassAbove > 0) {
      const comX = momentXAbove / totalMassAbove;
      const comZ = momentZAbove / totalMassAbove;
      const [minX, maxX, minZ, maxZ] = layerSupportBounds(lblks, l);
      const effShrink = 0.06 + extraWobble * 0.22;
      const marginLeft = comX - minX - effShrink;
      const marginRight = maxX - comX - effShrink;
      const marginBack = comZ - minZ - effShrink;
      const marginFront = maxZ - comZ - effShrink;

      const worstX = Math.min(marginLeft, marginRight);
      const worstZ = Math.min(marginBack, marginFront);
      let worst = Math.min(worstX, worstZ);

      if (lblks.length === 1 && (lblks[0].slot === 0 || lblks[0].slot === 2) && top - l >= 1) {
        worst -= 0.12;
      }

      const stress = Math.max(0, Math.min(1, 1 - worst / 0.52));
      layerStress[String(l)] = Math.round(stress * 1000) / 1000;

      if (worst < minMargin) minMargin = worst;

      if (worst <= 0 && collapseLayer === null) {
        collapseLayer = l;
        const dx = worstX <= worstZ ? (marginLeft <= marginRight ? -1 : 1) : comX;
        const dz = worstZ < worstX ? (marginBack <= marginFront ? -1 : 1) : comZ;
        const norm = Math.hypot(dx, dz) || 1;
        collapseVector = [Math.round((dx / norm) * 1000) / 1000, Math.round((dz / norm) * 1000) / 1000];
        collapseReason =
          lblks.length === 1
            ? `Center of mass shifted past Layer ${l + 1}'s support edge!`
            : `Layer ${l + 1} lost balance under upper tower load!`;
      }
    } else {
      layerStress[String(l)] = 0.05;
    }

    for (const b of lblks) {
      const [bx, bz] = blockCenter(b);
      totalMassAbove += b.mass;
      momentXAbove += b.mass * bx;
      momentZAbove += b.mass * bz;
    }
  }

  const overallComX = totalMassAbove ? momentXAbove / totalMassAbove : 0;
  const overallComZ = totalMassAbove ? momentZAbove / totalMassAbove : 0;
  const score =
    collapseLayer === null ? Math.max(0, Math.min(100, Math.round(((minMargin / 0.45) * 100) * 10) / 10)) : 0;

  return {
    stable: collapseLayer === null,
    stabilityScore: score,
    collapseLayer,
    collapseReason,
    comX: Math.round(overallComX * 10000) / 10000,
    comZ: Math.round(overallComZ * 10000) / 10000,
    layerStress,
    collapseVector,
  };
}

export function computeBlockDiagnostics(blocks: JengaBlock[]): Record<string, BlockDiagnostic> {
  const extractable = getExtractableBlockIds(blocks);
  const top = getTopLayerIndex(blocks);
  const layers = groupByLayer(blocks);
  const diags: Record<string, BlockDiagnostic> = {};

  for (const b of blocks) {
    if (!extractable.has(b.id)) continue;
    const lblks = layers.get(b.layer) || [];
    const layersAbove = Math.max(0, top - b.layer);
    const loadFactor = (layersAbove / 18) * (3 / Math.max(1, lblks.length)) * b.friction;
    const remaining = blocks.filter((x) => x.id !== b.id);
    const sim = evaluateTowerStability(remaining, 0.04);

    let grip: BlockDiagnostic["grip"] = "Loose";
    if (!sim.stable) grip = "Critical";
    else if (loadFactor > 1.05) grip = "Heavy";
    else if (loadFactor > 0.55) grip = "Snug";

    diags[b.id] = {
      grip,
      tightness: Math.round(Math.min(1, loadFactor) * 100) / 100,
      safeAfterPull: sim.stable,
      postStability: sim.stabilityScore,
      isLastInRow: lblks.length === 1,
      isOuterPivot: lblks.length === 2 && b.slot === 1,
    };
  }
  return diags;
}

export function createInitialJengaBoard(playerOrder: JengaColor[], difficulty = "medium"): JengaBoardState {
  const blocks: JengaBlock[] = [];
  let num = 1;
  for (let layer = 0; layer < 18; layer++) {
    for (let slot = 0; slot < 3; slot++) {
      blocks.push({
        id: `b_${num}`,
        layer,
        slot,
        mass: Math.round((1 + seededJitter(num * 3, 0.05)) * 1000) / 1000,
        friction: Math.round((1 + seededJitter(num * 7, 0.12)) * 1000) / 1000,
        grain: WOOD_GRAINS[(num + layer) % WOOD_GRAINS.length],
        jitterX: seededJitter(num * 11, 0.032),
        jitterZ: seededJitter(num * 17, 0.032),
        slideOffset: seededJitter(num * 23, 0.036),
      });
      num++;
    }
  }
  const stability = evaluateTowerStability(blocks);
  const topLayer = getTopLayerIndex(blocks);
  const placementTarget = getAvailableTopSlots(blocks);
  return {
    game: "jenga",
    difficulty,
    playerOrder,
    currentTurn: playerOrder[0],
    phase: "selecting",
    blocks,
    heldBlock: null,
    topLayer,
    placementTarget,
    movesCompleted: 0,
    lastSafePlayer: null,
    winner: null,
    loser: null,
    lastAction: {
      player: null,
      type: "start",
      summary: "18-story hardwood tower stacked (54 blocks). Pull any block below the top completed row!",
    },
    stability,
    diagnostics: computeBlockDiagnostics(blocks),
    towerHeight: topLayer + 1,
    turnWobble: 0,
    log: ["54-block Jenga tower erected (18 stories). Extract from any layer below the highest completed row."],
  };
}

function nextPlayerColor(order: JengaColor[], current: JengaColor): JengaColor {
  if (!order.length) return current;
  const idx = order.indexOf(current);
  return order[(idx >= 0 ? idx + 1 : 0) % order.length];
}

export function applyJengaAction(
  board: JengaBoardState,
  playerColor: JengaColor,
  actionType: "extract" | "place",
  payload: { blockId?: string; precision?: number; slot?: number }
): { nextState: JengaBoardState; success: boolean; message: string } {
  if (board.phase === "collapsed" || board.winner) {
    return { nextState: board, success: false, message: "The tower has already collapsed!" };
  }
  if (board.currentTurn !== playerColor) {
    return { nextState: board, success: false, message: "It is not your turn!" };
  }

  const blocks = board.blocks.map((b) => ({ ...b }));

  if (actionType === "extract") {
    if (board.phase !== "selecting" || board.heldBlock) {
      return { nextState: board, success: false, message: "Stack your extracted block on top first!" };
    }
    const blockId = String(payload.blockId || "");
    const precision = Math.max(0, Math.min(1, Number(payload.precision ?? 0.88)));
    const extractable = getExtractableBlockIds(blocks);
    if (!extractable.has(blockId)) {
      return { nextState: board, success: false, message: "Pick a block strictly below the highest completed row." };
    }
    const idx = blocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return { nextState: board, success: false, message: "Block not found." };

    const [pulled] = blocks.splice(idx, 1);
    const slop = Math.max(0, 1 - precision) * (0.65 + 0.35 * pulled.friction);
    const wobble = Math.round(Math.min(0.45, slop * 0.32) * 10000) / 10000;

    if (slop > 0.08) {
      blocks.forEach((b, i) => {
        if (Math.abs(b.layer - pulled.layer) <= 2) {
          const sx = Math.random() < 0.5 ? -1 : 1;
          const sz = Math.random() < 0.5 ? -1 : 1;
          blocks[i] = {
            ...b,
            jitterX: Math.round(Math.max(-0.18, Math.min(0.18, b.jitterX + sx * slop * 0.032)) * 10000) / 10000,
            jitterZ: Math.round(Math.max(-0.18, Math.min(0.18, b.jitterZ + sz * slop * 0.032)) * 10000) / 10000,
          };
        }
      });
    }

    const stability = evaluateTowerStability(blocks, wobble);
    const placementTarget = getAvailableTopSlots(blocks);

    if (!stability.stable) {
      const winner =
        board.lastSafePlayer && board.lastSafePlayer !== playerColor
          ? board.lastSafePlayer
          : nextPlayerColor(board.playerOrder, playerColor);
      const msg = `TIMBER! ${playerColor} pulled from Layer ${pulled.layer + 1} and toppled the tower! ${winner} wins!`;
      return {
        success: true,
        message: msg,
        nextState: {
          ...board,
          blocks,
          heldBlock: pulled,
          phase: "collapsed",
          winner,
          loser: playerColor,
          currentTurn: null,
          turnWobble: wobble,
          stability,
          diagnostics: {},
          lastAction: { player: playerColor, type: "collapse", blockId, fromLayer: pulled.layer, summary: msg },
          log: [msg, ...board.log].slice(0, 30),
        },
      };
    }

    const msg = `${playerColor} pulled block from Layer ${pulled.layer + 1} (stability ${stability.stabilityScore}%). Stack it on top!`;
    return {
      success: true,
      message: msg,
      nextState: {
        ...board,
        blocks,
        heldBlock: pulled,
        phase: "placing",
        turnWobble: wobble,
        stability,
        placementTarget,
        diagnostics: {},
        lastAction: { player: playerColor, type: "extract", blockId, fromLayer: pulled.layer, precision, summary: msg },
        log: [msg, ...board.log].slice(0, 30),
      },
    };
  }

  if (actionType === "place") {
    if (board.phase !== "placing" || !board.heldBlock) {
      return { nextState: board, success: false, message: "Extract a block before stacking on top." };
    }
    const target = getAvailableTopSlots(blocks);
    const slot = payload.slot ?? target.openSlots[0];
    if (!target.openSlots.includes(slot)) {
      return { nextState: board, success: false, message: `Slot ${slot + 1} is already occupied.` };
    }
    const placed: JengaBlock = {
      ...board.heldBlock,
      layer: target.layer,
      slot,
      jitterX: Math.round((Math.random() * 0.04 - 0.02) * 10000) / 10000,
      jitterZ: Math.round((Math.random() * 0.04 - 0.02) * 10000) / 10000,
      slideOffset: Math.round((Math.random() * 0.04 - 0.02) * 10000) / 10000,
    };
    blocks.push(placed);

    const wobble = Math.round((board.turnWobble * 0.45 + 0.015) * 10000) / 10000;
    const stability = evaluateTowerStability(blocks, wobble);
    const topLayer = getTopLayerIndex(blocks);
    const nextTarget = getAvailableTopSlots(blocks);

    if (!stability.stable) {
      const winner =
        board.lastSafePlayer && board.lastSafePlayer !== playerColor
          ? board.lastSafePlayer
          : nextPlayerColor(board.playerOrder, playerColor);
      const msg = `CRASH! Placing on Layer ${target.layer + 1} tipped the balance! ${winner} wins!`;
      return {
        success: true,
        message: msg,
        nextState: {
          ...board,
          blocks,
          heldBlock: null,
          phase: "collapsed",
          winner,
          loser: playerColor,
          currentTurn: null,
          topLayer,
          towerHeight: topLayer + 1,
          stability,
          diagnostics: {},
          lastAction: { player: playerColor, type: "collapse", toLayer: target.layer, slot, summary: msg },
          log: [msg, ...board.log].slice(0, 30),
        },
      };
    }

    const nextTurn = nextPlayerColor(board.playerOrder, playerColor);
    const msg = `${playerColor} stacked onto Layer ${target.layer + 1} (Slot ${slot + 1}). Height: ${topLayer + 1} stories · Stability ${stability.stabilityScore}%.`;
    return {
      success: true,
      message: msg,
      nextState: {
        ...board,
        blocks,
        heldBlock: null,
        phase: "selecting",
        currentTurn: nextTurn,
        lastSafePlayer: playerColor,
        movesCompleted: board.movesCompleted + 1,
        topLayer,
        towerHeight: topLayer + 1,
        placementTarget: nextTarget,
        turnWobble: 0,
        stability,
        diagnostics: computeBlockDiagnostics(blocks),
        lastAction: { player: playerColor, type: "place", toLayer: target.layer, slot, summary: msg },
        log: [msg, ...board.log].slice(0, 30),
      },
    };
  }

  return { nextState: board, success: false, message: "Unknown action." };
}
