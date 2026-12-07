export type CarcColor = "RED" | "BLUE" | "GREEN" | "YELLOW" | "BLACK";

export const CARC_COLORS: CarcColor[] = ["RED", "BLUE", "GREEN", "YELLOW", "BLACK"];

export const COLOR_STYLES: Record<
  CarcColor,
  { label: string; fill: string; stroke: string; dot: string; pill: string }
> = {
  RED: { label: "Red", fill: "#ef4444", stroke: "#7f1d1d", dot: "bg-red-500", pill: "bg-red-500/20 border-red-400/50 text-red-200" },
  BLUE: { label: "Blue", fill: "#3b82f6", stroke: "#1e3a8a", dot: "bg-blue-500", pill: "bg-blue-500/20 border-blue-400/50 text-blue-200" },
  GREEN: { label: "Green", fill: "#22c55e", stroke: "#14532d", dot: "bg-emerald-500", pill: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200" },
  YELLOW: { label: "Yellow", fill: "#eab308", stroke: "#713f12", dot: "bg-amber-400", pill: "bg-amber-500/20 border-amber-400/50 text-amber-200" },
  BLACK: { label: "Black", fill: "#1e293b", stroke: "#020617", dot: "bg-slate-800", pill: "bg-slate-600/30 border-slate-400/50 text-slate-100" },
};

export interface TileFeature {
  id: string;
  type: "city" | "road" | "monastery";
  edges: number[];
  pennant: boolean;
  anchor: [number, number];
}

export interface TileTemplate {
  count: number;
  edges: [string, string, string, string];
  features: TileFeature[];
}

export const TILE_TEMPLATES: Record<string, TileTemplate> = {
  A: { count: 2, edges: ["F", "F", "R", "F"], features: [{ id: "monastery", type: "monastery", edges: [], pennant: false, anchor: [50, 44] }, { id: "road_S", type: "road", edges: [2], pennant: false, anchor: [50, 82] }] },
  B: { count: 4, edges: ["F", "F", "F", "F"], features: [{ id: "monastery", type: "monastery", edges: [], pennant: false, anchor: [50, 50] }] },
  C: { count: 1, edges: ["C", "C", "C", "C"], features: [{ id: "city_all", type: "city", edges: [0, 1, 2, 3], pennant: true, anchor: [50, 50] }] },
  D: { count: 4, edges: ["C", "R", "F", "R"], features: [{ id: "city_N", type: "city", edges: [0], pennant: false, anchor: [50, 18] }, { id: "road_EW", type: "road", edges: [1, 3], pennant: false, anchor: [50, 54] }] },
  E: { count: 5, edges: ["C", "F", "F", "F"], features: [{ id: "city_N", type: "city", edges: [0], pennant: false, anchor: [50, 18] }] },
  F: { count: 2, edges: ["F", "C", "F", "C"], features: [{ id: "city_EW", type: "city", edges: [1, 3], pennant: true, anchor: [50, 50] }] },
  G: { count: 1, edges: ["C", "F", "C", "F"], features: [{ id: "city_NS", type: "city", edges: [0, 2], pennant: false, anchor: [50, 50] }] },
  H: { count: 3, edges: ["F", "C", "F", "C"], features: [{ id: "city_E", type: "city", edges: [1], pennant: false, anchor: [82, 50] }, { id: "city_W", type: "city", edges: [3], pennant: false, anchor: [18, 50] }] },
  I: { count: 2, edges: ["C", "C", "F", "F"], features: [{ id: "city_N", type: "city", edges: [0], pennant: false, anchor: [50, 18] }, { id: "city_E", type: "city", edges: [1], pennant: false, anchor: [82, 50] }] },
  J: { count: 3, edges: ["C", "R", "R", "F"], features: [{ id: "city_N", type: "city", edges: [0], pennant: false, anchor: [50, 18] }, { id: "road_ES", type: "road", edges: [1, 2], pennant: false, anchor: [68, 68] }] },
  K: { count: 3, edges: ["C", "F", "R", "R"], features: [{ id: "city_N", type: "city", edges: [0], pennant: false, anchor: [50, 18] }, { id: "road_SW", type: "road", edges: [2, 3], pennant: false, anchor: [32, 68] }] },
  L: { count: 3, edges: ["C", "R", "R", "R"], features: [{ id: "city_N", type: "city", edges: [0], pennant: false, anchor: [50, 18] }, { id: "road_E", type: "road", edges: [1], pennant: false, anchor: [80, 56] }, { id: "road_S", type: "road", edges: [2], pennant: false, anchor: [50, 82] }, { id: "road_W", type: "road", edges: [3], pennant: false, anchor: [20, 56] }] },
  M: { count: 2, edges: ["C", "F", "F", "C"], features: [{ id: "city_NW", type: "city", edges: [0, 3], pennant: true, anchor: [28, 28] }] },
  N: { count: 3, edges: ["C", "F", "F", "C"], features: [{ id: "city_NW", type: "city", edges: [0, 3], pennant: false, anchor: [28, 28] }] },
  O: { count: 2, edges: ["C", "R", "R", "C"], features: [{ id: "city_NW", type: "city", edges: [0, 3], pennant: true, anchor: [28, 28] }, { id: "road_ES", type: "road", edges: [1, 2], pennant: false, anchor: [72, 72] }] },
  P: { count: 3, edges: ["C", "R", "R", "C"], features: [{ id: "city_NW", type: "city", edges: [0, 3], pennant: false, anchor: [28, 28] }, { id: "road_ES", type: "road", edges: [1, 2], pennant: false, anchor: [72, 72] }] },
  Q: { count: 1, edges: ["C", "C", "F", "C"], features: [{ id: "city_NEW", type: "city", edges: [0, 1, 3], pennant: true, anchor: [50, 34] }] },
  R: { count: 3, edges: ["C", "C", "F", "C"], features: [{ id: "city_NEW", type: "city", edges: [0, 1, 3], pennant: false, anchor: [50, 34] }] },
  S: { count: 2, edges: ["C", "C", "R", "C"], features: [{ id: "city_NEW", type: "city", edges: [0, 1, 3], pennant: true, anchor: [50, 34] }, { id: "road_S", type: "road", edges: [2], pennant: false, anchor: [50, 82] }] },
  T: { count: 1, edges: ["C", "C", "R", "C"], features: [{ id: "city_NEW", type: "city", edges: [0, 1, 3], pennant: false, anchor: [50, 34] }, { id: "road_S", type: "road", edges: [2], pennant: false, anchor: [50, 82] }] },
  U: { count: 8, edges: ["R", "F", "R", "F"], features: [{ id: "road_NS", type: "road", edges: [0, 2], pennant: false, anchor: [50, 50] }] },
  V: { count: 9, edges: ["F", "F", "R", "R"], features: [{ id: "road_SW", type: "road", edges: [2, 3], pennant: false, anchor: [34, 66] }] },
  W: { count: 4, edges: ["F", "R", "R", "R"], features: [{ id: "road_E", type: "road", edges: [1], pennant: false, anchor: [80, 52] }, { id: "road_S", type: "road", edges: [2], pennant: false, anchor: [50, 80] }, { id: "road_W", type: "road", edges: [3], pennant: false, anchor: [20, 52] }] },
  X: { count: 1, edges: ["R", "R", "R", "R"], features: [{ id: "road_N", type: "road", edges: [0], pennant: false, anchor: [50, 20] }, { id: "road_E", type: "road", edges: [1], pennant: false, anchor: [80, 50] }, { id: "road_S", type: "road", edges: [2], pennant: false, anchor: [50, 80] }, { id: "road_W", type: "road", edges: [3], pennant: false, anchor: [20, 50] }] },
};

export interface PlacedTile {
  tile_id: string;
  rot: number;
  meeple: { owner: CarcColor; feature_id: string } | null;
}

export interface CarcBoardState {
  placed: Record<string, PlacedTile>;
  deck: string[];
  current_tile: string | null;
  phase: "place_tile" | "place_meeple" | "finished";
  last_placed: [number, number] | null;
  claimable_features: string[];
  turn_order: CarcColor[];
  scores: Record<string, number>;
  meeples_left: Record<string, number>;
  difficulty?: string;
  winner?: CarcColor | null;
}

const DIRS: [number, number][] = [[-1, 0], [0, 1], [1, 0], [0, -1]];

export function rotatePt(x: number, y: number, rot: number): [number, number] {
  const r = ((rot % 4) + 4) % 4;
  if (r === 0) return [x, y];
  if (r === 1) return [100 - y, x];
  if (r === 2) return [100 - x, 100 - y];
  return [y, 100 - x];
}

export function getRotatedEdges(tileId: string, rot: number): string[] {
  const base = TILE_TEMPLATES[tileId].edges;
  const r = ((rot % 4) + 4) % 4;
  return [0, 1, 2, 3].map((i) => base[(i - r + 4) % 4]);
}

export function getRotatedFeatures(tileId: string, rot: number): TileFeature[] {
  const r = ((rot % 4) + 4) % 4;
  return TILE_TEMPLATES[tileId].features.map((f) => {
    const [ax, ay] = rotatePt(f.anchor[0], f.anchor[1], r);
    return {
      ...f,
      edges: f.edges.map((e) => (e + r) % 4),
      anchor: [ax, ay],
    };
  });
}

export function getValidPlacements(
  placed: Record<string, PlacedTile>,
  tileId: string
): Array<{ row: number; col: number; rot: number }> {
  const candidates = new Set<string>();
  for (const k of Object.keys(placed)) {
    const [r, c] = k.split(",").map(Number);
    for (const [dr, dc] of DIRS) {
      const nk = `${r + dr},${c + dc}`;
      if (!(nk in placed)) candidates.add(nk);
    }
  }
  const valid: Array<{ row: number; col: number; rot: number }> = [];
  for (const candKey of Array.from(candidates).sort()) {
    const [r, c] = candKey.split(",").map(Number);
    for (let rot = 0; rot < 4; rot++) {
      const edges = getRotatedEdges(tileId, rot);
      let ok = true;
      for (let d = 0; d < 4; d++) {
        const nk = `${r + DIRS[d][0]},${c + DIRS[d][1]}`;
        if (nk in placed) {
          const nb = placed[nk];
          const nbEdges = getRotatedEdges(nb.tile_id, nb.rot);
          if (edges[d] !== nbEdges[(d + 2) % 4]) {
            ok = false;
            break;
          }
        }
      }
      if (ok) valid.push({ row: r, col: c, rot });
    }
  }
  return valid;
}

function findFeatureOnEdge(tileId: string, rot: number, edgeDir: number): TileFeature | null {
  for (const f of getRotatedFeatures(tileId, rot)) {
    if (f.edges.includes(edgeDir)) return f;
  }
  return null;
}

function traceConnectedFeature(
  placed: Record<string, PlacedTile>,
  startR: number,
  startC: number,
  startFeatId: string
) {
  const st = placed[`${startR},${startC}`];
  const sFeat = getRotatedFeatures(st.tile_id, st.rot).find((f) => f.id === startFeatId)!;
  const ftype = sFeat.type;
  const visited = new Set<string>([`${startR},${startC}:${startFeatId}`]);
  const queue: Array<[number, number, string]> = [[startR, startC, startFeatId]];
  const tilesCovered = new Set<string>([`${startR},${startC}`]);
  let pennants = 0;
  let openEnds = 0;
  const meeples: Array<{ key: string; owner: CarcColor }> = [];
  const nodes = new Set<string>(visited);

  while (queue.length > 0) {
    const [r, c, fid] = queue.shift()!;
    const key = `${r},${c}`;
    const t = placed[key];
    const feat = getRotatedFeatures(t.tile_id, t.rot).find((f) => f.id === fid)!;
    if (feat.pennant) pennants += 1;
    if (t.meeple && t.meeple.feature_id === fid) {
      meeples.push({ key, owner: t.meeple.owner });
    }

    for (const edgeDir of feat.edges) {
      const nr = r + DIRS[edgeDir][0];
      const nc = c + DIRS[edgeDir][1];
      const nk = `${nr},${nc}`;
      if (!(nk in placed)) {
        openEnds += 1;
      } else {
        const nb = placed[nk];
        const nbFeat = findFeatureOnEdge(nb.tile_id, nb.rot, (edgeDir + 2) % 4);
        if (nbFeat && nbFeat.type === ftype) {
          const nId = `${nk}:${nbFeat.id}`;
          if (!visited.has(nId)) {
            visited.add(nId);
            nodes.add(nId);
            tilesCovered.add(nk);
            queue.push([nr, nc, nbFeat.id]);
          }
        }
      }
    }
  }
  return { type: ftype, complete: openEnds === 0, tiles: tilesCovered.size, pennants, meeples, nodes };
}

function getClaimableFeatures(placed: Record<string, PlacedTile>, row: number, col: number): string[] {
  const t = placed[`${row},${col}`];
  if (!t) return [];
  const res: string[] = [];
  for (const f of getRotatedFeatures(t.tile_id, t.rot)) {
    if (f.type === "monastery") res.push(f.id);
    else {
      const comp = traceConnectedFeature(placed, row, col, f.id);
      if (comp.meeples.length === 0) res.push(f.id);
    }
  }
  return res;
}

function drawNextValidTile(placed: Record<string, PlacedTile>, deck: string[]): string | null {
  while (deck.length > 0) {
    const cand = deck.pop()!;
    if (getValidPlacements(placed, cand).length > 0) return cand;
  }
  return null;
}

function awardMajority(
  scores: Record<string, number>,
  meeplesLeft: Record<string, number>,
  meeples: Array<{ key: string; owner: CarcColor }>,
  points: number,
  placed: Record<string, PlacedTile>
): string {
  if (!meeples.length) return "";
  const counts: Record<string, number> = {};
  for (const m of meeples) {
    counts[m.owner] = (counts[m.owner] || 0) + 1;
    if (placed[m.key]) placed[m.key].meeple = null;
    meeplesLeft[m.owner] = (meeplesLeft[m.owner] || 0) + 1;
  }
  const maxCnt = Math.max(...Object.values(counts));
  const winners = Object.keys(counts).filter((c) => counts[c] === maxCnt);
  for (const w of winners) scores[w] = (scores[w] || 0) + points;
  return ` (+${points} pts to ${winners.join(" & ")})`;
}

export function createInitialCarcassonneState(colors: CarcColor[]): CarcBoardState {
  const placed: Record<string, PlacedTile> = { "0,0": { tile_id: "D", rot: 0, meeple: null } };
  const deck: string[] = [];
  for (const [tid, tmpl] of Object.entries(TILE_TEMPLATES)) {
    const cnt = tmpl.count - (tid === "D" ? 1 : 0);
    for (let i = 0; i < cnt; i++) deck.push(tid);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const firstTile = drawNextValidTile(placed, deck);
  const scores: Record<string, number> = {};
  const meeples_left: Record<string, number> = {};
  for (const c of colors) {
    scores[c] = 0;
    meeples_left[c] = 7;
  }
  return {
    placed,
    deck,
    current_tile: firstTile,
    phase: "place_tile",
    last_placed: null,
    claimable_features: [],
    turn_order: [...colors],
    scores,
    meeples_left,
    winner: null,
  };
}

export function executeLocalCarcassonneAction(
  prev: CarcBoardState,
  color: CarcColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: CarcBoardState; message: string; nextTurn: CarcColor } | { error: string } {
  const state: CarcBoardState = JSON.parse(JSON.stringify(prev));
  if (state.phase === "finished") return { error: "Match finished." };

  const finishTurn = (prefix: string): { state: CarcBoardState; message: string; nextTurn: CarcColor } => {
    const [lr, lc] = state.last_placed!;
    const t = state.placed[`${lr},${lc}`];
    const notes: string[] = [];
    const checkedCities = new Set<string>();
    const checkedRoads = new Set<string>();

    for (const f of getRotatedFeatures(t.tile_id, t.rot)) {
      const nodeKey = `${lr},${lc}:${f.id}`;
      if (f.type === "city" && !checkedCities.has(nodeKey)) {
        const comp = traceConnectedFeature(state.placed, lr, lc, f.id);
        comp.nodes.forEach((n) => checkedCities.add(n));
        if (comp.complete && comp.meeples.length > 0) {
          notes.push("City completed" + awardMajority(state.scores, state.meeples_left, comp.meeples, 2 * comp.tiles + 2 * comp.pennants, state.placed));
        }
      } else if (f.type === "road" && !checkedRoads.has(nodeKey)) {
        const comp = traceConnectedFeature(state.placed, lr, lc, f.id);
        comp.nodes.forEach((n) => checkedRoads.add(n));
        if (comp.complete && comp.meeples.length > 0) {
          notes.push("Road completed" + awardMajority(state.scores, state.meeples_left, comp.meeples, comp.tiles, state.placed));
        }
      }
    }

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const mr = lr + dr;
        const mc = lc + dc;
        const mt = state.placed[`${mr},${mc}`];
        if (!mt || !mt.meeple || mt.meeple.feature_id !== "monastery") continue;
        let surr = 0;
        for (let r2 = -1; r2 <= 1; r2++) {
          for (let c2 = -1; c2 <= 1; c2++) {
            if (`${mr + r2},${mc + c2}` in state.placed) surr++;
          }
        }
        if (surr === 9) {
          const owner = mt.meeple.owner;
          mt.meeple = null;
          state.meeples_left[owner] += 1;
          state.scores[owner] += 9;
          notes.push(`Monastery completed (+9 pts to ${owner})`);
        }
      }
    }

    state.last_placed = null;
    state.claimable_features = [];
    const nxtTile = drawNextValidTile(state.placed, state.deck);
    if (!nxtTile) {
      // Endgame scoring
      const vc = new Set<string>();
      const vr = new Set<string>();
      for (const [k, pt] of Object.entries(state.placed)) {
        if (!pt.meeple) continue;
        const [r, c] = k.split(",").map(Number);
        const fid = pt.meeple.feature_id;
        if (fid === "monastery") {
          let surr = 0;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (`${r + dr},${c + dc}` in state.placed) surr++;
          const owner = pt.meeple.owner;
          pt.meeple = null;
          state.meeples_left[owner] += 1;
          state.scores[owner] += surr;
          notes.push(`Incomplete Monastery (+${surr} pts to ${owner})`);
          continue;
        }
        const feat = getRotatedFeatures(pt.tile_id, pt.rot).find((x) => x.id === fid);
        if (!feat) continue;
        if (feat.type === "city" && !vc.has(`${k}:${fid}`)) {
          const comp = traceConnectedFeature(state.placed, r, c, fid);
          comp.nodes.forEach((n) => vc.add(n));
          if (comp.meeples.length) notes.push("Incomplete City" + awardMajority(state.scores, state.meeples_left, comp.meeples, comp.tiles + comp.pennants, state.placed));
        } else if (feat.type === "road" && !vr.has(`${k}:${fid}`)) {
          const comp = traceConnectedFeature(state.placed, r, c, fid);
          comp.nodes.forEach((n) => vr.add(n));
          if (comp.meeples.length) notes.push("Incomplete Road" + awardMajority(state.scores, state.meeples_left, comp.meeples, comp.tiles, state.placed));
        }
      }
      state.current_tile = null;
      state.phase = "finished";
      const maxSc = Math.max(...Object.values(state.scores));
      state.winner = state.turn_order.find((c) => state.scores[c] === maxSc) ?? color;
      return { state, message: `${prefix} ${notes.join(" | ")} ${state.winner} wins (${maxSc} pts)!`, nextTurn: color };
    }

    const nextTurn = state.turn_order[(state.turn_order.indexOf(color) + 1) % state.turn_order.length];
    state.current_tile = nxtTile;
    state.phase = "place_tile";
    return { state, message: `${prefix}${notes.length ? " " + notes.join(" | ") : ""}`, nextTurn };
  };

  if (actionType === "place_tile") {
    if (state.phase !== "place_tile" || !state.current_tile) return { error: "Not placing tile." };
    const row = Number(payload.row);
    const col = Number(payload.col);
    const rot = ((Number(payload.rot ?? 0) % 4) + 4) % 4;
    const tid = state.current_tile;
    const valid = getValidPlacements(state.placed, tid);
    if (!valid.some((v) => v.row === row && v.col === col && v.rot === rot)) {
      return { error: "Edges must match neighboring terrain." };
    }
    state.placed[`${row},${col}`] = { tile_id: tid, rot, meeple: null };
    state.last_placed = [row, col];
    state.current_tile = null;
    const claimable = state.meeples_left[color] > 0 ? getClaimableFeatures(state.placed, row, col) : [];
    if (!claimable.length) return finishTurn(`${color} placed tile ${tid}.`);
    state.claimable_features = claimable;
    state.phase = "place_meeple";
    return { state, message: `${color} placed tile ${tid}. Claim a feature or skip.`, nextTurn: color };
  }

  if (actionType === "place_meeple") {
    if (state.phase !== "place_meeple" || !state.last_placed) return { error: "Not placing meeple." };
    const fid = String(payload.feature_id ?? "");
    if (!state.claimable_features.includes(fid)) return { error: "Cannot claim that feature." };
    const [lr, lc] = state.last_placed;
    state.placed[`${lr},${lc}`].meeple = { owner: color, feature_id: fid };
    state.meeples_left[color] -= 1;
    return finishTurn(`${color} claimed ${fid}.`);
  }

  if (actionType === "skip_meeple") {
    if (state.phase !== "place_meeple" || !state.last_placed) return { error: "Not placing meeple." };
    return finishTurn(`${color} skipped meeple.`);
  }

  return { error: "Unknown Carcassonne action." };
}
