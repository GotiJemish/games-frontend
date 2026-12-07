export type BrassColor = "RED" | "BLUE" | "GREEN" | "YELLOW";
export type IndustryKind = "COAL" | "IRON" | "BREWERY" | "COTTON" | "MANUF" | "POTTERY";

export interface BrassCard {
  kind: "LOCATION" | "INDUSTRY" | "WILD_LOC" | "WILD_IND";
  city?: string;
  industry?: IndustryKind;
  label: string;
}

export interface NodeSpec {
  name: string;
  kind: "MERCHANT" | "CITY" | "FARM";
  x: number;
  y: number;
  merchant_accept?: IndustryKind[];
  beer_bonus?: { kind: "VP" | "CASH" | "INC"; val: number };
  slots?: IndustryKind[][];
}

export interface BuiltTile {
  owner: BrassColor;
  industry: IndustryKind;
  level: number;
  vp: number;
  inc: number;
  flipped: boolean;
  cubes?: number;
  barrels?: number;
  beer_sell?: number;
}

export interface CitySlot {
  allowed: IndustryKind[];
  tile: BuiltTile | null;
}

export interface EdgeState {
  id: string;
  a: string;
  b: string;
  canal: boolean;
  rail: boolean;
  owner: BrassColor | null;
  era_kind: "CANAL" | "RAIL" | null;
}

export interface BrassPlayerState {
  cash: number;
  vp: number;
  income: number;
  spent_this_round: number;
  hand: BrassCard[];
  discard: BrassCard[];
  mat_next: Record<IndustryKind, number>;
}

export interface BrassBoardState {
  era: "CANAL" | "RAIL";
  round: number;
  phase: "playing" | "finished";
  turn_order: BrassColor[];
  turn_idx: number;
  actions_left: number;
  coal_market: number;
  iron_market: number;
  draw_deck: BrassCard[];
  cities: Record<string, { slots: CitySlot[] }>;
  edges: Record<string, EdgeState>;
  merchants: Record<string, { accept: IndustryKind[]; beer: boolean }>;
  players: Record<string, BrassPlayerState>;
  log: string[];
  difficulty: string;
  winner: BrassColor | null;
}

export const BRASS_COLORS: BrassColor[] = ["RED", "BLUE", "GREEN", "YELLOW"];
export const INDUSTRIES: IndustryKind[] = ["COAL", "IRON", "BREWERY", "COTTON", "MANUF", "POTTERY"];

export const NODES: Record<string, NodeSpec> = {
  WARRINGTON: { name: "Warrington", kind: "MERCHANT", x: 165, y: 78, merchant_accept: ["COTTON", "MANUF"], beer_bonus: { kind: "VP", val: 4 } },
  NOTTINGHAM: { name: "Nottingham", kind: "MERCHANT", x: 865, y: 150, merchant_accept: ["MANUF", "POTTERY"], beer_bonus: { kind: "CASH", val: 5 } },
  SHREWSBURY: { name: "Shrewsbury", kind: "MERCHANT", x: 75, y: 425, merchant_accept: ["COTTON", "POTTERY"], beer_bonus: { kind: "VP", val: 4 } },
  OXFORD: { name: "Oxford", kind: "MERCHANT", x: 850, y: 665, merchant_accept: ["COTTON", "MANUF"], beer_bonus: { kind: "INC", val: 2 } },
  GLOUCESTER: { name: "Gloucester", kind: "MERCHANT", x: 185, y: 695, merchant_accept: ["MANUF", "POTTERY"], beer_bonus: { kind: "INC", val: 2 } },

  STOKE: { name: "Stoke-on-Trent", kind: "CITY", x: 270, y: 130, slots: [["COTTON", "MANUF"], ["POTTERY", "IRON"], ["MANUF"]] },
  BURTON: { name: "Burton-on-Trent", kind: "CITY", x: 685, y: 165, slots: [["MANUF", "COAL"], ["BREWERY"], ["MANUF"]] },
  UTTOXETER: { name: "Uttoxeter", kind: "CITY", x: 515, y: 155, slots: [["MANUF", "BREWERY"], ["COTTON"]] },
  STAFFORD: { name: "Stafford", kind: "CITY", x: 315, y: 245, slots: [["MANUF", "BREWERY"], ["POTTERY"]] },
  CANNOCK: { name: "Cannock", kind: "CITY", x: 455, y: 295, slots: [["COAL", "MANUF"], ["COAL"]] },
  COALBROOKDALE: { name: "Coalbrookdale", kind: "CITY", x: 185, y: 360, slots: [["IRON", "BREWERY"], ["IRON"], ["COAL"]] },
  WOLVERHAMPTON: { name: "Wolverhampton", kind: "CITY", x: 320, y: 395, slots: [["MANUF"], ["MANUF", "COAL"]] },
  WALSALL: { name: "Walsall", kind: "CITY", x: 475, y: 390, slots: [["IRON", "MANUF"], ["MANUF", "BREWERY"]] },
  TAMWORTH: { name: "Tamworth", kind: "CITY", x: 655, y: 300, slots: [["COTTON", "COAL"], ["COTTON"]] },
  NUNEATON: { name: "Nuneaton", kind: "CITY", x: 775, y: 365, slots: [["MANUF", "BREWERY"], ["COTTON", "COAL"]] },
  DUDLEY: { name: "Dudley", kind: "CITY", x: 340, y: 500, slots: [["COAL"], ["IRON"]] },
  BIRMINGHAM: { name: "Birmingham", kind: "CITY", x: 535, y: 490, slots: [["COTTON", "MANUF"], ["MANUF"], ["IRON"], ["MANUF"]] },
  COVENTRY: { name: "Coventry", kind: "CITY", x: 745, y: 515, slots: [["POTTERY"], ["MANUF", "COAL"], ["IRON", "MANUF"]] },
  KIDDERMINSTER: { name: "Kidderminster", kind: "CITY", x: 205, y: 545, slots: [["COTTON", "COAL"], ["COTTON"]] },
  WORCESTER: { name: "Worcester", kind: "CITY", x: 275, y: 635, slots: [["COTTON"], ["COTTON", "POTTERY"]] },
  REDDITCH: { name: "Redditch", kind: "CITY", x: 515, y: 625, slots: [["MANUF", "COAL"], ["IRON"]] },

  BREWERY_FARM_N: { name: "North Farm", kind: "FARM", x: 420, y: 120, slots: [["BREWERY"]] },
  BREWERY_FARM_SW: { name: "Cannock Farm", kind: "FARM", x: 430, y: 565, slots: [["BREWERY"]] },
};

const EDGE_SPECS: Array<[string, string, boolean, boolean]> = [
  ["WARRINGTON", "STOKE", true, true],
  ["STOKE", "BREWERY_FARM_N", true, true],
  ["STOKE", "STAFFORD", true, true],
  ["BREWERY_FARM_N", "UTTOXETER", false, true],
  ["UTTOXETER", "BURTON", true, true],
  ["BURTON", "NOTTINGHAM", true, true],
  ["BURTON", "TAMWORTH", true, true],
  ["STAFFORD", "CANNOCK", true, true],
  ["CANNOCK", "BURTON", false, true],
  ["CANNOCK", "WALSALL", true, true],
  ["CANNOCK", "WOLVERHAMPTON", true, true],
  ["SHREWSBURY", "COALBROOKDALE", true, true],
  ["COALBROOKDALE", "WOLVERHAMPTON", true, true],
  ["COALBROOKDALE", "KIDDERMINSTER", true, true],
  ["WOLVERHAMPTON", "WALSALL", true, true],
  ["WOLVERHAMPTON", "DUDLEY", true, true],
  ["WALSALL", "TAMWORTH", true, true],
  ["WALSALL", "BIRMINGHAM", true, true],
  ["TAMWORTH", "NUNEATON", true, true],
  ["TAMWORTH", "BIRMINGHAM", true, true],
  ["NUNEATON", "NOTTINGHAM", true, true],
  ["NUNEATON", "COVENTRY", true, true],
  ["DUDLEY", "KIDDERMINSTER", true, true],
  ["DUDLEY", "BIRMINGHAM", true, true],
  ["KIDDERMINSTER", "WORCESTER", true, true],
  ["WORCESTER", "GLOUCESTER", true, true],
  ["WORCESTER", "BREWERY_FARM_SW", true, true],
  ["BREWERY_FARM_SW", "REDDITCH", true, true],
  ["BIRMINGHAM", "REDDITCH", true, true],
  ["BIRMINGHAM", "COVENTRY", true, true],
  ["BIRMINGHAM", "OXFORD", true, true],
  ["COVENTRY", "OXFORD", false, true],
  ["REDDITCH", "GLOUCESTER", true, true],
  ["REDDITCH", "OXFORD", false, true],
];

export const INDUSTRY_SPECS: Record<
  IndustryKind,
  Array<{ level: number; cost: number; coal: number; iron: number; vp: number; inc: number; cubes?: number; barrels?: number; beer_sell?: number; canal_only: boolean; rail_only: boolean }>
> = {
  COAL: [
    { level: 1, cost: 5, coal: 0, iron: 0, vp: 1, inc: 4, cubes: 2, canal_only: true, rail_only: false },
    { level: 2, cost: 7, coal: 0, iron: 0, vp: 2, inc: 7, cubes: 3, canal_only: false, rail_only: false },
    { level: 3, cost: 8, coal: 0, iron: 1, vp: 3, inc: 6, cubes: 4, canal_only: false, rail_only: false },
    { level: 4, cost: 10, coal: 0, iron: 1, vp: 4, inc: 5, cubes: 5, canal_only: false, rail_only: true },
  ],
  IRON: [
    { level: 1, cost: 5, coal: 1, iron: 0, vp: 3, inc: 3, cubes: 4, canal_only: true, rail_only: false },
    { level: 2, cost: 7, coal: 1, iron: 0, vp: 5, inc: 3, cubes: 4, canal_only: false, rail_only: false },
    { level: 3, cost: 9, coal: 1, iron: 0, vp: 7, inc: 2, cubes: 5, canal_only: false, rail_only: false },
    { level: 4, cost: 12, coal: 1, iron: 0, vp: 9, inc: 1, cubes: 6, canal_only: false, rail_only: true },
  ],
  BREWERY: [
    { level: 1, cost: 5, coal: 0, iron: 1, vp: 4, inc: 4, barrels: 1, canal_only: true, rail_only: false },
    { level: 2, cost: 7, coal: 0, iron: 1, vp: 5, inc: 5, barrels: 2, canal_only: false, rail_only: false },
    { level: 3, cost: 9, coal: 0, iron: 1, vp: 7, inc: 5, barrels: 2, canal_only: false, rail_only: false },
    { level: 4, cost: 9, coal: 0, iron: 1, vp: 10, inc: 5, barrels: 2, canal_only: false, rail_only: true },
  ],
  COTTON: [
    { level: 1, cost: 12, coal: 0, iron: 0, vp: 5, inc: 5, beer_sell: 1, canal_only: true, rail_only: false },
    { level: 2, cost: 14, coal: 1, iron: 0, vp: 5, inc: 4, beer_sell: 1, canal_only: false, rail_only: false },
    { level: 3, cost: 16, coal: 1, iron: 1, vp: 9, inc: 3, beer_sell: 1, canal_only: false, rail_only: false },
    { level: 4, cost: 18, coal: 1, iron: 1, vp: 12, inc: 2, beer_sell: 1, canal_only: false, rail_only: true },
  ],
  MANUF: [
    { level: 1, cost: 8, coal: 1, iron: 0, vp: 3, inc: 5, beer_sell: 1, canal_only: true, rail_only: false },
    { level: 2, cost: 10, coal: 0, iron: 1, vp: 5, inc: 4, beer_sell: 1, canal_only: false, rail_only: false },
    { level: 3, cost: 12, coal: 1, iron: 0, vp: 7, inc: 3, beer_sell: 1, canal_only: false, rail_only: false },
    { level: 4, cost: 16, coal: 1, iron: 1, vp: 11, inc: 1, beer_sell: 2, canal_only: false, rail_only: true },
  ],
  POTTERY: [
    { level: 1, cost: 17, coal: 0, iron: 1, vp: 10, inc: 5, beer_sell: 1, canal_only: false, rail_only: false },
    { level: 2, cost: 0, coal: 1, iron: 0, vp: 1, inc: 1, beer_sell: 1, canal_only: false, rail_only: false },
    { level: 3, cost: 22, coal: 2, iron: 0, vp: 11, inc: 5, beer_sell: 2, canal_only: false, rail_only: false },
    { level: 4, cost: 24, coal: 2, iron: 0, vp: 20, inc: 5, beer_sell: 2, canal_only: false, rail_only: true },
  ],
};

export function coalPrice(n: number): number {
  if (n <= 0) return 8;
  return Math.min(8, Math.max(1, Math.floor((14 - n) / 2) + 1));
}

export function ironPrice(n: number): number {
  if (n <= 0) return 6;
  return Math.min(6, Math.max(1, Math.floor((10 - n) / 2) + 1));
}

export function playerNetworkNodes(state: BrassBoardState, color: BrassColor): Set<string> {
  const net = new Set<string>();
  Object.entries(state.cities).forEach(([cid, cs]) => {
    if (cs.slots.some((sl) => sl.tile?.owner === color)) net.add(cid);
  });
  Object.values(state.edges).forEach((e) => {
    if (e.owner === color) {
      net.add(e.a);
      net.add(e.b);
    }
  });
  return net;
}

export function connectedComponent(state: BrassBoardState, start: string): Set<string> {
  const adj: Record<string, string[]> = {};
  Object.values(state.edges).forEach((e) => {
    if (e.owner) {
      (adj[e.a] ??= []).push(e.b);
      (adj[e.b] ??= []).push(e.a);
    }
  });
  const seen = new Set<string>([start]);
  const q = [start];
  while (q.length > 0) {
    const cur = q.shift()!;
    (adj[cur] ?? []).forEach((nb) => {
      if (!seen.has(nb)) {
        seen.add(nb);
        q.push(nb);
      }
    });
  }
  return seen;
}

function buildDeck(nPlayers: number): BrassCard[] {
  const deck: BrassCard[] = [];
  const locs: Array<[string, number]> = [
    ["BIRMINGHAM", 3], ["COVENTRY", 3], ["STOKE", 3], ["WOLVERHAMPTON", 2],
    ["WALSALL", 2], ["BURTON", 2], ["COALBROOKDALE", 3], ["DUDLEY", 2],
    ["KIDDERMINSTER", 2], ["WORCESTER", 2], ["REDDITCH", 2], ["STAFFORD", 2],
    ["CANNOCK", 2], ["TAMWORTH", 2], ["NUNEATON", 2], ["UTTOXETER", 1],
  ];
  locs.forEach(([cid, cnt]) => {
    for (let i = 0; i < cnt; i++) deck.push({ kind: "LOCATION", city: cid, label: NODES[cid].name });
  });
  const inds: Array<[IndustryKind, string, number]> = [
    ["COTTON", "Cotton Mill", 6],
    ["MANUF", "Manufactures", 7],
    ["COAL", "Coal Mine", 4],
    ["IRON", "Iron Works", 4],
    ["BREWERY", "Brewery", 5],
    ["POTTERY", "Pottery", 3],
  ];
  inds.forEach(([ind, lbl, cnt]) => {
    for (let i = 0; i < cnt; i++) deck.push({ kind: "INDUSTRY", industry: ind, label: lbl });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 8 * nPlayers * (nPlayers === 2 ? 6 : 7));
}

export function createInitialBrassState(
  activeColors: BrassColor[] = ["RED", "BLUE"],
  difficulty = "medium"
): BrassBoardState {
  const colors: BrassColor[] = activeColors.length >= 2 ? activeColors : ["RED", "BLUE"];
  const deck = buildDeck(colors.length);
  const cities: Record<string, { slots: CitySlot[] }> = {};
  Object.entries(NODES).forEach(([nid, n]) => {
    if (n.kind === "CITY" || n.kind === "FARM") {
      cities[nid] = { slots: (n.slots ?? []).map((s) => ({ allowed: [...s], tile: null })) };
    }
  });
  const merchants: Record<string, { accept: IndustryKind[]; beer: boolean }> = {};
  Object.entries(NODES).forEach(([nid, n]) => {
    if (n.kind === "MERCHANT") merchants[nid] = { accept: [...(n.merchant_accept ?? [])], beer: true };
  });
  const edges: Record<string, EdgeState> = {};
  EDGE_SPECS.forEach(([a, b, canal, rail]) => {
    const sa = a < b ? a : b;
    const sb = a < b ? b : a;
    const eid = `${sa}|${sb}`;
    edges[eid] = { id: eid, a: sa, b: sb, canal, rail, owner: null, era_kind: null };
  });
  const players: Record<string, BrassPlayerState> = {};
  colors.forEach((c) => {
    players[c] = {
      cash: 17,
      vp: 0,
      income: 0,
      spent_this_round: 0,
      hand: deck.splice(0, 8),
      discard: [],
      mat_next: { COAL: 0, IRON: 0, BREWERY: 0, COTTON: 0, MANUF: 0, POTTERY: 0 },
    };
  });
  return {
    era: "CANAL",
    round: 1,
    phase: "playing",
    turn_order: [...colors],
    turn_idx: 0,
    actions_left: 1,
    coal_market: 12,
    iron_market: 8,
    draw_deck: deck,
    cities,
    edges,
    merchants,
    players,
    log: ["Canal Era Round 1 started (1 action per player this opening round)."],
    difficulty,
    winner: null,
  };
}

function flipTile(state: BrassBoardState, tile: BuiltTile, logs: string[]) {
  if (tile.flipped) return;
  tile.flipped = true;
  const p = state.players[tile.owner];
  p.vp += tile.vp;
  p.income = Math.min(30, p.income + tile.inc);
  logs.push(`${tile.owner} flipped L${tile.level} ${tile.industry} (+${tile.vp} VP, +${tile.inc} Inc)!`);
}

function consumeCoal(state: BrassBoardState, src: string, amount: number, logs: string[]): { ok: boolean; cost: number; err?: string } {
  const comp = connectedComponent(state, src);
  const ports = Object.keys(NODES).filter((k) => NODES[k].kind === "MERCHANT");
  let cost = 0;
  for (let i = 0; i < amount; i++) {
    let found: BuiltTile | null = null;
    for (const cid of Array.from(comp).sort()) {
      const cs = state.cities[cid];
      if (!cs) continue;
      const sl = cs.slots.find((x) => x.tile?.industry === "COAL" && !x.tile.flipped && (x.tile.cubes ?? 0) > 0);
      if (sl?.tile) { found = sl.tile; break; }
    }
    if (found) {
      found.cubes = (found.cubes ?? 1) - 1;
      if (found.cubes <= 0) flipTile(state, found, logs);
    } else {
      if (!ports.some((pt) => comp.has(pt))) return { ok: false, cost: 0, err: "No connected Coal Mine or Merchant Port." };
      cost += coalPrice(state.coal_market);
      if (state.coal_market > 0) state.coal_market -= 1;
    }
  }
  return { ok: true, cost };
}

function consumeIron(state: BrassBoardState, amount: number, logs: string[]): { ok: boolean; cost: number } {
  let cost = 0;
  for (let i = 0; i < amount; i++) {
    let found: BuiltTile | null = null;
    for (const cid of Object.keys(state.cities).sort()) {
      const sl = state.cities[cid].slots.find((x) => x.tile?.industry === "IRON" && !x.tile.flipped && (x.tile.cubes ?? 0) > 0);
      if (sl?.tile) { found = sl.tile; break; }
    }
    if (found) {
      found.cubes = (found.cubes ?? 1) - 1;
      if (found.cubes <= 0) flipTile(state, found, logs);
    } else {
      cost += ironPrice(state.iron_market);
      if (state.iron_market > 0) state.iron_market -= 1;
    }
  }
  return { ok: true, cost };
}

function consumeBeer(state: BrassBoardState, color: BrassColor, src: string, amount: number, logs: string[], merchantId?: string): string | null {
  const comp = connectedComponent(state, src);
  for (let i = 0; i < amount; i++) {
    let found: BuiltTile | null = null;
    for (const cs of Object.values(state.cities)) {
      const sl = cs.slots.find((x) => x.tile?.industry === "BREWERY" && x.tile.owner === color && !x.tile.flipped && (x.tile.barrels ?? 0) > 0);
      if (sl?.tile) { found = sl.tile; break; }
    }
    if (!found) {
      for (const cid of Array.from(comp).sort()) {
        const sl = state.cities[cid]?.slots.find((x) => x.tile?.industry === "BREWERY" && !x.tile.flipped && (x.tile.barrels ?? 0) > 0);
        if (sl?.tile) { found = sl.tile; break; }
      }
    }
    if (found) {
      found.barrels = (found.barrels ?? 1) - 1;
      if (found.barrels <= 0) flipTile(state, found, logs);
    } else if (merchantId && state.merchants[merchantId]?.beer) {
      state.merchants[merchantId].beer = false;
      const bonus = NODES[merchantId].beer_bonus!;
      const p = state.players[color];
      if (bonus.kind === "VP") p.vp += bonus.val;
      if (bonus.kind === "CASH") p.cash += bonus.val;
      if (bonus.kind === "INC") p.income = Math.min(30, p.income + bonus.val);
      logs.push(`${color} claimed Merchant Beer at ${merchantId} (+${bonus.val} ${bonus.kind})!`);
    } else {
      return "No Beer available (own Brewery, connected Brewery, or Merchant Beer).";
    }
  }
  return null;
}

function starsForNode(state: BrassBoardState, nid: string): number {
  if (NODES[nid].kind === "MERCHANT") return 2;
  const cs = state.cities[nid];
  if (!cs) return 0;
  return cs.slots.reduce((acc, sl) => acc + (sl.tile?.flipped ? (sl.tile.industry === "POTTERY" ? 2 : 1) : 0), 0);
}

function advanceTurnOrRound(state: BrassBoardState, logs: string[]): BrassColor | null {
  state.actions_left -= 1;
  if (state.actions_left > 0) {
    const cur = state.turn_order[state.turn_idx];
    if (state.players[cur].hand.length > 0) return cur;
  }

  state.turn_idx += 1;
  if (state.turn_idx < state.turn_order.length) {
    state.actions_left = state.era === "CANAL" && state.round === 1 ? 1 : 2;
    return state.turn_order[state.turn_idx];
  }

  const prev = [...state.turn_order];
  const nextOrder = [...prev].sort((a, b) => {
    const da = state.players[a].spent_this_round;
    const db = state.players[b].spent_this_round;
    return da !== db ? da - db : prev.indexOf(a) - prev.indexOf(b);
  });
  state.turn_order = nextOrder;

  nextOrder.forEach((c) => {
    const p = state.players[c];
    p.spent_this_round = 0;
    p.cash = Math.max(0, p.cash + p.income);
    while (p.hand.length < 8 && state.draw_deck.length > 0) {
      p.hand.push(state.draw_deck.pop()!);
    }
  });

  if (nextOrder.every((c) => state.players[c].hand.length === 0)) {
    Object.values(state.edges).forEach((e) => {
      if (e.owner) state.players[e.owner].vp += starsForNode(state, e.a) + starsForNode(state, e.b);
    });
    if (state.era === "CANAL") {
      Object.values(state.edges).forEach((e) => { e.owner = null; e.era_kind = null; });
      Object.values(state.cities).forEach((cs) => cs.slots.forEach((sl) => { if (sl.tile?.level === 1) sl.tile = null; }));
      Object.values(state.merchants).forEach((m) => { m.beer = true; });
      state.draw_deck = buildDeck(nextOrder.length);
      nextOrder.forEach((c) => {
        state.players[c].hand = state.draw_deck.splice(0, 8);
        state.players[c].discard = [];
      });
      state.era = "RAIL";
      state.round = 1;
      state.turn_idx = 0;
      state.actions_left = 2;
      logs.push("--- Rail Era Begins! Level 1 tiles removed, fresh 8-card hands dealt ---");
      return nextOrder[0];
    }
    const maxVp = Math.max(...nextOrder.map((c) => state.players[c].vp));
    let tops = nextOrder.filter((c) => state.players[c].vp === maxVp);
    if (tops.length > 1) {
      const maxInc = Math.max(...tops.map((c) => state.players[c].income));
      tops = tops.filter((c) => state.players[c].income === maxInc);
    }
    state.winner = tops[0];
    state.phase = "finished";
    logs.push(`Rail Era complete! ${state.winner} wins with ${maxVp} VP!`);
    return null;
  }

  state.round += 1;
  state.turn_idx = 0;
  state.actions_left = 2;
  logs.push(`--- ${state.era} Round ${state.round}: Order ${nextOrder.join(" → ")} ---`);
  return nextOrder[0];
}

export function executeLocalBrassAction(
  boardState: BrassBoardState,
  color: BrassColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: BrassBoardState; success: boolean; message: string; nextColor: BrassColor | null } {
  const state: BrassBoardState = JSON.parse(JSON.stringify(boardState));
  const logs = [...state.log];
  if (state.phase === "finished") return { state: boardState, success: false, message: "Game ended.", nextColor: null };
  const p = state.players[color];
  if (!p || p.hand.length === 0) return { state: boardState, success: false, message: "No cards.", nextColor: null };

  const cardIdx = Number(payload.card_idx ?? 0);
  if (cardIdx < 0 || cardIdx >= p.hand.length) return { state: boardState, success: false, message: "Select a valid card.", nextColor: null };
  const card = p.hand[cardIdx];

  if (actionType === "loan") {
    p.discard.push(...p.hand.splice(cardIdx, 1));
    p.cash += 30;
    p.income = Math.max(-10, p.income - 3);
    const msg = `${color} took a £30 Loan (-3 Income).`;
    logs.push(msg);
    const nxt = advanceTurnOrRound(state, logs);
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  }

  if (actionType === "scout") {
    if (p.hand.length < 3) return { state: boardState, success: false, message: "Need 3 cards in hand to Scout.", nextColor: null };
    const others = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i < p.hand.length && i !== cardIdx).slice(0, 2);
    const idxs = [cardIdx, ...others].sort((a, b) => b - a);
    idxs.forEach((i) => p.discard.push(...p.hand.splice(i, 1)));
    p.hand.push({ kind: "WILD_LOC", label: "Wild Location" }, { kind: "WILD_IND", label: "Wild Industry" });
    const msg = `${color} Scouted 3 cards for Wild Location + Wild Industry.`;
    logs.push(msg);
    const nxt = advanceTurnOrRound(state, logs);
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  }

  if (actionType === "develop") {
    const inds = (payload.industries as IndustryKind[]) ?? [];
    if (inds.length < 1 || inds.length > 2) return { state: boardState, success: false, message: "Pick 1 or 2 industries.", nextColor: null };
    let extra = 0;
    for (const ind of inds) {
      if (p.mat_next[ind] >= 4) return { state: boardState, success: false, message: `Maxed out ${ind}.`, nextColor: null };
      extra += consumeIron(state, 1, logs).cost;
      p.mat_next[ind] += 1;
    }
    if (p.cash < extra) return { state: boardState, success: false, message: `Need £${extra}.`, nextColor: null };
    p.cash -= extra;
    p.spent_this_round += extra;
    p.discard.push(...p.hand.splice(cardIdx, 1));
    const msg = `${color} Developed ${inds.join(", ")} (£${extra}).`;
    logs.push(msg);
    const nxt = advanceTurnOrRound(state, logs);
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  }

  if (actionType === "network") {
    const eid = String(payload.edge_id ?? "");
    const eid2 = payload.edge_id_2 ? String(payload.edge_id_2) : "";
    const edge = state.edges[eid];
    if (!edge || edge.owner) return { state: boardState, success: false, message: "Edge unavailable.", nextColor: null };
    const net = playerNetworkNodes(state, color);
    if (net.size > 0 && !net.has(edge.a) && !net.has(edge.b)) {
      return { state: boardState, success: false, message: "Link must connect to your network.", nextColor: null };
    }
    if (state.era === "CANAL") {
      if (!edge.canal) return { state: boardState, success: false, message: "Rail-only edge.", nextColor: null };
      if (p.cash < 3) return { state: boardState, success: false, message: "Need £3.", nextColor: null };
      p.cash -= 3;
      p.spent_this_round += 3;
      edge.owner = color;
      edge.era_kind = "CANAL";
    } else {
      if (!edge.rail) return { state: boardState, success: false, message: "Canal-only edge.", nextColor: null };
      const c1 = consumeCoal(state, edge.a, 1, logs);
      if (!c1.ok) return { state: boardState, success: false, message: c1.err!, nextColor: null };
      edge.owner = color;
      edge.era_kind = "RAIL";
      let total = 5 + c1.cost;
      if (eid2) {
        const edge2 = state.edges[eid2];
        if (!edge2 || edge2.owner || !edge2.rail || eid2 === eid) return { state: boardState, success: false, message: "Invalid 2nd rail.", nextColor: null };
        const c2 = consumeCoal(state, edge2.a, 1, logs);
        if (!c2.ok) return { state: boardState, success: false, message: c2.err!, nextColor: null };
        const bErr = consumeBeer(state, color, edge2.a, 1, logs);
        if (bErr) return { state: boardState, success: false, message: bErr, nextColor: null };
        edge2.owner = color;
        edge2.era_kind = "RAIL";
        total = 15 + c1.cost + c2.cost;
      }
      if (p.cash < total) return { state: boardState, success: false, message: `Need £${total}.`, nextColor: null };
      p.cash -= total;
      p.spent_this_round += total;
    }
    p.discard.push(...p.hand.splice(cardIdx, 1));
    const msg = `${color} expanded network.`;
    logs.push(msg);
    const nxt = advanceTurnOrRound(state, logs);
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  }

  if (actionType === "build") {
    const cid = String(payload.city_id ?? "");
    const sidx = Number(payload.slot_idx ?? 0);
    const cs = state.cities[cid];
    if (!cs || !cs.slots[sidx] || cs.slots[sidx].tile) return { state: boardState, success: false, message: "Invalid slot.", nextColor: null };
    const ind = (payload.industry as IndustryKind) || cs.slots[sidx].allowed[0];
    if (!cs.slots[sidx].allowed.includes(ind)) return { state: boardState, success: false, message: "Slot disallows that industry.", nextColor: null };
    if (state.era === "CANAL" && cs.slots.some((s) => s.tile?.owner === color)) {
      return { state: boardState, success: false, message: "Max 1 tile per city in Canal Era.", nextColor: null };
    }
    const net = playerNetworkNodes(state, color);
    if (card.kind === "LOCATION" && card.city !== cid) return { state: boardState, success: false, message: `Card is for ${card.city}.`, nextColor: null };
    if (card.kind === "INDUSTRY") {
      if (card.industry !== ind) return { state: boardState, success: false, message: `Card is for ${card.industry}.`, nextColor: null };
      if (net.size > 0 && !net.has(cid)) return { state: boardState, success: false, message: "City not in your network.", nextColor: null };
    }
    const lvlIdx = p.mat_next[ind];
    if (lvlIdx >= 4) return { state: boardState, success: false, message: `No ${ind} tiles left.`, nextColor: null };
    const spec = INDUSTRY_SPECS[ind][lvlIdx];
    if (state.era === "CANAL" && spec.rail_only) return { state: boardState, success: false, message: "Rail Era only.", nextColor: null };
    if (state.era === "RAIL" && spec.canal_only) return { state: boardState, success: false, message: "Develop past Level 1 first.", nextColor: null };

    const cRes = consumeCoal(state, cid, spec.coal, logs);
    if (!cRes.ok) return { state: boardState, success: false, message: cRes.err!, nextColor: null };
    const iRes = consumeIron(state, spec.iron, logs);
    const totalCost = spec.cost + cRes.cost + iRes.cost;
    if (p.cash < totalCost) return { state: boardState, success: false, message: `Need £${totalCost}.`, nextColor: null };

    p.cash -= totalCost;
    p.spent_this_round += totalCost;
    p.mat_next[ind] += 1;

    const tile: BuiltTile = { owner: color, industry: ind, level: spec.level, vp: spec.vp, inc: spec.inc, flipped: false, beer_sell: spec.beer_sell ?? 0 };
    if (ind === "COAL") {
      let cubes = spec.cubes ?? 2;
      const comp = connectedComponent(state, cid);
      const ports = Object.keys(NODES).filter((k) => NODES[k].kind === "MERCHANT");
      if (ports.some((pt) => comp.has(pt))) {
        while (cubes > 0 && state.coal_market < 14) { state.coal_market += 1; p.cash += coalPrice(state.coal_market); cubes -= 1; }
      }
      tile.cubes = cubes;
      if (cubes === 0) flipTile(state, tile, logs);
    } else if (ind === "IRON") {
      let cubes = spec.cubes ?? 4;
      while (cubes > 0 && state.iron_market < 10) { state.iron_market += 1; p.cash += ironPrice(state.iron_market); cubes -= 1; }
      tile.cubes = cubes;
      if (cubes === 0) flipTile(state, tile, logs);
    } else if (ind === "BREWERY") {
      tile.barrels = state.era === "CANAL" ? 1 : 2;
    }

    cs.slots[sidx].tile = tile;
    p.discard.push(...p.hand.splice(cardIdx, 1));
    const msg = `${color} built L${spec.level} ${ind} in ${cid} (£${totalCost}).`;
    logs.push(msg);
    const nxt = advanceTurnOrRound(state, logs);
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  }

  if (actionType === "sell") {
    const cid = String(payload.city_id ?? "");
    const sidx = Number(payload.slot_idx ?? 0);
    const mid = String(payload.merchant_id ?? "");
    const tile = state.cities[cid]?.slots[sidx]?.tile;
    const mer = state.merchants[mid];
    if (!tile || tile.owner !== color || tile.flipped || !mer || !mer.accept.includes(tile.industry)) {
      return { state: boardState, success: false, message: "Invalid Sell selection.", nextColor: null };
    }
    if (!connectedComponent(state, cid).has(mid)) {
      return { state: boardState, success: false, message: `${cid} is not linked to ${mid}.`, nextColor: null };
    }
    const bErr = consumeBeer(state, color, cid, tile.beer_sell ?? 1, logs, mid);
    if (bErr) return { state: boardState, success: false, message: bErr, nextColor: null };
    flipTile(state, tile, logs);
    p.discard.push(...p.hand.splice(cardIdx, 1));
    const msg = `${color} sold L${tile.level} ${tile.industry} to ${mid}!`;
    logs.push(msg);
    const nxt = advanceTurnOrRound(state, logs);
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  }

  return { state: boardState, success: false, message: "Unknown action.", nextColor: null };
}
