export type CascColor = "RED" | "BLUE" | "GREEN" | "YELLOW";
export type Habitat = "MOUNTAIN" | "FOREST" | "PRAIRIE" | "WETLAND" | "RIVER";
export type Wildlife = "BEAR" | "ELK" | "SALMON" | "HAWK" | "FOX";

export interface HabitatTileDef {
  habitats: [Habitat, Habitat];
  allowed: Wildlife[];
  keystone: boolean;
}

export interface HexTile extends HabitatTileDef {
  rot: number;
  wildlife: Wildlife | null;
}

export interface MarketSlot {
  tile: HabitatTileDef | null;
  wildlife: Wildlife | null;
}

export interface CascadiaPlayerBoard {
  grid: Record<string, HexTile>;
  nature_tokens: number;
}

export interface CascadiaPlayerScore {
  wildlife: number;
  wildlife_breakdown: Record<Wildlife, number>;
  habitats: number;
  habitat_lengths: Record<Habitat, number>;
  majority_bonus: number;
  tokens: number;
  total: number;
}

export interface CascadiaBoardState {
  tile_deck: HabitatTileDef[];
  wildlife_bag: Wildlife[];
  market: MarketSlot[];
  players: Record<string, CascadiaPlayerBoard>;
  turn_order: CascColor[];
  turns_left: number;
  phase: "place_tile" | "place_wildlife" | "finished";
  pending_wildlife: Wildlife | null;
  overpop_used_this_turn: boolean;
  final_scores: Record<string, CascadiaPlayerScore> | null;
  difficulty: string;
  winner: CascColor | null;
}

export const CASC_COLORS: CascColor[] = ["RED", "BLUE", "GREEN", "YELLOW"];
export const HABITATS: Habitat[] = ["MOUNTAIN", "FOREST", "PRAIRIE", "WETLAND", "RIVER"];
export const WILDLIFE: Wildlife[] = ["BEAR", "ELK", "SALMON", "HAWK", "FOX"];

// Pointy-top axial directions: [NNE, E, SSE, SSW, W, NNW]
export const HEX_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, -1],
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
];

interface StarterHexSpec extends HabitatTileDef {
  q: number;
  r: number;
  rot: number;
}

export const STARTER_CLUSTERS: StarterHexSpec[][] = [
  [
    { q: 0, r: 0, habitats: ["MOUNTAIN", "MOUNTAIN"], allowed: ["BEAR"], keystone: true, rot: 0 },
    { q: 0, r: 1, habitats: ["FOREST", "PRAIRIE"], allowed: ["ELK", "HAWK"], keystone: false, rot: 0 },
    { q: -1, r: 1, habitats: ["RIVER", "WETLAND"], allowed: ["SALMON", "FOX", "BEAR"], keystone: false, rot: 0 },
  ],
  [
    { q: 0, r: 0, habitats: ["FOREST", "FOREST"], allowed: ["ELK"], keystone: true, rot: 0 },
    { q: 0, r: 1, habitats: ["RIVER", "MOUNTAIN"], allowed: ["SALMON", "BEAR"], keystone: false, rot: 0 },
    { q: -1, r: 1, habitats: ["PRAIRIE", "WETLAND"], allowed: ["FOX", "HAWK", "ELK"], keystone: false, rot: 0 },
  ],
  [
    { q: 0, r: 0, habitats: ["PRAIRIE", "PRAIRIE"], allowed: ["FOX"], keystone: true, rot: 0 },
    { q: 0, r: 1, habitats: ["WETLAND", "FOREST"], allowed: ["HAWK", "ELK"], keystone: false, rot: 0 },
    { q: -1, r: 1, habitats: ["MOUNTAIN", "RIVER"], allowed: ["BEAR", "SALMON", "FOX"], keystone: false, rot: 0 },
  ],
  [
    { q: 0, r: 0, habitats: ["WETLAND", "WETLAND"], allowed: ["HAWK"], keystone: true, rot: 0 },
    { q: 0, r: 1, habitats: ["PRAIRIE", "RIVER"], allowed: ["FOX", "SALMON"], keystone: false, rot: 0 },
    { q: -1, r: 1, habitats: ["FOREST", "MOUNTAIN"], allowed: ["ELK", "BEAR", "HAWK"], keystone: false, rot: 0 },
  ],
  [
    { q: 0, r: 0, habitats: ["RIVER", "RIVER"], allowed: ["SALMON"], keystone: true, rot: 0 },
    { q: 0, r: 1, habitats: ["MOUNTAIN", "FOREST"], allowed: ["BEAR", "ELK"], keystone: false, rot: 0 },
    { q: -1, r: 1, habitats: ["WETLAND", "PRAIRIE"], allowed: ["HAWK", "FOX", "SALMON"], keystone: false, rot: 0 },
  ],
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildTileDeck(): HabitatTileDef[] {
  const deck: HabitatTileDef[] = [];
  HABITATS.forEach((h, hIdx) => {
    const native = WILDLIFE[hIdx];
    for (let k = 0; k < 5; k++) {
      const alt = WILDLIFE[(hIdx + k) % 5];
      const allowed = k % 2 === 1 && alt !== native ? [native, alt].sort() : [native];
      deck.push({ habitats: [h, h], allowed, keystone: true });
    }
  });

  const pairs: [Habitat, Habitat][] = [];
  for (let i = 0; i < HABITATS.length; i++) {
    for (let j = i + 1; j < HABITATS.length; j++) {
      pairs.push([HABITATS[i], HABITATS[j]]);
    }
  }

  pairs.forEach(([h1, h2], pIdx) => {
    for (let k = 0; k < 6; k++) {
      const wCnt = k < 4 ? 2 : 3;
      const start = (pIdx + k) % 5;
      const allowed: Wildlife[] = [];
      for (let j = 0; j < wCnt; j++) {
        allowed.push(WILDLIFE[(start + j) % 5]);
      }
      deck.push({ habitats: [h1, h2], allowed, keystone: false });
    }
  });

  return shuffleArray(deck);
}

export function buildWildlifeBag(): Wildlife[] {
  const bag: Wildlife[] = [];
  WILDLIFE.forEach((w) => {
    for (let i = 0; i < 20; i++) bag.push(w);
  });
  return shuffleArray(bag);
}

export function edgeHabitat(tile: HexTile, edgeIdx: number): Habitat {
  const rot = ((tile.rot || 0) % 6 + 6) % 6;
  const rel = ((edgeIdx - rot) % 6 + 6) % 6;
  return rel < 3 ? tile.habitats[0] : tile.habitats[1];
}

export function parseCoord(key: string): [number, number] {
  const [qs, rs] = key.split(",");
  return [Number(qs), Number(rs)];
}

export function validTileCoords(grid: Record<string, HexTile>): Array<[number, number]> {
  const seen = new Set<string>();
  const coords: Array<[number, number]> = [];
  Object.keys(grid).forEach((key) => {
    const [q, r] = parseCoord(key);
    HEX_DIRS.forEach(([dq, dr]) => {
      const nk = `${q + dq},${r + dr}`;
      if (!grid[nk] && !seen.has(nk)) {
        seen.add(nk);
        coords.push([q + dq, r + dr]);
      }
    });
  });
  coords.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  return coords;
}

export function largestCorridor(grid: Record<string, HexTile>, habitat: Habitat): number {
  const visited = new Set<string>();
  let best = 0;

  Object.entries(grid).forEach(([key, tile]) => {
    for (const sideIdx of [0, 1] as const) {
      if (tile.habitats[sideIdx] !== habitat) continue;
      const vKey = `${key}|${sideIdx}`;
      if (visited.has(vKey)) continue;

      const queue: Array<[string, number]> = [[key, sideIdx]];
      visited.add(vKey);
      const tilesInCorr = new Set<string>([key]);

      while (queue.length > 0) {
        const [ck, cSide] = queue.shift()!;
        const [cq, cr] = parseCoord(ck);
        const ct = grid[ck];
        const rot = ((ct.rot || 0) % 6 + 6) % 6;
        const edgeIndices =
          ct.habitats[0] === ct.habitats[1]
            ? [0, 1, 2, 3, 4, 5]
            : cSide === 0
            ? [0, 1, 2].map((j) => (rot + j) % 6)
            : [3, 4, 5].map((j) => (rot + j) % 6);

        edgeIndices.forEach((eIdx) => {
          const [dq, dr] = HEX_DIRS[eIdx];
          const nk = `${cq + dq},${cr + dr}`;
          const nt = grid[nk];
          if (!nt) return;
          const oppEdge = (eIdx + 3) % 6;
          if (edgeHabitat(nt, oppEdge) === habitat) {
            const nRot = ((nt.rot || 0) % 6 + 6) % 6;
            const nRel = ((oppEdge - nRot) % 6 + 6) % 6;
            const nSide = nt.habitats[0] === nt.habitats[1] || nRel < 3 ? 0 : 1;
            const nvKey = `${nk}|${nSide}`;
            if (!visited.has(nvKey)) {
              visited.add(nvKey);
              tilesInCorr.add(nk);
              queue.push([nk, nSide]);
            }
          }
        });
      }

      if (tilesInCorr.size > best) best = tilesInCorr.size;
    }
  });

  return best;
}

function wildlifeGroups(grid: Record<string, HexTile>, species: Wildlife): string[][] {
  const coords = new Set(
    Object.entries(grid)
      .filter(([, t]) => t.wildlife === species)
      .map(([k]) => k)
  );
  const visited = new Set<string>();
  const groups: string[][] = [];

  coords.forEach((k) => {
    if (visited.has(k)) return;
    const grp: string[] = [];
    const queue = [k];
    visited.add(k);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      grp.push(cur);
      const [cq, cr] = parseCoord(cur);
      HEX_DIRS.forEach(([dq, dr]) => {
        const nk = `${cq + dq},${cr + dr}`;
        if (coords.has(nk) && !visited.has(nk)) {
          visited.add(nk);
          queue.push(nk);
        }
      });
    }
    groups.push(grp);
  });

  return groups;
}

export function scoreWildlifeBreakdown(grid: Record<string, HexTile>): Record<Wildlife, number> {
  const bearPairs = wildlifeGroups(grid, "BEAR").filter((g) => g.length === 2).length;
  const bearTable = [0, 4, 11, 19, 27];
  const bearPts = bearTable[Math.min(4, bearPairs)];

  const elkTable: Record<number, number> = { 1: 2, 2: 5, 3: 9 };
  const elkPts = wildlifeGroups(grid, "ELK").reduce((acc, g) => acc + (elkTable[g.length] ?? 13), 0);

  const salmonTable: Record<number, number> = { 1: 2, 2: 5, 3: 8, 4: 12 };
  let salmonPts = 0;
  wildlifeGroups(grid, "SALMON").forEach((grp) => {
    const gset = new Set(grp);
    const valid = grp.every((k) => {
      const [cq, cr] = parseCoord(k);
      const adjSame = HEX_DIRS.filter(([dq, dr]) => gset.has(`${cq + dq},${cr + dr}`)).length;
      return adjSame <= 2;
    });
    if (valid) salmonPts += salmonTable[grp.length] ?? 16;
  });

  const soloHawks = wildlifeGroups(grid, "HAWK").filter((g) => g.length === 1).length;
  const hawkTable = [0, 2, 5, 8, 11, 14, 18, 22, 26];
  const hawkPts = hawkTable[Math.min(8, soloHawks)];

  let foxPts = 0;
  Object.entries(grid).forEach(([k, t]) => {
    if (t.wildlife === "FOX") {
      const [cq, cr] = parseCoord(k);
      const adjSpecies = new Set<Wildlife>();
      HEX_DIRS.forEach(([dq, dr]) => {
        const nt = grid[`${cq + dq},${cr + dr}`];
        if (nt?.wildlife && nt.wildlife !== "FOX") adjSpecies.add(nt.wildlife);
      });
      foxPts += adjSpecies.size;
    }
  });

  return {
    BEAR: bearPts,
    ELK: elkPts,
    SALMON: salmonPts,
    HAWK: hawkPts,
    FOX: foxPts,
  };
}

export function scoreAllPlayers(state: CascadiaBoardState): Record<string, CascadiaPlayerScore> {
  const colors = state.turn_order;
  const nPlayers = colors.length;
  const res: Record<string, CascadiaPlayerScore> = {};
  const corridors: Record<string, Record<Habitat, number>> = {};

  colors.forEach((c) => {
    const pb = state.players[c];
    const grid = pb.grid;
    const wBreak = scoreWildlifeBreakdown(grid);
    const hLens: Record<Habitat, number> = {
      MOUNTAIN: largestCorridor(grid, "MOUNTAIN"),
      FOREST: largestCorridor(grid, "FOREST"),
      PRAIRIE: largestCorridor(grid, "PRAIRIE"),
      WETLAND: largestCorridor(grid, "WETLAND"),
      RIVER: largestCorridor(grid, "RIVER"),
    };
    corridors[c] = hLens;
    res[c] = {
      wildlife: Object.values(wBreak).reduce((a, b) => a + b, 0),
      wildlife_breakdown: wBreak,
      habitats: Object.values(hLens).reduce((a, b) => a + b, 0),
      habitat_lengths: hLens,
      majority_bonus: 0,
      tokens: pb.nature_tokens || 0,
      total: 0,
    };
  });

  HABITATS.forEach((h) => {
    const vals = colors.map((c) => ({ v: corridors[c][h], c })).sort((a, b) => b.v - a.v);
    const topVal = vals[0]?.v ?? 0;
    if (topVal === 0) return;
    const firsts = vals.filter((x) => x.v === topVal).map((x) => x.c);
    if (nPlayers === 2) {
      const bonus = firsts.length === 1 ? 2 : 1;
      firsts.forEach((fc) => {
        res[fc].majority_bonus += bonus;
      });
    } else {
      if (firsts.length >= 2) {
        const bonus = firsts.length === 2 ? 2 : 1;
        firsts.forEach((fc) => {
          res[fc].majority_bonus += bonus;
        });
      } else {
        res[firsts[0]].majority_bonus += 3;
        const rem = vals.filter((x) => x.v < topVal && x.v > 0);
        if (rem.length > 0) {
          const secVal = rem[0].v;
          const seconds = rem.filter((x) => x.v === secVal).map((x) => x.c);
          if (seconds.length === 1) res[seconds[0]].majority_bonus += 1;
        }
      }
    }
  });

  colors.forEach((c) => {
    const r = res[c];
    r.total = r.wildlife + r.habitats + r.majority_bonus + r.tokens;
  });

  return res;
}

function refillMarket(state: CascadiaBoardState): void {
  for (let i = 0; i < 4; i++) {
    if (!state.market[i].tile && state.tile_deck.length > 0) {
      state.market[i].tile = state.tile_deck.pop()!;
    }
    if (!state.market[i].wildlife && state.wildlife_bag.length > 0) {
      state.market[i].wildlife = state.wildlife_bag.pop()!;
    }
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const wList = state.market.map((m) => m.wildlife).filter((w): w is Wildlife => w !== null);
    if (wList.length === 4 && new Set(wList).size === 1) {
      state.wildlife_bag = shuffleArray([...state.wildlife_bag, ...wList]);
      for (let i = 0; i < 4; i++) {
        state.market[i].wildlife = state.wildlife_bag.pop() ?? null;
      }
    } else {
      break;
    }
  }
}

export function createInitialCascadiaState(
  activeColors: CascColor[] = ["RED", "BLUE"],
  difficulty = "medium"
): CascadiaBoardState {
  const colors: CascColor[] = activeColors.length >= 2 ? activeColors : ["RED", "BLUE"];
  const clusters = shuffleArray(STARTER_CLUSTERS);
  const players: Record<string, CascadiaPlayerBoard> = {};

  colors.forEach((c, idx) => {
    const grid: Record<string, HexTile> = {};
    clusters[idx % clusters.length].forEach((hx) => {
      grid[`${hx.q},${hx.r}`] = {
        habitats: [...hx.habitats] as [Habitat, Habitat],
        allowed: [...hx.allowed],
        keystone: hx.keystone,
        rot: hx.rot,
        wildlife: null,
      };
    });
    players[c] = { grid, nature_tokens: 0 };
  });

  const state: CascadiaBoardState = {
    tile_deck: buildTileDeck(),
    wildlife_bag: buildWildlifeBag(),
    market: Array.from({ length: 4 }, () => ({ tile: null, wildlife: null })),
    players,
    turn_order: [...colors],
    turns_left: 20 * colors.length,
    phase: "place_tile",
    pending_wildlife: null,
    overpop_used_this_turn: false,
    final_scores: null,
    difficulty,
    winner: null,
  };
  refillMarket(state);
  return state;
}

export function canPlaceWildlifeCoords(grid: Record<string, HexTile>, species: Wildlife): string[] {
  return Object.entries(grid)
    .filter(([, t]) => !t.wildlife && t.allowed.includes(species))
    .map(([k]) => k);
}

function advanceTurn(
  state: CascadiaBoardState,
  color: CascColor,
  prefix: string
): { state: CascadiaBoardState; success: boolean; message: string; nextColor: CascColor | null } {
  state.pending_wildlife = null;
  state.overpop_used_this_turn = false;
  state.turns_left -= 1;
  refillMarket(state);

  if (state.turns_left <= 0 || state.market.every((m) => !m.tile)) {
    const scores = scoreAllPlayers(state);
    state.final_scores = scores;
    const maxPts = Math.max(...state.turn_order.map((c) => scores[c].total));
    let top = state.turn_order.filter((c) => scores[c].total === maxPts);
    if (top.length > 1) {
      const maxTok = Math.max(...top.map((c) => scores[c].tokens));
      top = top.filter((c) => scores[c].tokens === maxTok);
    }
    state.winner = top[0];
    state.phase = "finished";
    return {
      state,
      success: true,
      message: `${prefix} Ecosystem complete — ${state.winner} wins with ${maxPts} pts!`,
      nextColor: null,
    };
  }

  const idx = state.turn_order.indexOf(color);
  const nextColor = state.turn_order[(idx + 1) % state.turn_order.length];
  state.phase = "place_tile";
  return { state, success: true, message: prefix, nextColor };
}

export function executeLocalCascadiaAction(
  boardState: CascadiaBoardState,
  color: CascColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: CascadiaBoardState; success: boolean; message: string; nextColor: CascColor | null } {
  const state: CascadiaBoardState = JSON.parse(JSON.stringify(boardState));
  if (!state.players[color] || state.phase === "finished") {
    return { state: boardState, success: false, message: "Action unavailable.", nextColor: null };
  }

  const pb = state.players[color];
  const grid = pb.grid;

  if (actionType === "clear_overpop") {
    if (state.phase !== "place_tile" || state.overpop_used_this_turn) {
      return { state: boardState, success: false, message: "Cannot clear 3-of-a-kind overpopulation right now.", nextColor: null };
    }
    const counts: Partial<Record<Wildlife, number>> = {};
    state.market.forEach((m) => {
      if (m.wildlife) counts[m.wildlife] = (counts[m.wildlife] ?? 0) + 1;
    });
    const triple = (Object.entries(counts).find(([, cnt]) => cnt === 3)?.[0] as Wildlife | undefined) ?? null;
    if (!triple) {
      return { state: boardState, success: false, message: "No 3-of-a-kind wildlife in Market.", nextColor: null };
    }
    const returned: Wildlife[] = [];
    state.market.forEach((m) => {
      if (m.wildlife === triple) {
        returned.push(triple);
        m.wildlife = null;
      }
    });
    state.wildlife_bag = shuffleArray([...state.wildlife_bag, ...returned]);
    state.overpop_used_this_turn = true;
    refillMarket(state);
    return { state, success: true, message: `${color} cleared 3× ${triple} overpopulation.`, nextColor: null };
  }

  if (actionType === "spend_token_wipe") {
    if (state.phase !== "place_tile" || pb.nature_tokens < 1) {
      return { state: boardState, success: false, message: "Need 1 Nature Token during drafting.", nextColor: null };
    }
    pb.nature_tokens -= 1;
    const ret: Wildlife[] = [];
    state.market.forEach((m) => {
      if (m.wildlife) {
        ret.push(m.wildlife);
        m.wildlife = null;
      }
    });
    state.wildlife_bag = shuffleArray([...state.wildlife_bag, ...ret]);
    refillMarket(state);
    return { state, success: true, message: `${color} spent 1 Nature Token to refresh Market wildlife.`, nextColor: null };
  }

  if (actionType === "place_tile") {
    if (state.phase !== "place_tile") {
      return { state: boardState, success: false, message: "Place wildlife before drafting a tile.", nextColor: null };
    }
    const tileIdx = Number(payload.tile_idx ?? payload.market_idx ?? -1);
    const wildIdx = Number(payload.wildlife_idx ?? tileIdx);
    const useToken = tileIdx !== wildIdx;
    if (tileIdx < 0 || tileIdx > 3 || wildIdx < 0 || wildIdx > 3) {
      return { state: boardState, success: false, message: "Select a valid Market slot.", nextColor: null };
    }
    const tile = state.market[tileIdx]?.tile;
    const wild = state.market[wildIdx]?.wildlife;
    if (!tile || !wild) {
      return { state: boardState, success: false, message: "Market slot is empty.", nextColor: null };
    }
    if (useToken) {
      if (pb.nature_tokens < 1) {
        return { state: boardState, success: false, message: "Need 1 Nature Token to mix slots.", nextColor: null };
      }
      pb.nature_tokens -= 1;
    }

    const q = Number(payload.q ?? 999);
    const r = Number(payload.r ?? 999);
    const rot = ((Number(payload.rot ?? 0) % 6) + 6) % 6;
    const legal = validTileCoords(grid);
    if (!legal.some(([lq, lr]) => lq === q && lr === r)) {
      return { state: boardState, success: false, message: "Tile must touch an existing hex.", nextColor: null };
    }

    state.market[tileIdx].tile = null;
    state.market[wildIdx].wildlife = null;
    grid[`${q},${r}`] = {
      habitats: [...tile.habitats] as [Habitat, Habitat],
      allowed: [...tile.allowed],
      keystone: tile.keystone,
      rot,
      wildlife: null,
    };

    const hostable = canPlaceWildlifeCoords(grid, wild);
    const msg = `${color} placed ${tile.keystone ? "Keystone " : ""}${tile.habitats.join("/")} at (${q},${r})`;
    if (hostable.length === 0) {
      state.wildlife_bag = shuffleArray([...state.wildlife_bag, wild]);
      return advanceTurn(state, color, `${msg}; no spot for ${wild}.`);
    }

    state.pending_wildlife = wild;
    state.phase = "place_wildlife";
    return { state, success: true, message: `${msg} — place ${wild} or discard.`, nextColor: null };
  }

  if (actionType === "place_wildlife") {
    if (state.phase !== "place_wildlife" || !state.pending_wildlife) {
      return { state: boardState, success: false, message: "Not placing wildlife.", nextColor: null };
    }
    const q = Number(payload.q ?? 999);
    const r = Number(payload.r ?? 999);
    const key = `${q},${r}`;
    const tile = grid[key];
    const wild = state.pending_wildlife;
    if (!tile || tile.wildlife || !tile.allowed.includes(wild)) {
      return { state: boardState, success: false, message: `Cannot place ${wild} there.`, nextColor: null };
    }
    tile.wildlife = wild;
    let tokNote = "";
    if (tile.keystone) {
      pb.nature_tokens += 1;
      tokNote = " (+1 Nature Token!)";
    }
    return advanceTurn(state, color, `${color} placed ${wild} at (${q},${r})${tokNote}.`);
  }

  if (actionType === "skip_wildlife") {
    if (state.phase !== "place_wildlife" || !state.pending_wildlife) {
      return { state: boardState, success: false, message: "Not placing wildlife.", nextColor: null };
    }
    const wild = state.pending_wildlife;
    state.wildlife_bag = shuffleArray([...state.wildlife_bag, wild]);
    return advanceTurn(state, color, `${color} returned ${wild} to bag.`);
  }

  return { state: boardState, success: false, message: "Unknown action.", nextColor: null };
}
