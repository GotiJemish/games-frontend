export type RiskColor = "RED" | "BLUE" | "GREEN" | "YELLOW" | "PURPLE" | "ORANGE";

export const RISK_COLORS: RiskColor[] = ["RED", "BLUE", "GREEN", "YELLOW", "PURPLE", "ORANGE"];

export const COLOR_STYLES: Record<
  RiskColor,
  { label: string; fill: string; stroke: string; pill: string; dot: string }
> = {
  RED: {
    label: "Red",
    fill: "#dc2626",
    stroke: "#7f1d1d",
    pill: "bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-400",
    dot: "bg-red-500",
  },
  BLUE: {
    label: "Blue",
    fill: "#2563eb",
    stroke: "#1e3a8a",
    pill: "bg-blue-500/15 border-blue-500/40 text-blue-600 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  GREEN: {
    label: "Green",
    fill: "#16a34a",
    stroke: "#14532d",
    pill: "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  YELLOW: {
    label: "Yellow",
    fill: "#eab308",
    stroke: "#713f12",
    pill: "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-400",
  },
  PURPLE: {
    label: "Purple",
    fill: "#9333ea",
    stroke: "#581c87",
    pill: "bg-purple-500/15 border-purple-500/40 text-purple-600 dark:text-purple-400",
    dot: "bg-purple-500",
  },
  ORANGE: {
    label: "Orange",
    fill: "#ea580c",
    stroke: "#7c2d12",
    pill: "bg-orange-500/15 border-orange-500/40 text-orange-600 dark:text-orange-400",
    dot: "bg-orange-500",
  },
};

export interface ContinentMeta {
  id: string;
  name: string;
  bonus: number;
  ring: string;
  territories: number[];
}

export const CONTINENTS: Record<string, ContinentMeta> = {
  north_america: { id: "north_america", name: "N. America", bonus: 5, ring: "#f59e0b", territories: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
  south_america: { id: "south_america", name: "S. America", bonus: 2, ring: "#ef4444", territories: [9, 10, 11, 12] },
  europe: { id: "europe", name: "Europe", bonus: 5, ring: "#3b82f6", territories: [13, 14, 15, 16, 17, 18, 19] },
  africa: { id: "africa", name: "Africa", bonus: 3, ring: "#a855f7", territories: [20, 21, 22, 23, 24, 25] },
  asia: { id: "asia", name: "Asia", bonus: 7, ring: "#22c55e", territories: [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37] },
  australia: { id: "australia", name: "Australia", bonus: 2, ring: "#14b8a6", territories: [38, 39, 40, 41] },
};

export interface TerritoryMeta {
  id: number;
  name: string;
  abbr: string;
  continent: string;
  x: number;
  y: number;
  neighbors: number[];
}

export const TERRITORIES: TerritoryMeta[] = [
  { id: 0, name: "Alaska", abbr: "ALK", continent: "north_america", x: 65, y: 95, neighbors: [1, 3, 29] },
  { id: 1, name: "NW Territory", abbr: "NWT", continent: "north_america", x: 155, y: 92, neighbors: [0, 2, 3, 4] },
  { id: 2, name: "Greenland", abbr: "GRL", continent: "north_america", x: 320, y: 62, neighbors: [1, 4, 5, 13] },
  { id: 3, name: "Alberta", abbr: "ALB", continent: "north_america", x: 140, y: 152, neighbors: [0, 1, 4, 6] },
  { id: 4, name: "Ontario", abbr: "ONT", continent: "north_america", x: 215, y: 156, neighbors: [1, 2, 3, 5, 6, 7] },
  { id: 5, name: "Quebec", abbr: "QUE", continent: "north_america", x: 288, y: 154, neighbors: [2, 4, 7] },
  { id: 6, name: "Western US", abbr: "WUS", continent: "north_america", x: 150, y: 218, neighbors: [3, 4, 7, 8] },
  { id: 7, name: "Eastern US", abbr: "EUS", continent: "north_america", x: 236, y: 222, neighbors: [4, 5, 6, 8] },
  { id: 8, name: "Central America", abbr: "CAM", continent: "north_america", x: 170, y: 284, neighbors: [6, 7, 9] },

  { id: 9, name: "Venezuela", abbr: "VEN", continent: "south_america", x: 230, y: 338, neighbors: [8, 10, 11] },
  { id: 10, name: "Peru", abbr: "PER", continent: "south_america", x: 225, y: 412, neighbors: [9, 11, 12] },
  { id: 11, name: "Brazil", abbr: "BRA", continent: "south_america", x: 300, y: 392, neighbors: [9, 10, 12, 20] },
  { id: 12, name: "Argentina", abbr: "ARG", continent: "south_america", x: 255, y: 488, neighbors: [10, 11] },

  { id: 13, name: "Iceland", abbr: "ICE", continent: "europe", x: 412, y: 108, neighbors: [2, 14, 15] },
  { id: 14, name: "Scandinavia", abbr: "SCA", continent: "europe", x: 495, y: 105, neighbors: [13, 15, 16, 19] },
  { id: 15, name: "Great Britain", abbr: "GBR", continent: "europe", x: 412, y: 168, neighbors: [13, 14, 16, 17] },
  { id: 16, name: "Northern Europe", abbr: "NEU", continent: "europe", x: 488, y: 176, neighbors: [14, 15, 17, 18, 19] },
  { id: 17, name: "Western Europe", abbr: "WEU", continent: "europe", x: 420, y: 234, neighbors: [15, 16, 18, 20] },
  { id: 18, name: "Southern Europe", abbr: "SEU", continent: "europe", x: 502, y: 236, neighbors: [16, 17, 19, 20, 21, 35] },
  { id: 19, name: "Ukraine", abbr: "UKR", continent: "europe", x: 572, y: 162, neighbors: [14, 16, 18, 26, 33, 35] },

  { id: 20, name: "North Africa", abbr: "NAF", continent: "africa", x: 445, y: 334, neighbors: [11, 17, 18, 21, 22, 23] },
  { id: 21, name: "Egypt", abbr: "EGY", continent: "africa", x: 528, y: 318, neighbors: [18, 20, 22, 35] },
  { id: 22, name: "East Africa", abbr: "EAF", continent: "africa", x: 568, y: 385, neighbors: [20, 21, 23, 24, 25, 35] },
  { id: 23, name: "Congo", abbr: "CON", continent: "africa", x: 502, y: 405, neighbors: [20, 22, 24] },
  { id: 24, name: "South Africa", abbr: "SAF", continent: "africa", x: 518, y: 482, neighbors: [22, 23, 25] },
  { id: 25, name: "Madagascar", abbr: "MAD", continent: "africa", x: 608, y: 468, neighbors: [22, 24] },

  { id: 26, name: "Ural", abbr: "URA", continent: "asia", x: 656, y: 135, neighbors: [19, 27, 33, 34] },
  { id: 27, name: "Siberia", abbr: "SIB", continent: "asia", x: 725, y: 102, neighbors: [26, 28, 30, 31, 34] },
  { id: 28, name: "Yakutsk", abbr: "YAK", continent: "asia", x: 805, y: 82, neighbors: [27, 29, 30] },
  { id: 29, name: "Kamchatka", abbr: "KAM", continent: "asia", x: 905, y: 96, neighbors: [0, 28, 30, 31, 32] },
  { id: 30, name: "Irkutsk", abbr: "IRK", continent: "asia", x: 798, y: 146, neighbors: [27, 28, 29, 31] },
  { id: 31, name: "Mongolia", abbr: "MON", continent: "asia", x: 808, y: 205, neighbors: [27, 29, 30, 32, 34] },
  { id: 32, name: "Japan", abbr: "JPN", continent: "asia", x: 918, y: 208, neighbors: [29, 31] },
  { id: 33, name: "Afghanistan", abbr: "AFG", continent: "asia", x: 654, y: 216, neighbors: [19, 26, 34, 35, 36] },
  { id: 34, name: "China", abbr: "CHN", continent: "asia", x: 768, y: 265, neighbors: [26, 27, 31, 33, 36, 37] },
  { id: 35, name: "Middle East", abbr: "MDE", continent: "asia", x: 598, y: 292, neighbors: [18, 19, 21, 22, 33, 36] },
  { id: 36, name: "India", abbr: "IND", continent: "asia", x: 706, y: 316, neighbors: [33, 34, 35, 37] },
  { id: 37, name: "Siam", abbr: "SIA", continent: "asia", x: 792, y: 334, neighbors: [34, 36, 38] },

  { id: 38, name: "Indonesia", abbr: "IDN", continent: "australia", x: 815, y: 408, neighbors: [37, 39, 40] },
  { id: 39, name: "New Guinea", abbr: "NGU", continent: "australia", x: 912, y: 402, neighbors: [38, 40, 41] },
  { id: 40, name: "W. Australia", abbr: "WAU", continent: "australia", x: 838, y: 484, neighbors: [38, 39, 41] },
  { id: 41, name: "E. Australia", abbr: "EAU", continent: "australia", x: 925, y: 482, neighbors: [39, 40] },
];

export interface RiskCard {
  territory_id: number | null;
  type: "infantry" | "cavalry" | "artillery" | "wild";
}

export interface TerritoryState {
  id: number;
  owner: RiskColor;
  troops: number;
}

export interface RiskBattleInfo {
  from: string;
  to: string;
  att_rolls: number[];
  def_rolls: number[];
  att_loss: number;
  def_loss: number;
  captured: boolean;
}

export interface RiskOccupyInfo {
  from_id: number;
  to_id: number;
  min_troops: number;
  max_troops: number;
}

export interface RiskBoardState {
  territories: TerritoryState[];
  players: Record<string, { cards: RiskCard[] }>;
  turn_order: RiskColor[];
  phase: "reinforce" | "attack" | "occupy" | "fortify";
  reinforcements: number;
  conquered_this_turn: boolean;
  pending_occupy: RiskOccupyInfo | null;
  last_battle: RiskBattleInfo | null;
  card_deck: RiskCard[];
  sets_traded: number;
  difficulty?: string;
  winner?: RiskColor | null;
}

export function findValidCardSet(cards: RiskCard[]): number[] | null {
  if (cards.length < 3) return null;
  const byType: Record<string, number[]> = { infantry: [], cavalry: [], artillery: [], wild: [] };
  cards.forEach((c, i) => byType[c.type].push(i));

  for (const t of ["infantry", "cavalry", "artillery"]) {
    const pool = [...byType[t], ...byType.wild];
    if (pool.length >= 3) return pool.slice(0, 3);
  }
  const chosen: number[] = [];
  const wilds = [...byType.wild];
  for (const t of ["infantry", "cavalry", "artillery"]) {
    if (byType[t].length > 0) chosen.push(byType[t][0]);
    else if (wilds.length > 0) chosen.push(wilds.pop()!);
    else return null;
  }
  return chosen.length === 3 ? chosen : null;
}

export function areConnectedOwned(territories: TerritoryState[], color: RiskColor, srcId: number, dstId: number): boolean {
  if (srcId === dstId) return false;
  if (territories[srcId]?.owner !== color || territories[dstId]?.owner !== color) return false;
  const visited = new Set([srcId]);
  const queue = [srcId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === dstId) return true;
    for (const nid of TERRITORIES[cur].neighbors) {
      if (!visited.has(nid) && territories[nid].owner === color) {
        visited.add(nid);
        queue.push(nid);
      }
    }
  }
  return false;
}

function calcReinforcements(territories: TerritoryState[], color: RiskColor): number {
  const owned = new Set(territories.filter((t) => t.owner === color).map((t) => t.id));
  if (owned.size === 0) return 0;
  let bonus = Math.max(3, Math.floor(owned.size / 3));
  for (const cont of Object.values(CONTINENTS)) {
    if (cont.territories.every((tid) => owned.has(tid))) bonus += cont.bonus;
  }
  return bonus;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialRiskState(colors: RiskColor[]): RiskBoardState {
  const perPlayer: Record<number, number> = { 2: 36, 3: 35, 4: 30, 5: 25, 6: 20 };
  const totalArmies = perPlayer[colors.length] ?? 30;
  const shuffledIds = shuffle(TERRITORIES.map((t) => t.id));
  const territories: TerritoryState[] = TERRITORIES.map((t) => ({ id: t.id, owner: colors[0], troops: 1 }));

  shuffledIds.forEach((tid, idx) => {
    territories[tid].owner = colors[idx % colors.length];
    territories[tid].troops = 1;
  });

  for (const col of colors) {
    const owned = territories.filter((t) => t.owner === col).map((t) => t.id);
    const extra = Math.max(0, totalArmies - owned.length);
    for (let i = 0; i < extra; i++) {
      const tid = owned[Math.floor(Math.random() * owned.length)];
      territories[tid].troops += 1;
    }
  }

  const types: ("infantry" | "cavalry" | "artillery")[] = ["infantry", "cavalry", "artillery"];
  const deck: RiskCard[] = shuffle([
    ...TERRITORIES.map((t) => ({ territory_id: t.id, type: types[t.id % 3] })),
    { territory_id: null, type: "wild" as const },
    { territory_id: null, type: "wild" as const },
  ]);

  const players: Record<string, { cards: RiskCard[] }> = {};
  for (const col of colors) players[col] = { cards: [] };

  return {
    territories,
    players,
    turn_order: [...colors],
    phase: "reinforce",
    reinforcements: calcReinforcements(territories, colors[0]),
    conquered_this_turn: false,
    pending_occupy: null,
    last_battle: null,
    card_deck: deck,
    sets_traded: 0,
    winner: null,
  };
}

export function executeLocalRiskAction(
  prev: RiskBoardState,
  color: RiskColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: RiskBoardState; message: string; nextTurn: RiskColor } | { error: string } {
  const state: RiskBoardState = JSON.parse(JSON.stringify(prev));
  const terr = state.territories;

  const finishTurn = (prefixMsg: string): { state: RiskBoardState; message: string; nextTurn: RiskColor } => {
    let note = "";
    if (state.conquered_this_turn && state.card_deck.length > 0) {
      const card = state.card_deck.pop()!;
      state.players[color].cards.push(card);
      note = ` Drew 1 Risk card (${card.type}).`;
    }
    const alive = state.turn_order.filter((c) => terr.some((t) => t.owner === c));
    if (alive.length <= 1) {
      state.winner = alive[0] ?? color;
      return { state, message: prefixMsg + note, nextTurn: color };
    }
    const idx = alive.indexOf(color);
    const nextCol = alive[(idx + 1) % alive.length];
    const reinf = calcReinforcements(terr, nextCol);
    state.phase = "reinforce";
    state.reinforcements = reinf;
    state.conquered_this_turn = false;
    state.pending_occupy = null;
    return { state, message: `${prefixMsg}${note} ${nextCol} receives +${reinf} troops.`, nextTurn: nextCol };
  };

  if (actionType === "trade_cards") {
    if (state.phase !== "reinforce") return { error: "Trade cards during Reinforce phase." };
    const cards = state.players[color].cards;
    const indices = (payload.indices as number[] | undefined) ?? findValidCardSet(cards);
    if (!indices || indices.length !== 3) return { error: "No valid 3-card set available." };
    const table = [4, 6, 8, 10, 12, 15];
    const bonus = state.sets_traded < table.length ? table[state.sets_traded] : 15 + (state.sets_traded - 5) * 5;
    state.sets_traded += 1;
    state.reinforcements += bonus;
    const picked = indices.map((i) => cards[i]);
    for (const c of picked) {
      if (c.territory_id !== null && terr[c.territory_id].owner === color) {
        terr[c.territory_id].troops += 2;
        break;
      }
    }
    for (const i of [...indices].sort((a, b) => b - a)) {
      const [used] = cards.splice(i, 1);
      state.card_deck.unshift(used);
    }
    return { state, message: `${color} traded card set for +${bonus} troops!`, nextTurn: color };
  }

  if (actionType === "place_troops") {
    if (state.phase !== "reinforce") return { error: "Not in Reinforce phase." };
    if (state.players[color].cards.length >= 5) return { error: "Holding 5+ cards; trade a set first." };
    const tid = Number(payload.territory_id);
    const amount = Number(payload.amount ?? 1);
    if (terr[tid]?.owner !== color) return { error: "Select your own territory." };
    if (amount < 1 || amount > state.reinforcements) return { error: "Invalid troop count." };
    terr[tid].troops += amount;
    state.reinforcements -= amount;
    let msg = `${color} deployed +${amount} to ${TERRITORIES[tid].name}.`;
    if (state.reinforcements === 0) {
      state.phase = "attack";
      msg += " Attack phase begins!";
    }
    return { state, message: msg, nextTurn: color };
  }

  if (actionType === "attack") {
    if (state.phase !== "attack") return { error: "Not in Attack phase." };
    const fromId = Number(payload.from_id);
    const toId = Number(payload.to_id);
    if (terr[fromId]?.owner !== color || terr[toId]?.owner === color) return { error: "Invalid attack targets." };
    if (!TERRITORIES[fromId].neighbors.includes(toId)) return { error: "Territories are not adjacent." };
    if (terr[fromId].troops < 2) return { error: "Need 2+ troops to attack." };

    const maxDice = Math.min(3, terr[fromId].troops - 1);
    const attCnt = Math.max(1, Math.min(maxDice, Number(payload.dice ?? maxDice)));
    const defColor = terr[toId].owner;
    const defCnt = Math.min(2, terr[toId].troops);

    const attRolls = Array.from({ length: attCnt }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => b - a);
    const defRolls = Array.from({ length: defCnt }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => b - a);

    let attLoss = 0;
    let defLoss = 0;
    for (let i = 0; i < Math.min(attRolls.length, defRolls.length); i++) {
      if (attRolls[i] > defRolls[i]) defLoss += 1;
      else attLoss += 1;
    }

    terr[fromId].troops -= attLoss;
    terr[toId].troops -= defLoss;
    state.last_battle = {
      from: TERRITORIES[fromId].name,
      to: TERRITORIES[toId].name,
      att_rolls: attRolls,
      def_rolls: defRolls,
      att_loss: attLoss,
      def_loss: defLoss,
      captured: false,
    };

    if (terr[toId].troops <= 0) {
      terr[toId].owner = color;
      terr[toId].troops = 0;
      state.conquered_this_turn = true;
      state.last_battle.captured = true;

      if (!terr.some((t) => t.owner === defColor)) {
        state.players[color].cards.push(...state.players[defColor].cards);
        state.players[defColor].cards = [];
      }
      const alive = state.turn_order.filter((c) => terr.some((t) => t.owner === c));
      if (alive.length === 1) {
        const moveAmt = Math.min(attCnt, terr[fromId].troops - 1);
        terr[fromId].troops -= moveAmt;
        terr[toId].troops = moveAmt;
        state.winner = color;
        return { state, message: `${color} conquered ${TERRITORIES[toId].name} and won World Domination!`, nextTurn: color };
      }

      const minMove = Math.min(attCnt, terr[fromId].troops - 1);
      const maxMove = terr[fromId].troops - 1;
      if (minMove === maxMove) {
        terr[fromId].troops -= minMove;
        terr[toId].troops = minMove;
        return { state, message: `${color} captured ${TERRITORIES[toId].name}!`, nextTurn: color };
      }
      state.phase = "occupy";
      state.pending_occupy = { from_id: fromId, to_id: toId, min_troops: minMove, max_troops: maxMove };
      return { state, message: `${color} captured ${TERRITORIES[toId].name}! Choose troops to occupy.`, nextTurn: color };
    }

    return {
      state,
      message: `${color} attacked ${TERRITORIES[toId].name} (${attRolls.join(",")} vs ${defRolls.join(",")}): -${attLoss} / -${defLoss}.`,
      nextTurn: color,
    };
  }

  if (actionType === "occupy") {
    if (state.phase !== "occupy" || !state.pending_occupy) return { error: "Not occupying." };
    const occ = state.pending_occupy;
    const amt = Number(payload.amount ?? occ.min_troops);
    if (amt < occ.min_troops || amt > occ.max_troops) return { error: "Invalid occupation amount." };
    terr[occ.from_id].troops -= amt;
    terr[occ.to_id].troops = amt;
    state.pending_occupy = null;
    state.phase = "attack";
    return { state, message: `${color} moved ${amt} troop(s) into ${TERRITORIES[occ.to_id].name}.`, nextTurn: color };
  }

  if (actionType === "end_attack") {
    if (state.phase !== "attack") return { error: "Not in Attack phase." };
    state.phase = "fortify";
    return { state, message: `${color} entered Fortify phase.`, nextTurn: color };
  }

  if (actionType === "fortify") {
    if (state.phase !== "fortify") return { error: "Not in Fortify phase." };
    const fromId = Number(payload.from_id);
    const toId = Number(payload.to_id);
    const amt = Number(payload.amount ?? 1);
    if (!areConnectedOwned(terr, color, fromId, toId)) return { error: "Must select two connected owned territories." };
    if (amt < 1 || amt >= terr[fromId].troops) return { error: "Must leave at least 1 troop behind." };
    terr[fromId].troops -= amt;
    terr[toId].troops += amt;
    return finishTurn(`${color} fortified ${TERRITORIES[toId].name} (+${amt}).`);
  }

  if (actionType === "end_turn") {
    if (state.phase === "reinforce" || state.phase === "occupy") return { error: "Finish deploying or occupying first." };
    return finishTurn(`${color} ended their turn.`);
  }

  return { error: `Unknown Risk action: ${actionType}` };
}
