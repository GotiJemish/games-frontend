export type GhColor = "RED" | "BLUE" | "GREEN" | "YELLOW";
export type ElementType = "FIRE" | "ICE" | "AIR" | "EARTH" | "LIGHT" | "DARK";

export interface HalfActionSpec {
  kind: "attack" | "move" | "heal" | "shield" | "loot" | "recover_lost";
  value: number;
  range?: number;
  targets?: number;
  pierce?: number;
  jump?: boolean;
  shield?: number;
  heal?: number;
  loot?: number;
  push?: number;
  attack?: number;
  stun?: boolean;
  disarm?: boolean;
  poison?: boolean;
  infuse?: ElementType;
  consume?: ElementType;
  bonus?: number;
  loss?: boolean;
  desc: string;
}

export interface AbilityCardDef {
  id: string;
  name: string;
  init: number;
  top: HalfActionSpec;
  bottom: HalfActionSpec;
  loss?: boolean;
}

export interface ClassSpec {
  class_name: string;
  title: string;
  max_hp: number;
  cards: AbilityCardDef[];
}

export interface DungeonTile {
  room: number;
  terrain: "FLOOR" | "OBSTACLE" | "TRAP" | "DOOR";
  door_id?: number;
  open: boolean;
  coin: boolean;
  treasure: boolean;
}

export interface MercenaryState {
  class_name: string;
  title: string;
  max_hp: number;
  hp: number;
  q: number;
  r: number;
  hand: string[];
  discard: string[];
  lost: string[];
  selected_cards: string[];
  init_card_id: string | null;
  long_resting: boolean;
  top_used: boolean;
  bottom_used: boolean;
  used_card_ids: string[];
  shield: number;
  poisoned: boolean;
  gold: number;
  xp: number;
  exhausted: boolean;
  mod_deck: ModCard[];
  mod_reshuffle: boolean;
}

export interface MonsterState {
  id: string;
  kind: string;
  name: string;
  elite: boolean;
  q: number;
  r: number;
  max_hp: number;
  hp: number;
  shield: number;
  round_shield: number;
  stunned: boolean;
  disarmed: boolean;
  poisoned: boolean;
}

export interface ModCard {
  label: string;
  delta: number;
  mult: number;
  reshuffle: boolean;
}

export interface InitiativeActor {
  type: "MERC" | "MONSTER";
  id: string;
  init: number;
}

export interface GloomhavenBoardState {
  scenario_name: string;
  tiles: Record<string, DungeonTile>;
  room_spawns?: Record<string, Array<{ kind: string; q: number; r: number }>>;
  revealed_rooms: number[];
  mercenaries: Record<string, MercenaryState>;
  monsters: Record<string, MonsterState>;
  monster_mod_deck: ModCard[];
  monster_mod_reshuffle: boolean;
  monster_actions: Record<string, { init: number; move?: number; attack?: number; range?: number; shield?: number; heal?: number; targets?: number; desc: string }>;
  elements: Record<ElementType, number>;
  turn_order: GhColor[];
  round: number;
  phase: "select_cards" | "play_turn" | "finished";
  initiative_order: InitiativeActor[];
  initiative_idx: number;
  combat_log: string[];
  difficulty: string;
  winner: string | null;
  outcome: "victory" | "defeat" | null;
}

export const GH_COLORS: GhColor[] = ["RED", "BLUE", "GREEN", "YELLOW"];
export const ELEMENTS: ElementType[] = ["FIRE", "ICE", "AIR", "EARTH", "LIGHT", "DARK"];
export const HEX_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, -1],
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
];

export const MERCENARY_CLASSES: Record<GhColor, ClassSpec> = {
  RED: {
    class_name: "Inox Brute",
    title: "Frontline Juggernaut",
    max_hp: 10,
    cards: [
      { id: "brute_trample", name: "Trample", init: 72, top: { kind: "attack", value: 3, range: 1, pierce: 2, desc: "Attack 3 (Pierce 2)" }, bottom: { kind: "move", value: 4, jump: true, desc: "Move 4 (Jump)" } },
      { id: "brute_sweeping", name: "Sweeping Blow", init: 64, top: { kind: "attack", value: 3, range: 1, targets: 2, desc: "Attack 3, Target 2" }, bottom: { kind: "move", value: 3, shield: 1, desc: "Move 3, Shield 1" } },
      { id: "brute_shield_bash", name: "Shield Bash", init: 15, top: { kind: "attack", value: 4, range: 1, stun: true, loss: true, desc: "Attack 4, Stun (Lost)" }, bottom: { kind: "shield", value: 2, desc: "Shield 2 this round" } },
      { id: "brute_grab_go", name: "Grab and Go", init: 87, top: { kind: "loot", value: 1, desc: "Loot 1 (range 1)" }, bottom: { kind: "move", value: 4, desc: "Move 4" } },
      { id: "brute_provoking", name: "Provoking Roar", init: 10, top: { kind: "attack", value: 2, range: 1, disarm: true, desc: "Attack 2, Disarm" }, bottom: { kind: "heal", value: 3, range: 0, desc: "Heal 3 Self" } },
      { id: "brute_leaping", name: "Leaping Cleave", init: 54, top: { kind: "attack", value: 3, range: 1, infuse: "AIR", desc: "Attack 3, Infuse Air" }, bottom: { kind: "move", value: 3, jump: true, infuse: "AIR", desc: "Move 3 (Jump)" } },
      { id: "brute_warding", name: "Warding Strength", init: 32, top: { kind: "attack", value: 3, range: 1, desc: "Attack 3" }, bottom: { kind: "shield", value: 1, heal: 2, desc: "Shield 1, Heal 2" } },
      { id: "brute_assault", name: "Overwhelming Assault", init: 61, top: { kind: "attack", value: 6, range: 1, loss: true, desc: "Attack 6 (Lost)" }, bottom: { kind: "move", value: 3, push: 1, desc: "Move 3" } },
    ],
  },
  BLUE: {
    class_name: "Orchid Spellweaver",
    title: "Elemental Mystic",
    max_hp: 7,
    cards: [
      { id: "sw_fire_orbs", name: "Fire Orbs", init: 69, top: { kind: "attack", value: 3, range: 3, targets: 3, infuse: "FIRE", loss: true, desc: "Attack 3, R3, Target 3, Fire (Lost)" }, bottom: { kind: "move", value: 3, desc: "Move 3" } },
      { id: "sw_mana_bolt", name: "Mana Bolt", init: 7, top: { kind: "attack", value: 2, range: 3, consume: "FIRE", bonus: 2, desc: "Attack 2, R3 (Fire: +2)" }, bottom: { kind: "heal", value: 3, range: 2, desc: "Heal 3, Range 2" } },
      { id: "sw_frost_armor", name: "Frost Armor", init: 20, top: { kind: "attack", value: 2, range: 3, infuse: "ICE", desc: "Attack 2, R3, Infuse Ice" }, bottom: { kind: "shield", value: 2, heal: 1, desc: "Shield 2, Heal 1 Self" } },
      { id: "sw_flame_strike", name: "Flame Strike", init: 36, top: { kind: "attack", value: 3, range: 2, consume: "FIRE", bonus: 1, infuse: "FIRE", desc: "Attack 3, R2 (+1 if Fire)" }, bottom: { kind: "attack", value: 2, range: 2, desc: "Attack 2, Range 2" } },
      { id: "sw_impaling", name: "Impaling Eruption", init: 70, top: { kind: "attack", value: 4, range: 3, infuse: "EARTH", loss: true, desc: "Attack 4, R3, Earth (Lost)" }, bottom: { kind: "move", value: 4, desc: "Move 4" } },
      { id: "sw_crackling", name: "Crackling Air", init: 25, top: { kind: "attack", value: 3, range: 3, infuse: "AIR", desc: "Attack 3, R3, Infuse Air" }, bottom: { kind: "move", value: 3, infuse: "AIR", desc: "Move 3, Infuse Air" } },
      { id: "sw_aid_ether", name: "Aid from Ether", init: 91, top: { kind: "heal", value: 4, range: 3, desc: "Heal 4, Range 3" }, bottom: { kind: "move", value: 2, shield: 1, desc: "Move 2, Shield 1" } },
      { id: "sw_reviving_ether", name: "Reviving Ether", init: 80, top: { kind: "recover_lost", value: 99, loss: true, desc: "Recover ALL Lost cards (Lost)" }, bottom: { kind: "move", value: 4, jump: true, infuse: "DARK", desc: "Move 4 (Jump)" } },
    ],
  },
  GREEN: {
    class_name: "Human Scoundrel",
    title: "Shadow Assassin",
    max_hp: 8,
    cards: [
      { id: "sc_backstab", name: "Backstab", init: 6, top: { kind: "attack", value: 5, range: 1, loss: true, desc: "Attack 5 (Lost)" }, bottom: { kind: "move", value: 4, desc: "Move 4" } },
      { id: "sc_single_out", name: "Single Out", init: 86, top: { kind: "attack", value: 4, range: 1, desc: "Attack 4" }, bottom: { kind: "loot", value: 2, desc: "Loot 2 (range 2)" } },
      { id: "sc_venom_shiv", name: "Venom Shiv", init: 60, top: { kind: "attack", value: 3, range: 1, poison: true, desc: "Attack 3, Poison" }, bottom: { kind: "move", value: 5, desc: "Move 5" } },
      { id: "sc_flanking", name: "Flanking Strike", init: 4, top: { kind: "attack", value: 3, range: 1, desc: "Attack 3 (Init 4!)" }, bottom: { kind: "move", value: 4, desc: "Move 4" } },
      { id: "sc_throwing", name: "Throwing Knives", init: 10, top: { kind: "attack", value: 2, range: 3, targets: 2, desc: "Attack 2, R3, Target 2" }, bottom: { kind: "move", value: 3, desc: "Move 3" } },
      { id: "sc_quick_hands", name: "Quick Hands", init: 64, top: { kind: "attack", value: 2, range: 1, desc: "Attack 2" }, bottom: { kind: "move", value: 3, loot: 1, desc: "Move 3, Loot 1" } },
      { id: "sc_swift_bow", name: "Swift Bow", init: 36, top: { kind: "attack", value: 3, range: 4, desc: "Attack 3, Range 4" }, bottom: { kind: "move", value: 3, jump: true, desc: "Move 3 (Jump)" } },
      { id: "sc_smoke_bomb", name: "Smoke Bomb", init: 12, top: { kind: "heal", value: 3, shield: 1, infuse: "DARK", desc: "Heal 3, Shield 1, Dark" }, bottom: { kind: "move", value: 4, jump: true, desc: "Move 4 (Jump)" } },
    ],
  },
  YELLOW: {
    class_name: "Savvas Cragheart",
    title: "Stone Geomancer",
    max_hp: 10,
    cards: [
      { id: "ch_avalanche", name: "Avalanche", init: 75, top: { kind: "attack", value: 4, range: 1, targets: 2, infuse: "EARTH", loss: true, desc: "Attack 4, Target 2, Earth (Lost)" }, bottom: { kind: "move", value: 3, desc: "Move 3" } },
      { id: "ch_crater", name: "Crater", init: 61, top: { kind: "attack", value: 3, range: 3, infuse: "EARTH", desc: "Attack 3, R3, Infuse Earth" }, bottom: { kind: "move", value: 3, jump: true, desc: "Move 3 (Jump)" } },
      { id: "ch_boulder", name: "Massive Boulder", init: 87, top: { kind: "attack", value: 3, range: 3, consume: "EARTH", bonus: 2, infuse: "EARTH", desc: "Attack 3, R3 (Earth: +2)" }, bottom: { kind: "move", value: 4, desc: "Move 4" } },
      { id: "ch_rumbling", name: "Rumbling Advance", init: 29, top: { kind: "heal", value: 4, range: 1, infuse: "EARTH", desc: "Heal 4 Self, Infuse Earth" }, bottom: { kind: "move", value: 2, shield: 1, desc: "Move 2, Shield 1" } },
      { id: "ch_tornado", name: "Dirt Tornado", init: 82, top: { kind: "attack", value: 2, range: 3, targets: 3, desc: "Attack 2, R3, Target 3" }, bottom: { kind: "move", value: 3, desc: "Move 3" } },
      { id: "ch_heaving", name: "Heaving Swing", init: 57, top: { kind: "attack", value: 3, range: 1, pierce: 2, desc: "Attack 3, Pierce 2" }, bottom: { kind: "move", value: 3, desc: "Move 3" } },
      { id: "ch_backup", name: "Backup Ammunition", init: 77, top: { kind: "attack", value: 2, range: 4, targets: 2, desc: "Attack 2, R4, Target 2" }, bottom: { kind: "heal", value: 3, range: 2, desc: "Heal 3, Range 2" } },
      { id: "ch_unstable", name: "Unstable Upheaval", init: 13, top: { kind: "attack", value: 4, range: 2, infuse: "EARTH", desc: "Attack 4, R2, Earth" }, bottom: { kind: "shield", value: 2, desc: "Shield 2 this round" } },
    ],
  },
};

export const MONSTER_TEMPLATES: Record<
  string,
  {
    name: string;
    max_hp: number;
    move: number;
    attack: number;
    range: number;
    shield: number;
    elite?: boolean;
    actions: Array<{ init: number; move?: number; attack?: number; range?: number; shield?: number; heal?: number; targets?: number; desc: string }>;
  }
> = {
  BANDIT_GUARD: {
    name: "Bandit Guard",
    max_hp: 5,
    move: 2,
    attack: 3,
    range: 1,
    shield: 0,
    actions: [
      { init: 15, move: 1, attack: 2, shield: 1, desc: "Move 1, Attack 2, Shield 1" },
      { init: 30, move: 2, attack: 3, shield: 0, desc: "Move 2, Attack 3" },
      { init: 50, move: 2, attack: 3, shield: 0, desc: "Move 2, Attack 3" },
      { init: 70, move: 1, attack: 4, shield: 0, desc: "Move 1, Attack 4" },
    ],
  },
  BANDIT_ARCHER: {
    name: "Bandit Archer",
    max_hp: 4,
    move: 2,
    attack: 2,
    range: 4,
    shield: 0,
    actions: [
      { init: 16, move: 1, attack: 2, range: 4, desc: "Move 1, Attack 2 (R4)" },
      { init: 31, move: 2, attack: 3, range: 3, desc: "Move 2, Attack 3 (R3)" },
      { init: 44, move: 0, attack: 3, range: 5, desc: "Attack 3 (R5)" },
      { init: 56, move: 2, attack: 2, range: 4, desc: "Move 2, Attack 2 (R4)" },
    ],
  },
  LIVING_BONES: {
    name: "Living Bones",
    max_hp: 6,
    move: 3,
    attack: 3,
    range: 1,
    shield: 1,
    actions: [
      { init: 20, move: 3, attack: 2, targets: 2, desc: "Move 3, Attack 2 (Target 2)" },
      { init: 45, move: 2, attack: 3, shield: 1, desc: "Move 2, Attack 3, Shield 1" },
      { init: 74, move: 2, attack: 4, shield: 0, desc: "Move 2, Attack 4" },
    ],
  },
  CULTIST_BOSS: {
    name: "Barrow Necromancer",
    max_hp: 11,
    move: 2,
    attack: 4,
    range: 2,
    shield: 1,
    elite: true,
    actions: [
      { init: 10, move: 2, attack: 3, heal: 2, desc: "Move 2, Attack 3, Heal 2 Self" },
      { init: 39, move: 2, attack: 4, targets: 2, desc: "Move 2, Attack 4 (Target 2)" },
      { init: 63, move: 1, attack: 5, shield: 1, desc: "Move 1, Attack 5, Shield 1" },
    ],
  },
};

export function coordKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseCoord(key: string): [number, number] {
  const [qs, rs] = key.split(",");
  return [Number(qs), Number(rs)];
}

export function hexDist(q1: number, r1: number, q2: number, r2: number): number {
  const dq = q1 - q2;
  const dr = r1 - r2;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export function reachableHexes(
  state: GloomhavenBoardState,
  startQ: number,
  startR: number,
  steps: number,
  jump = false,
  isMonster = false
): Set<string> {
  const occ: Record<string, string> = {};
  Object.entries(state.mercenaries).forEach(([c, m]) => {
    if (!m.exhausted) occ[coordKey(m.q, m.r)] = `MERC:${c}`;
  });
  Object.values(state.monsters).forEach((m) => {
    if (m.hp > 0) occ[coordKey(m.q, m.r)] = `MON:${m.id}`;
  });

  const visited: Record<string, number> = { [coordKey(startQ, startR)]: 0 };
  const queue: Array<[number, number, number]> = [[startQ, startR, 0]];
  const valid = new Set<string>();

  while (queue.length > 0) {
    const [cq, cr, d] = queue.shift()!;
    if (d >= steps) continue;
    HEX_DIRS.forEach(([dq, dr]) => {
      const nq = cq + dq;
      const nr = cr + dr;
      const nk = coordKey(nq, nr);
      const t = state.tiles[nk];
      if (!t) return;
      const isDoor = t.terrain === "DOOR";
      if (!t.open && !(!isMonster && isDoor)) return;
      if (t.terrain === "OBSTACLE" && !jump) return;
      if (isMonster && t.terrain === "TRAP") return;

      const occupant = occ[nk];
      if (occupant) {
        const sameTeam = isMonster ? occupant.startsWith("MON:") : occupant.startsWith("MERC:");
        if (!sameTeam && !jump) return;
      }

      const nd = d + 1;
      if (visited[nk] === undefined || nd < visited[nk]) {
        visited[nk] = nd;
        queue.push([nq, nr, nd]);
        if (!occupant && t.terrain !== "OBSTACLE") valid.add(nk);
      }
    });
  }
  return valid;
}

function buildModifierDeck(): ModCard[] {
  const deck: ModCard[] = [];
  for (let i = 0; i < 6; i++) deck.push({ label: "+0", delta: 0, mult: 1, reshuffle: false });
  for (let i = 0; i < 5; i++) deck.push({ label: "+1", delta: 1, mult: 1, reshuffle: false });
  for (let i = 0; i < 5; i++) deck.push({ label: "-1", delta: -1, mult: 1, reshuffle: false });
  deck.push({ label: "+2", delta: 2, mult: 1, reshuffle: false });
  deck.push({ label: "-2", delta: -2, mult: 1, reshuffle: false });
  deck.push({ label: "×2", delta: 0, mult: 2, reshuffle: true });
  deck.push({ label: "Miss", delta: 0, mult: 0, reshuffle: true });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function spawnRoomMonsters(state: GloomhavenBoardState, roomId: number) {
  const specs = state.room_spawns?.[String(roomId)] ?? [];
  let idx = Object.keys(state.monsters).length + 1;
  const kinds: string[] = [];
  specs.forEach((sp) => {
    const tmpl = MONSTER_TEMPLATES[sp.kind];
    const mid = `${sp.kind}_${idx++}`;
    state.monsters[mid] = {
      id: mid,
      kind: sp.kind,
      name: tmpl.name,
      elite: Boolean(tmpl.elite),
      q: sp.q,
      r: sp.r,
      max_hp: tmpl.max_hp,
      hp: tmpl.max_hp,
      shield: tmpl.shield,
      round_shield: 0,
      stunned: false,
      disarmed: false,
      poisoned: false,
    };
    if (!kinds.includes(sp.kind)) kinds.push(sp.kind);
  });
  return kinds;
}

export function createInitialGloomhavenState(
  activeColors: GhColor[] = ["RED", "BLUE"],
  difficulty = "medium"
): GloomhavenBoardState {
  const colors: GhColor[] = activeColors.length >= 2 ? activeColors : ["RED", "BLUE"];
  const tiles: Record<string, DungeonTile> = {};
  const addRoom = (roomId: number, qMin: number, qMax: number, rMin: number, rMax: number) => {
    for (let r = rMin; r <= rMax; r++) {
      for (let q = qMin; q <= qMax; q++) {
        tiles[coordKey(q, r)] = { room: roomId, terrain: "FLOOR", open: roomId === 1, coin: false, treasure: false };
      }
    }
  };
  addRoom(1, 0, 3, 0, 3);
  tiles["4,1"] = { room: 1, terrain: "DOOR", door_id: 2, open: false, coin: false, treasure: false };
  addRoom(2, 5, 8, -1, 2);
  tiles["9,0"] = { room: 2, terrain: "DOOR", door_id: 3, open: false, coin: false, treasure: false };
  addRoom(3, 10, 13, -2, 1);

  ["2,1", "6,0", "7,2", "11,-1", "11,1"].forEach((k) => { if (tiles[k]) tiles[k].terrain = "OBSTACLE"; });
  ["1,2", "6,1", "10,0"].forEach((k) => { if (tiles[k]) tiles[k].terrain = "TRAP"; });
  tiles["3,0"].coin = true;
  tiles["7,0"].coin = true;
  tiles["13,-1"].treasure = true;

  const spawns = [[0, 1], [0, 2], [1, 0], [1, 1]];
  const mercenaries: Record<string, MercenaryState> = {};
  colors.forEach((c, idx) => {
    const cls = MERCENARY_CLASSES[c];
    const [sq, sr] = spawns[idx % spawns.length];
    mercenaries[c] = {
      class_name: cls.class_name,
      title: cls.title,
      max_hp: cls.max_hp,
      hp: cls.max_hp,
      q: sq,
      r: sr,
      hand: cls.cards.map((x) => x.id),
      discard: [],
      lost: [],
      selected_cards: [],
      init_card_id: null,
      long_resting: false,
      top_used: false,
      bottom_used: false,
      used_card_ids: [],
      shield: 0,
      poisoned: false,
      gold: 0,
      xp: 0,
      exhausted: false,
      mod_deck: buildModifierDeck(),
      mod_reshuffle: false,
    };
  });

  const state: GloomhavenBoardState = {
    scenario_name: "Scenario #1: Black Barrow",
    tiles,
    room_spawns: {
      "1": [
        { kind: "BANDIT_GUARD", q: 2, r: 2 },
        { kind: "BANDIT_GUARD", q: 3, r: 2 },
        { kind: "BANDIT_ARCHER", q: 2, r: 3 },
      ],
      "2": [
        { kind: "BANDIT_GUARD", q: 7, r: 1 },
        { kind: "BANDIT_ARCHER", q: 8, r: -1 },
        { kind: "LIVING_BONES", q: 6, r: 2 },
      ],
      "3": [
        { kind: "LIVING_BONES", q: 12, r: -1 },
        { kind: "LIVING_BONES", q: 12, r: 1 },
        { kind: "CULTIST_BOSS", q: 13, r: 0 },
      ],
    },
    revealed_rooms: [1],
    mercenaries,
    monsters: {},
    monster_mod_deck: buildModifierDeck(),
    monster_mod_reshuffle: false,
    monster_actions: {},
    elements: { FIRE: 0, ICE: 0, AIR: 0, EARTH: 0, LIGHT: 0, DARK: 0 },
    turn_order: [...colors],
    round: 1,
    phase: "select_cards",
    initiative_order: [],
    initiative_idx: 0,
    combat_log: ["Entered The Black Barrow. Select 2 cards for Round 1!"],
    difficulty,
    winner: null,
    outcome: null,
  };
  spawnRoomMonsters(state, 1);
  return state;
}

function drawMod(deckHolder: { mod_deck: ModCard[]; mod_reshuffle: boolean }): ModCard {
  if (deckHolder.mod_deck.length === 0) deckHolder.mod_deck = buildModifierDeck();
  const c = deckHolder.mod_deck.pop()!;
  if (c.reshuffle) deckHolder.mod_reshuffle = true;
  return c;
}

function aliveMercs(state: GloomhavenBoardState): GhColor[] {
  return state.turn_order.filter((c) => !state.mercenaries[c].exhausted);
}

function aliveMonsters(state: GloomhavenBoardState): MonsterState[] {
  return Object.values(state.monsters).filter((m) => m.hp > 0);
}

function checkScenarioEnd(state: GloomhavenBoardState, logs: string[]): boolean {
  if (aliveMercs(state).length === 0) {
    state.phase = "finished";
    state.winner = "MONSTERS";
    state.outcome = "defeat";
    logs.push("All mercenaries are exhausted! Scenario failed.");
    return true;
  }
  if (state.revealed_rooms.length >= 3 && aliveMonsters(state).length === 0) {
    state.phase = "finished";
    state.winner = state.turn_order[0];
    state.outcome = "victory";
    logs.push("Black Barrow cleared! Mercenary Victory!");
    return true;
  }
  return false;
}

function executeMonsterKind(state: GloomhavenBoardState, kind: string, logs: string[]) {
  const act = state.monster_actions[kind];
  if (!act) return;
  const mons = aliveMonsters(state).filter((m) => m.kind === kind);
  const mercs = aliveMercs(state);
  if (mons.length === 0 || mercs.length === 0) return;

  const tmpl = MONSTER_TEMPLATES[kind];
  const rng = act.range ?? tmpl.range;
  const baseMove = act.move ?? 0;
  const baseAtk = act.attack ?? 0;
  const targets = act.targets ?? 1;

  mons.forEach((mon) => {
    if (mon.stunned) {
      mon.stunned = false;
      logs.push(`${mon.name} is Stunned.`);
      return;
    }
    mon.round_shield = act.shield ?? 0;
    if (act.heal) {
      const h = Math.min(act.heal, mon.max_hp - mon.hp);
      mon.hp += h;
      if (h > 0) logs.push(`${mon.name} heals ${h} HP.`);
    }

    const sortedFocus = [...mercs].sort((a, b) => {
      const ma = state.mercenaries[a];
      const mb = state.mercenaries[b];
      return hexDist(mon.q, mon.r, ma.q, ma.r) - hexDist(mon.q, mon.r, mb.q, mb.r);
    });
    const fMerc = state.mercenaries[sortedFocus[0]];
    if (baseMove > 0 && hexDist(mon.q, mon.r, fMerc.q, fMerc.r) > rng) {
      const reach = Array.from(reachableHexes(state, mon.q, mon.r, baseMove, false, true));
      if (reach.length > 0) {
        reach.sort((ak, bk) => {
          const [aq, ar] = parseCoord(ak);
          const [bq, br] = parseCoord(bk);
          return hexDist(aq, ar, fMerc.q, fMerc.r) - hexDist(bq, br, fMerc.q, fMerc.r);
        });
        [mon.q, mon.r] = parseCoord(reach[0]);
      }
    }

    if (mon.disarmed) {
      mon.disarmed = false;
      return;
    }

    if (baseAtk > 0) {
      const inRange = aliveMercs(state)
        .map((c) => ({ c, d: hexDist(mon.q, mon.r, state.mercenaries[c].q, state.mercenaries[c].r) }))
        .filter((x) => x.d <= rng)
        .sort((a, b) => a.d - b.d);

      inRange.slice(0, targets).forEach(({ c }) => {
        const tm = state.mercenaries[c];
        const mod = drawMod({ mod_deck: state.monster_mod_deck, mod_reshuffle: state.monster_mod_reshuffle });
        const raw = mod.mult === 0 ? 0 : mod.delta !== 0 ? Math.max(0, baseAtk + mod.delta) : baseAtk * mod.mult;
        const dmg = Math.max(0, raw - tm.shield);
        tm.hp = Math.max(0, tm.hp - dmg);
        if (tm.hp === 0) tm.exhausted = true;
        logs.push(`${mon.name} hits ${c} for ${dmg} (${mod.label}).`);
      });
    }
  });
}

function advanceInitiative(state: GloomhavenBoardState, logs: string[]): GhColor | null {
  if (checkScenarioEnd(state, logs)) return null;

  while (state.initiative_idx < state.initiative_order.length) {
    const actor = state.initiative_order[state.initiative_idx++];
    if (actor.type === "MONSTER") {
      executeMonsterKind(state, actor.id, logs);
      if (checkScenarioEnd(state, logs)) return null;
    } else {
      const c = actor.id as GhColor;
      const merc = state.mercenaries[c];
      if (merc.exhausted) continue;
      if (merc.long_resting) {
        merc.hp = Math.min(merc.max_hp, merc.hp + 2);
        if (merc.discard.length > 0) {
          const lost = merc.discard.shift()!;
          merc.lost.push(lost);
          merc.hand.push(...merc.discard);
          merc.discard = [];
        }
        logs.push(`${c} Long Rests (+2 HP, recovers discard).`);
        continue;
      }
      state.phase = "play_turn";
      return c;
    }
  }

  ELEMENTS.forEach((el) => {
    if (state.elements[el] > 0) state.elements[el] -= 1;
  });
  Object.values(state.mercenaries).forEach((m) => {
    m.shield = 0;
    m.selected_cards = [];
    m.init_card_id = null;
    m.long_resting = false;
    m.top_used = false;
    m.bottom_used = false;
    m.used_card_ids = [];
    if (!m.exhausted && m.hand.length < 2 && m.discard.length < 2) {
      m.exhausted = true;
      logs.push(`${m.class_name} exhausted!`);
    }
  });
  if (checkScenarioEnd(state, logs)) return null;

  state.round += 1;
  state.phase = "select_cards";
  state.initiative_order = [];
  state.initiative_idx = 0;
  state.monster_actions = {};
  const alive = aliveMercs(state);
  logs.push(`--- Round ${state.round}: Select 2 Cards ---`);
  return alive[0] ?? null;
}

export function executeLocalGloomhavenAction(
  boardState: GloomhavenBoardState,
  color: GhColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: GloomhavenBoardState; success: boolean; message: string; nextColor: GhColor | null } {
  const state: GloomhavenBoardState = JSON.parse(JSON.stringify(boardState));
  const logs = [...state.combat_log];
  if (state.phase === "finished") return { state: boardState, success: false, message: "Scenario ended.", nextColor: null };

  const merc = state.mercenaries[color];
  if (!merc || merc.exhausted) return { state: boardState, success: false, message: "Unavailable.", nextColor: null };

  if (actionType === "short_rest") {
    if (state.phase !== "select_cards" || merc.discard.length < 2) {
      return { state: boardState, success: false, message: "Need 2+ cards in Discard to Short Rest.", nextColor: null };
    }
    const idx = Math.floor(Math.random() * merc.discard.length);
    const [lost] = merc.discard.splice(idx, 1);
    merc.lost.push(lost);
    merc.hand.push(...merc.discard);
    merc.discard = [];
    const msg = `${color} takes a Short Rest and recovers hand.`;
    state.combat_log = [...logs, msg].slice(-25);
    return { state, success: true, message: msg, nextColor: color };
  }

  if (actionType === "select_cards" || actionType === "long_rest") {
    if (state.phase !== "select_cards") return { state: boardState, success: false, message: "Already in turn resolution.", nextColor: null };
    let msg = "";
    if (actionType === "long_rest") {
      if (merc.discard.length < 2) return { state: boardState, success: false, message: "Need 2+ discard cards.", nextColor: null };
      merc.long_resting = true;
      merc.selected_cards = [];
      msg = `${color} declares Long Rest (Init 99).`;
    } else {
      const c1 = String(payload.card1_id ?? "");
      const c2 = String(payload.card2_id ?? "");
      const initC = String(payload.initiative_card_id ?? c1);
      if (!c1 || !c2 || c1 === c2 || !merc.hand.includes(c1) || !merc.hand.includes(c2)) {
        return { state: boardState, success: false, message: "Pick 2 cards from Hand.", nextColor: null };
      }
      merc.selected_cards = [c1, c2];
      merc.init_card_id = [c1, c2].includes(initC) ? initC : c1;
      merc.long_resting = false;
      msg = `${color} locked 2 ability cards.`;
    }
    logs.push(msg);

    const alive = aliveMercs(state);
    const pending = alive.filter((c) => !state.mercenaries[c].long_resting && state.mercenaries[c].selected_cards.length < 2);
    if (pending.length > 0) {
      state.combat_log = logs.slice(-25);
      return { state, success: true, message: msg, nextColor: pending[0] };
    }

    const initList: InitiativeActor[] = [];
    alive.forEach((c) => {
      const m = state.mercenaries[c];
      const cdef = MERCENARY_CLASSES[c].cards.find((x) => x.id === (m.init_card_id ?? m.selected_cards[0]));
      initList.push({ type: "MERC", id: c, init: m.long_resting ? 99 : cdef?.init ?? 50 });
    });
    const kinds = Array.from(new Set(aliveMonsters(state).map((m) => m.kind))).sort();
    kinds.forEach((k) => {
      const acts = MONSTER_TEMPLATES[k].actions;
      const act = { ...acts[Math.floor(Math.random() * acts.length)] };
      state.monster_actions[k] = act;
      initList.push({ type: "MONSTER", id: k, init: act.init });
    });
    initList.sort((a, b) => (a.init !== b.init ? a.init - b.init : a.type === "MERC" ? -1 : 1));
    state.initiative_order = initList;
    state.initiative_idx = 0;
    state.phase = "play_turn";
    const nxt = advanceInitiative(state, logs);
    state.combat_log = logs.slice(-25);
    return { state, success: true, message: logs[logs.length - 1], nextColor: nxt };
  }

  if (actionType === "play_half") {
    if (state.phase !== "play_turn") return { state: boardState, success: false, message: "Not in turn phase.", nextColor: null };
    const cardId = String(payload.card_id ?? "");
    const half = String(payload.half ?? "") as "top" | "bottom";
    const mode = String(payload.mode ?? "card");
    if ((half !== "top" && half !== "bottom") || (half === "top" && merc.top_used) || (half === "bottom" && merc.bottom_used)) {
      return { state: boardState, success: false, message: "Action half unavailable.", nextColor: null };
    }
    const cardDef = MERCENARY_CLASSES[color].cards.find((x) => x.id === cardId);
    if (!cardDef || !merc.selected_cards.includes(cardId) || merc.used_card_ids.includes(cardId)) {
      return { state: boardState, success: false, message: "Card unavailable.", nextColor: null };
    }
    const actSpec: HalfActionSpec =
      mode === "basic"
        ? half === "top"
          ? { kind: "attack", value: 2, range: 1, desc: "Basic Attack 2" }
          : { kind: "move", value: 2, desc: "Basic Move 2" }
        : cardDef[half];
    const isLoss = mode === "card" && Boolean(actSpec.loss);

    let bonus = 0;
    if (actSpec.consume && state.elements[actSpec.consume] > 0 && payload.consume_element !== false) {
      state.elements[actSpec.consume] = 0;
      bonus = actSpec.bonus ?? 0;
    }

    let msg = `${color} played ${cardDef.name} (${half})`;
    if (actSpec.kind === "move") {
      if (payload.target_q !== undefined && payload.target_r !== undefined) {
        const tq = Number(payload.target_q);
        const tr = Number(payload.target_r);
        const legal = reachableHexes(state, merc.q, merc.r, actSpec.value, Boolean(actSpec.jump), false);
        if (!legal.has(coordKey(tq, tr))) {
          return { state: boardState, success: false, message: "Out of movement range.", nextColor: null };
        }
        merc.q = tq;
        merc.r = tr;
        const tile = state.tiles[coordKey(tq, tr)];
        if (tile.terrain === "DOOR" && !tile.open && tile.door_id) {
          tile.open = true;
          const rid = tile.door_id;
          Object.values(state.tiles).forEach((t) => { if (t.room === rid) t.open = true; });
          if (!state.revealed_rooms.includes(rid)) {
            state.revealed_rooms.push(rid);
            const kinds = spawnRoomMonsters(state, rid);
            kinds.forEach((k) => {
              if (!state.monster_actions[k]) {
                const acts = MONSTER_TEMPLATES[k].actions;
                const ma = { ...acts[Math.floor(Math.random() * acts.length)] };
                state.monster_actions[k] = ma;
                state.initiative_order.push({ type: "MONSTER", id: k, init: ma.init });
              }
            });
            logs.push(`Door opened! Room ${rid} revealed!`);
          }
        }
        if (tile.terrain === "TRAP" && !actSpec.jump) {
          merc.hp = Math.max(0, merc.hp - 3);
          tile.terrain = "FLOOR";
          if (merc.hp === 0) merc.exhausted = true;
        }
        if (tile.coin) { tile.coin = false; merc.gold += 3; }
        if (tile.treasure) { tile.treasure = false; merc.gold += 15; merc.xp += 10; }
        msg = `${color} moved to (${tq},${tr}).`;
      }
      if (actSpec.shield) merc.shield += actSpec.shield;
    } else if (actSpec.kind === "attack") {
      const rng = actSpec.range ?? 1;
      const inRange = aliveMonsters(state).filter((m) => hexDist(merc.q, merc.r, m.q, m.r) <= rng);
      const tq = payload.target_q !== undefined ? Number(payload.target_q) : null;
      const tr = payload.target_r !== undefined ? Number(payload.target_r) : null;
      const primary = tq !== null && tr !== null ? inRange.find((m) => m.q === tq && m.r === tr) : inRange[0];
      if (!primary) return { state: boardState, success: false, message: "No enemy target in range.", nextColor: null };
      const targets = [primary, ...inRange.filter((m) => m.id !== primary.id)].slice(0, actSpec.targets ?? 1);
      targets.forEach((tm) => {
        const mod = drawMod(merc);
        const base = actSpec.value + bonus;
        const raw = mod.mult === 0 ? 0 : mod.delta !== 0 ? Math.max(0, base + mod.delta) : base * mod.mult;
        const shield = Math.max(0, tm.shield + tm.round_shield - (actSpec.pierce ?? 0));
        const dmg = Math.max(0, raw - shield);
        tm.hp = Math.max(0, tm.hp - dmg);
        if (actSpec.stun && tm.hp > 0) tm.stunned = true;
        if (actSpec.disarm && tm.hp > 0) tm.disarmed = true;
        if (tm.hp === 0) {
          merc.xp += 2;
          state.tiles[coordKey(tm.q, tm.r)].coin = true;
        }
      });
      msg = `${color} attacked ${targets.map((t) => t.name).join(", ")}.`;
    } else if (actSpec.kind === "heal") {
      merc.hp = Math.min(merc.max_hp, merc.hp + actSpec.value);
      if (actSpec.shield) merc.shield += actSpec.shield;
      msg = `${color} healed ${actSpec.value} HP.`;
    } else if (actSpec.kind === "shield") {
      merc.shield += actSpec.value;
      if (actSpec.heal) merc.hp = Math.min(merc.max_hp, merc.hp + actSpec.heal);
      msg = `${color} gained Shield ${actSpec.value}.`;
    } else if (actSpec.kind === "loot") {
      Object.entries(state.tiles).forEach(([k, t]) => {
        const [kq, kr] = parseCoord(k);
        if (hexDist(merc.q, merc.r, kq, kr) <= actSpec.value) {
          if (t.coin) { t.coin = false; merc.gold += 3; }
          if (t.treasure) { t.treasure = false; merc.gold += 15; }
        }
      });
      msg = `${color} Looted nearby hexes.`;
    } else if (actSpec.kind === "recover_lost") {
      merc.hand.push(...merc.lost, ...merc.discard);
      merc.lost = [];
      merc.discard = [];
      msg = `${color} recovered all Lost cards!`;
    }

    if (mode === "card" && actSpec.infuse) state.elements[actSpec.infuse] = 2;
    if (half === "top") merc.top_used = true;
    else merc.bottom_used = true;
    merc.used_card_ids.push(cardId);
    merc.hand = merc.hand.filter((id) => id !== cardId);
    if (isLoss) merc.lost.push(cardId);
    else merc.discard.push(cardId);

    logs.push(msg);
    if (checkScenarioEnd(state, logs)) {
      state.combat_log = logs.slice(-25);
      return { state, success: true, message: logs[logs.length - 1], nextColor: null };
    }
    if (merc.exhausted || (merc.top_used && merc.bottom_used)) {
      const nxt = advanceInitiative(state, logs);
      state.combat_log = logs.slice(-25);
      return { state, success: true, message: logs[logs.length - 1], nextColor: nxt };
    }
    state.combat_log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: color };
  }

  if (actionType === "end_turn") {
    merc.selected_cards.forEach((cid) => {
      if (!merc.used_card_ids.includes(cid)) {
        merc.hand = merc.hand.filter((id) => id !== cid);
        merc.discard.push(cid);
      }
    });
    logs.push(`${color} ended turn.`);
    const nxt = advanceInitiative(state, logs);
    state.combat_log = logs.slice(-25);
    return { state, success: true, message: logs[logs.length - 1], nextColor: nxt };
  }

  return { state: boardState, success: false, message: "Unknown action.", nextColor: null };
}
