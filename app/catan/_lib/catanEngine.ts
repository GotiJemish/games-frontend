export type CatanColor = "RED" | "BLUE" | "ORANGE" | "WHITE";
export type ResourceType = "wood" | "brick" | "sheep" | "wheat" | "ore";
export type TileResource = ResourceType | "desert";

export const RESOURCES: ResourceType[] = ["wood", "brick", "sheep", "wheat", "ore"];
export const CATAN_COLORS: CatanColor[] = ["RED", "BLUE", "ORANGE", "WHITE"];

export const RESOURCE_META: Record<
  TileResource,
  { label: string; fill: string; stroke: string; badge: string; emoji: string }
> = {
  wood: { label: "Wood", fill: "#1f6f3b", stroke: "#14532d", badge: "bg-emerald-700 text-emerald-100", emoji: "🌲" },
  brick: { label: "Brick", fill: "#b4472a", stroke: "#7c2d12", badge: "bg-orange-700 text-orange-100", emoji: "🧱" },
  sheep: { label: "Sheep", fill: "#74b83d", stroke: "#3f6212", badge: "bg-lime-600 text-lime-950", emoji: "🐑" },
  wheat: { label: "Wheat", fill: "#dfa322", stroke: "#854d0e", badge: "bg-amber-500 text-amber-950", emoji: "🌾" },
  ore: { label: "Ore", fill: "#64748b", stroke: "#334155", badge: "bg-slate-600 text-slate-100", emoji: "⛰️" },
  desert: { label: "Desert", fill: "#d6b984", stroke: "#926f34", badge: "bg-amber-200 text-amber-900", emoji: "🏜️" },
};

export const COLOR_STYLES: Record<
  CatanColor,
  { label: string; fill: string; stroke: string; pill: string; dot: string }
> = {
  RED: {
    label: "Red",
    fill: "#ef4444",
    stroke: "#991b1b",
    pill: "bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-400",
    dot: "bg-red-500",
  },
  BLUE: {
    label: "Blue",
    fill: "#3b82f6",
    stroke: "#1e40af",
    pill: "bg-blue-500/15 border-blue-500/40 text-blue-600 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  ORANGE: {
    label: "Orange",
    fill: "#f97316",
    stroke: "#9a3412",
    pill: "bg-orange-500/15 border-orange-500/40 text-orange-600 dark:text-orange-400",
    dot: "bg-orange-500",
  },
  WHITE: {
    label: "White",
    fill: "#f8fafc",
    stroke: "#475569",
    pill: "bg-slate-200/80 dark:bg-slate-700/40 border-slate-400/50 text-slate-800 dark:text-slate-100",
    dot: "bg-slate-200 border border-slate-500",
  },
};

export interface CatanHex {
  id: number;
  q: number;
  r: number;
  resource: TileResource;
  number: number | null;
}

export interface CatanPlayerState {
  resources: Record<ResourceType, number>;
  dev_cards: string[];
  new_dev_cards: string[];
  knights: number;
  vp_cards_played: number;
  vp: number;
}

export interface CatanBoardState {
  hexes: CatanHex[];
  robber_hex: number;
  settlements: Record<string, { color: CatanColor; type: "settlement" | "city" }>;
  roads: Record<string, CatanColor>;
  players: Record<string, CatanPlayerState>;
  turn_order: CatanColor[];
  setup_order: CatanColor[];
  setup_index: number;
  phase: "setup_settlement" | "setup_road" | "roll" | "robber" | "main";
  post_robber_phase?: string;
  pending_setup_vertex: number | null;
  free_roads_left: number;
  played_dev_this_turn: boolean;
  last_dice: [number, number] | null;
  dev_deck: string[];
  longest_road_holder: CatanColor | null;
  longest_road_length: number;
  largest_army_holder: CatanColor | null;
  difficulty?: string;
  winner?: CatanColor | null;
}

export interface TopoVertex {
  id: number;
  x: number;
  y: number;
  adj_hexes: number[];
  adj_vertices: number[];
  adj_edges: number[];
}

export interface TopoEdge {
  id: number;
  v1: number;
  v2: number;
}

export interface TopoPort {
  id: number;
  type: string;
  edge: number;
  vertices: [number, number];
  x: number;
  y: number;
}

const HEX_SIZE = 60;
const PORT_TYPES = ["3:1", "wood", "3:1", "brick", "3:1", "ore", "3:1", "wheat", "sheep"];
const PORT_EDGE_INDICES = [0, 3, 6, 10, 13, 17, 20, 23, 27];

export const HEX_COORDS: [number, number][] = (() => {
  const coords: [number, number][] = [];
  for (let r = -2; r <= 2; r++) {
    const qMin = Math.max(-2, -r - 2);
    const qMax = Math.min(2, -r + 2);
    for (let q = qMin; q <= qMax; q++) coords.push([q, r]);
  }
  return coords;
})();

export const CATAN_TOPOLOGY = (() => {
  const vertexMap = new Map<string, number>();
  const keyToPt = new Map<string, [number, number]>();
  const hexCenters: [number, number][] = [];
  const hexCornerKeys: string[][] = [];

  for (const [q, r] of HEX_COORDS) {
    const cx = HEX_SIZE * Math.sqrt(3) * (q + r / 2);
    const cy = HEX_SIZE * 1.5 * r;
    hexCenters.push([Math.round(cx * 100) / 100, Math.round(cy * 100) / 100]);
    const corners: string[] = [];
    for (let k = 0; k < 6; k++) {
      const ang = ((60 * k + 30) * Math.PI) / 180;
      const vx = Math.round(cx + HEX_SIZE * Math.cos(ang));
      const vy = Math.round(cy + HEX_SIZE * Math.sin(ang));
      const key = `${vx},${vy}`;
      corners.push(key);
      if (!vertexMap.has(key)) {
        vertexMap.set(key, -1);
        keyToPt.set(key, [vx, vy]);
      }
    }
    hexCornerKeys.push(corners);
  }

  const sortedKeys = Array.from(vertexMap.keys()).sort((a, b) => {
    const [ax, ay] = keyToPt.get(a)!;
    const [bx, by] = keyToPt.get(b)!;
    return ay !== by ? ay - by : ax - bx;
  });

  const vertices: TopoVertex[] = sortedKeys.map((key, idx) => {
    vertexMap.set(key, idx);
    const [x, y] = keyToPt.get(key)!;
    return { id: idx, x, y, adj_hexes: [], adj_vertices: [], adj_edges: [] };
  });

  const edgeHexCounts = new Map<string, number>();
  const edgeKeys = new Set<string>();

  hexCornerKeys.forEach((corners, hIdx) => {
    const vIds = corners.map((k) => vertexMap.get(k)!);
    for (let k = 0; k < 6; k++) {
      const v1 = vIds[k];
      const v2 = vIds[(k + 1) % 6];
      if (!vertices[v1].adj_hexes.includes(hIdx)) {
        vertices[v1].adj_hexes.push(hIdx);
      }
      const a = Math.min(v1, v2);
      const b = Math.max(v1, v2);
      const ekey = `${a}-${b}`;
      edgeHexCounts.set(ekey, (edgeHexCounts.get(ekey) ?? 0) + 1);
      edgeKeys.add(ekey);
    }
  });

  const sortedEdgePairs = Array.from(edgeKeys)
    .map((k) => k.split("-").map(Number) as [number, number])
    .sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));

  const edges: TopoEdge[] = sortedEdgePairs.map(([v1, v2], eIdx) => {
    vertices[v1].adj_vertices.push(v2);
    vertices[v2].adj_vertices.push(v1);
    vertices[v1].adj_edges.push(eIdx);
    vertices[v2].adj_edges.push(eIdx);
    return { id: eIdx, v1, v2 };
  });

  const boundaryEdges: { ang: number; eIdx: number; v1: number; v2: number; mx: number; my: number }[] = [];
  for (const e of edges) {
    if ((edgeHexCounts.get(`${e.v1}-${e.v2}`) ?? 0) === 1) {
      const p1 = vertices[e.v1];
      const p2 = vertices[e.v2];
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      boundaryEdges.push({ ang: Math.atan2(my, mx), eIdx: e.id, v1: e.v1, v2: e.v2, mx, my });
    }
  }
  boundaryEdges.sort((a, b) => a.ang - b.ang);

  const ports: TopoPort[] = [];
  PORT_EDGE_INDICES.forEach((bPos, pIdx) => {
    const b = boundaryEdges[bPos];
    if (b) {
      const dist = Math.hypot(b.mx, b.my) || 1;
      const px = Math.round(((b.mx * (dist + 36)) / dist) * 10) / 10;
      const py = Math.round(((b.my * (dist + 36)) / dist) * 10) / 10;
      ports.push({ id: pIdx, type: PORT_TYPES[pIdx], edge: b.eIdx, vertices: [b.v1, b.v2], x: px, y: py });
    }
  });

  return { hexCenters, vertices, edges, ports };
})();

export function getPlayerTradeRate(state: CatanBoardState, color: CatanColor, giveRes: ResourceType): number {
  let rate = 4;
  for (const port of CATAN_TOPOLOGY.ports) {
    const [v1, v2] = port.vertices;
    const ownsPort = state.settlements[String(v1)]?.color === color || state.settlements[String(v2)]?.color === color;
    if (!ownsPort) continue;
    if (port.type === giveRes) return 2;
    if (port.type === "3:1") rate = Math.min(rate, 3);
  }
  return rate;
}

export function canPlaceSettlementSetup(state: CatanBoardState, vId: number): boolean {
  if (state.settlements[String(vId)]) return false;
  return !CATAN_TOPOLOGY.vertices[vId].adj_vertices.some((nv) => Boolean(state.settlements[String(nv)]));
}

export function canBuildSettlement(state: CatanBoardState, color: CatanColor, vId: number): boolean {
  if (!canPlaceSettlementSetup(state, vId)) return false;
  return CATAN_TOPOLOGY.vertices[vId].adj_edges.some((eid) => state.roads[String(eid)] === color);
}

export function canBuildRoad(
  state: CatanBoardState,
  color: CatanColor,
  eId: number,
  mustTouchVertex: number | null = null
): boolean {
  if (state.roads[String(eId)]) return false;
  const { v1, v2 } = CATAN_TOPOLOGY.edges[eId];
  if (mustTouchVertex !== null) return v1 === mustTouchVertex || v2 === mustTouchVertex;

  for (const v of [v1, v2]) {
    const occ = state.settlements[String(v)];
    if (occ && occ.color === color) return true;
    if (occ && occ.color !== color) continue;
    if (CATAN_TOPOLOGY.vertices[v].adj_edges.some((ae) => ae !== eId && state.roads[String(ae)] === color)) {
      return true;
    }
  }
  return false;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function computeLongestRoadLength(state: CatanBoardState, color: CatanColor): number {
  const adj = new Map<number, { eid: number; nextV: number }[]>();
  for (const [eidStr, col] of Object.entries(state.roads)) {
    if (col !== color) continue;
    const eid = Number(eidStr);
    const { v1, v2 } = CATAN_TOPOLOGY.edges[eid];
    if (!adj.has(v1)) adj.set(v1, []);
    if (!adj.has(v2)) adj.set(v2, []);
    adj.get(v1)!.push({ eid, nextV: v2 });
    adj.get(v2)!.push({ eid, nextV: v1 });
  }
  const used = new Set<number>();
  const dfs = (v: number, depth: number): number => {
    const occ = state.settlements[String(v)];
    if (depth > 0 && occ && occ.color !== color) return 0;
    let best = 0;
    for (const { eid, nextV } of adj.get(v) ?? []) {
      if (used.has(eid)) continue;
      used.add(eid);
      best = Math.max(best, 1 + dfs(nextV, depth + 1));
      used.delete(eid);
    }
    return best;
  };
  let best = 0;
  for (const v of adj.keys()) best = Math.max(best, dfs(v, 0));
  return best;
}

function updateAwardsAndVp(state: CatanBoardState): CatanColor | null {
  let lrHolder = state.longest_road_holder;
  const roadLens: Record<string, number> = {};
  for (const col of state.turn_order) roadLens[col] = computeLongestRoadLength(state, col);
  let lrLen = lrHolder ? roadLens[lrHolder] : 0;
  if (lrHolder && lrLen < 5) {
    lrHolder = null;
    lrLen = 0;
  }
  let bestCol: CatanColor | null = null;
  let bestLen = 4;
  for (const col of state.turn_order) {
    if (roadLens[col] > bestLen) {
      bestLen = roadLens[col];
      bestCol = col;
    } else if (roadLens[col] === bestLen && col === lrHolder) {
      bestCol = lrHolder;
    }
  }
  if (bestCol && (!lrHolder || bestLen > lrLen)) {
    state.longest_road_holder = bestCol;
    state.longest_road_length = bestLen;
  } else if (lrHolder) {
    state.longest_road_length = lrLen;
  } else {
    state.longest_road_holder = null;
    state.longest_road_length = 0;
  }

  let laHolder = state.largest_army_holder;
  let laCnt = laHolder ? state.players[laHolder]?.knights ?? 0 : 0;
  for (const col of state.turn_order) {
    const k = state.players[col].knights;
    if (k >= 3 && (!laHolder || k > laCnt)) {
      laHolder = col;
      laCnt = k;
    }
  }
  state.largest_army_holder = laHolder;

  let winner: CatanColor | null = null;
  for (const col of state.turn_order) {
    let vp = 0;
    for (const s of Object.values(state.settlements)) {
      if (s.color === col) vp += s.type === "city" ? 2 : 1;
    }
    if (state.longest_road_holder === col) vp += 2;
    if (state.largest_army_holder === col) vp += 2;
    vp += state.players[col].dev_cards.filter((c) => c === "victory_point").length;
    state.players[col].vp = vp;
    if (vp >= 10) winner = col;
  }
  state.winner = winner;
  return winner;
}

export function createInitialCatanState(colors: CatanColor[]): CatanBoardState {
  const tiles = shuffle<TileResource>([
    "wood", "wood", "wood", "wood",
    "brick", "brick", "brick",
    "sheep", "sheep", "sheep", "sheep",
    "wheat", "wheat", "wheat", "wheat",
    "ore", "ore", "ore",
    "desert",
  ]);
  const numbers = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]);
  let robberHex = 0;
  let numIdx = 0;
  const hexes: CatanHex[] = HEX_COORDS.map(([q, r], id) => {
    const res = tiles[id];
    if (res === "desert") {
      robberHex = id;
      return { id, q, r, resource: res, number: null };
    }
    return { id, q, r, resource: res, number: numbers[numIdx++] };
  });

  const devDeck = shuffle([
    ...Array(14).fill("knight"),
    ...Array(5).fill("victory_point"),
    ...Array(2).fill("road_building"),
    ...Array(2).fill("year_of_plenty"),
    ...Array(2).fill("monopoly"),
  ]);

  const players: Record<string, CatanPlayerState> = {};
  for (const col of colors) {
    players[col] = {
      resources: { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 },
      dev_cards: [],
      new_dev_cards: [],
      knights: 0,
      vp_cards_played: 0,
      vp: 0,
    };
  }

  return {
    hexes,
    robber_hex: robberHex,
    settlements: {},
    roads: {},
    players,
    turn_order: [...colors],
    setup_order: [...colors, ...[...colors].reverse()],
    setup_index: 0,
    phase: "setup_settlement",
    post_robber_phase: "main",
    pending_setup_vertex: null,
    free_roads_left: 0,
    played_dev_this_turn: false,
    last_dice: null,
    dev_deck: devDeck,
    longest_road_holder: null,
    longest_road_length: 0,
    largest_army_holder: null,
    winner: null,
  };
}

export function executeLocalCatanAction(
  prev: CatanBoardState,
  color: CatanColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: CatanBoardState; message: string; nextTurn: CatanColor } | { error: string } {
  const state: CatanBoardState = JSON.parse(JSON.stringify(prev));
  const pdata = state.players[color];

  if (actionType === "place_settlement") {
    if (state.phase !== "setup_settlement") return { error: "Not in setup settlement phase." };
    const vId = Number(payload.vertex_id);
    if (!canPlaceSettlementSetup(state, vId)) return { error: "Invalid settlement spot (Distance Rule)." };
    state.settlements[String(vId)] = { color, type: "settlement" };
    state.pending_setup_vertex = vId;
    state.phase = "setup_road";
    let msg = `${color} placed starting settlement`;
    if (state.setup_index >= state.turn_order.length) {
      const gained: string[] = [];
      for (const hid of CATAN_TOPOLOGY.vertices[vId].adj_hexes) {
        const res = state.hexes[hid].resource;
        if (res !== "desert") {
          pdata.resources[res] += 1;
          gained.push(res);
        }
      }
      if (gained.length > 0) msg += ` (+${gained.join(", ")})`;
    }
    updateAwardsAndVp(state);
    return { state, message: msg, nextTurn: color };
  }

  if (actionType === "place_road") {
    if (state.phase !== "setup_road") return { error: "Not in setup road phase." };
    const eId = Number(payload.edge_id);
    if (!canBuildRoad(state, color, eId, state.pending_setup_vertex)) {
      return { error: "Setup road must connect to your new settlement." };
    }
    state.roads[String(eId)] = color;
    state.pending_setup_vertex = null;
    state.setup_index += 1;
    updateAwardsAndVp(state);
    if (state.setup_index < state.setup_order.length) {
      state.phase = "setup_settlement";
      return { state, message: `${color} placed starting road.`, nextTurn: state.setup_order[state.setup_index] };
    }
    state.phase = "roll";
    return { state, message: `${color} finished setup! Roll dice to begin.`, nextTurn: state.turn_order[0] };
  }

  if (actionType === "roll_dice") {
    if (state.phase !== "roll") return { error: "Cannot roll dice right now." };
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const total = d1 + d2;
    state.last_dice = [d1, d2];

    if (total === 7) {
      const notes: string[] = [];
      for (const col of state.turn_order) {
        const pd = state.players[col];
        const cnt = RESOURCES.reduce((acc, r) => acc + pd.resources[r], 0);
        if (cnt > 7) {
          const drop = Math.floor(cnt / 2);
          for (let i = 0; i < drop; i++) {
            const maxR = RESOURCES.reduce((best, r) => (pd.resources[r] > pd.resources[best] ? r : best), RESOURCES[0]);
            if (pd.resources[maxR] > 0) pd.resources[maxR] -= 1;
          }
          notes.push(`${col} discarded ${drop}`);
        }
      }
      state.post_robber_phase = "main";
      state.phase = "robber";
      return {
        state,
        message: `${color} rolled 7 (${d1}+${d2})! Move the Robber${notes.length ? ` (${notes.join("; ")})` : ""}.`,
        nextTurn: color,
      };
    }

    const gains: Record<string, string[]> = {};
    for (const hx of state.hexes) {
      if (hx.number === total && hx.id !== state.robber_hex && hx.resource !== "desert") {
        for (const [vStr, s] of Object.entries(state.settlements)) {
          if (CATAN_TOPOLOGY.vertices[Number(vStr)].adj_hexes.includes(hx.id)) {
            const amt = s.type === "city" ? 2 : 1;
            state.players[s.color].resources[hx.resource] += amt;
            if (!gains[s.color]) gains[s.color] = [];
            gains[s.color].push(`+${amt} ${hx.resource}`);
          }
        }
      }
    }
    state.phase = "main";
    const summary = Object.entries(gains)
      .map(([c, g]) => `${c}: ${g.join(", ")}`)
      .join("; ");
    return {
      state,
      message: `${color} rolled ${total} (${d1}+${d2})${summary ? ` -> ${summary}` : " (No production)"}.`,
      nextTurn: color,
    };
  }

  if (actionType === "move_robber") {
    if (state.phase !== "robber") return { error: "Not in robber phase." };
    const hId = Number(payload.hex_id);
    if (hId === state.robber_hex) return { error: "Robber must move to a different hex." };
    state.robber_hex = hId;
    state.phase = (state.post_robber_phase as CatanBoardState["phase"]) || "main";
    state.post_robber_phase = "main";

    const victims = Array.from(
      new Set(
        Object.entries(state.settlements)
          .filter(([vStr, s]) => s.color !== color && CATAN_TOPOLOGY.vertices[Number(vStr)].adj_hexes.includes(hId))
          .map(([, s]) => s.color)
          .filter((vc) => RESOURCES.some((r) => state.players[vc].resources[r] > 0))
      )
    );
    if (victims.length > 0) {
      const victim = victims[0];
      const pool: ResourceType[] = [];
      for (const r of RESOURCES) {
        for (let i = 0; i < state.players[victim].resources[r]; i++) pool.push(r);
      }
      const stolen = pool[Math.floor(Math.random() * pool.length)];
      state.players[victim].resources[stolen] -= 1;
      pdata.resources[stolen] += 1;
      return { state, message: `${color} moved the Robber and stole 1 card from ${victim}.`, nextTurn: color };
    }
    return { state, message: `${color} moved the Robber.`, nextTurn: color };
  }

  if (state.phase !== "main") return { error: "Finish rolling or placing before taking main actions." };

  const pay = (cost: Partial<Record<ResourceType, number>>): boolean => {
    for (const [r, amt] of Object.entries(cost)) {
      if ((pdata.resources[r as ResourceType] ?? 0) < (amt ?? 0)) return false;
    }
    for (const [r, amt] of Object.entries(cost)) {
      pdata.resources[r as ResourceType] -= amt ?? 0;
    }
    return true;
  };

  if (actionType === "build_road") {
    const eId = Number(payload.edge_id);
    if (!canBuildRoad(state, color, eId)) return { error: "Invalid road placement." };
    if (Object.values(state.roads).filter((c) => c === color).length >= 15) return { error: "Max 15 roads reached." };
    if (state.free_roads_left > 0) {
      state.free_roads_left -= 1;
    } else if (!pay({ wood: 1, brick: 1 })) {
      return { error: "Need 1 Wood + 1 Brick." };
    }
    state.roads[String(eId)] = color;
    updateAwardsAndVp(state);
    return { state, message: `${color} built a Road.`, nextTurn: color };
  }

  if (actionType === "build_settlement") {
    const vId = Number(payload.vertex_id);
    if (!canBuildSettlement(state, color, vId)) return { error: "Invalid settlement spot." };
    if (Object.values(state.settlements).filter((s) => s.color === color && s.type === "settlement").length >= 5) {
      return { error: "Max 5 settlements reached." };
    }
    if (!pay({ wood: 1, brick: 1, sheep: 1, wheat: 1 })) return { error: "Need 1 Wood, 1 Brick, 1 Sheep, 1 Wheat." };
    state.settlements[String(vId)] = { color, type: "settlement" };
    updateAwardsAndVp(state);
    return { state, message: `${color} built a Settlement!`, nextTurn: color };
  }

  if (actionType === "build_city") {
    const vId = String(payload.vertex_id);
    const cur = state.settlements[vId];
    if (!cur || cur.color !== color || cur.type !== "settlement") return { error: "Select your own Settlement." };
    if (Object.values(state.settlements).filter((s) => s.color === color && s.type === "city").length >= 4) {
      return { error: "Max 4 cities reached." };
    }
    if (!pay({ wheat: 2, ore: 3 })) return { error: "Need 2 Wheat + 3 Ore." };
    cur.type = "city";
    updateAwardsAndVp(state);
    return { state, message: `${color} upgraded to a City!`, nextTurn: color };
  }

  if (actionType === "buy_dev_card") {
    if (state.dev_deck.length === 0) return { error: "Development deck is empty." };
    if (!pay({ sheep: 1, wheat: 1, ore: 1 })) return { error: "Need 1 Sheep, 1 Wheat, 1 Ore." };
    const card = state.dev_deck.pop()!;
    if (card === "victory_point") pdata.dev_cards.push(card);
    else pdata.new_dev_cards.push(card);
    updateAwardsAndVp(state);
    return { state, message: `${color} bought a Development Card.`, nextTurn: color };
  }

  if (actionType === "play_knight") {
    if (state.played_dev_this_turn) return { error: "Already played a Dev Card this turn." };
    const idx = pdata.dev_cards.indexOf("knight");
    if (idx < 0) return { error: "No playable Knight card." };
    pdata.dev_cards.splice(idx, 1);
    pdata.knights += 1;
    state.played_dev_this_turn = true;
    state.post_robber_phase = "main";
    state.phase = "robber";
    updateAwardsAndVp(state);
    return { state, message: `${color} played a Knight! Move the Robber.`, nextTurn: color };
  }

  if (actionType === "play_road_building") {
    if (state.played_dev_this_turn) return { error: "Already played a Dev Card this turn." };
    const idx = pdata.dev_cards.indexOf("road_building");
    if (idx < 0) return { error: "No playable Road Building card." };
    pdata.dev_cards.splice(idx, 1);
    state.played_dev_this_turn = true;
    state.free_roads_left += 2;
    return { state, message: `${color} played Road Building (2 free roads)!`, nextTurn: color };
  }

  if (actionType === "play_year_of_plenty") {
    if (state.played_dev_this_turn) return { error: "Already played a Dev Card this turn." };
    const idx = pdata.dev_cards.indexOf("year_of_plenty");
    if (idx < 0) return { error: "No playable Year of Plenty card." };
    const r1 = payload.res1 as ResourceType;
    const r2 = payload.res2 as ResourceType;
    if (!RESOURCES.includes(r1) || !RESOURCES.includes(r2)) return { error: "Invalid resources." };
    pdata.dev_cards.splice(idx, 1);
    state.played_dev_this_turn = true;
    pdata.resources[r1] += 1;
    pdata.resources[r2] += 1;
    return { state, message: `${color} played Year of Plenty (+${r1}, +${r2}).`, nextTurn: color };
  }

  if (actionType === "play_monopoly") {
    if (state.played_dev_this_turn) return { error: "Already played a Dev Card this turn." };
    const idx = pdata.dev_cards.indexOf("monopoly");
    if (idx < 0) return { error: "No playable Monopoly card." };
    const res = payload.resource as ResourceType;
    if (!RESOURCES.includes(res)) return { error: "Invalid resource." };
    pdata.dev_cards.splice(idx, 1);
    state.played_dev_this_turn = true;
    let total = 0;
    for (const col of state.turn_order) {
      if (col !== color) {
        total += state.players[col].resources[res];
        state.players[col].resources[res] = 0;
      }
    }
    pdata.resources[res] += total;
    return { state, message: `${color} played Monopoly on ${res} (+${total})!`, nextTurn: color };
  }

  if (actionType === "bank_trade") {
    const give = payload.give as ResourceType;
    const receive = payload.receive as ResourceType;
    if (!RESOURCES.includes(give) || !RESOURCES.includes(receive) || give === receive) {
      return { error: "Choose two different resources." };
    }
    const rate = getPlayerTradeRate(state, color, give);
    if (pdata.resources[give] < rate) return { error: `Need ${rate} ${give} for maritime trade.` };
    pdata.resources[give] -= rate;
    pdata.resources[receive] += 1;
    return { state, message: `${color} traded ${rate} ${give} -> 1 ${receive}.`, nextTurn: color };
  }

  if (actionType === "end_turn") {
    pdata.dev_cards.push(...pdata.new_dev_cards);
    pdata.new_dev_cards = [];
    state.free_roads_left = 0;
    state.played_dev_this_turn = false;
    state.phase = "roll";
    const curIdx = state.turn_order.indexOf(color);
    const nextTurn = state.turn_order[(curIdx + 1) % state.turn_order.length];
    return { state, message: `${color} ended their turn.`, nextTurn };
  }

  return { error: `Unknown Catan action: ${actionType}` };
}
