export type TeenPattiSeat =
  | "PLAYER_1"
  | "PLAYER_2"
  | "PLAYER_3"
  | "PLAYER_4"
  | "PLAYER_5"
  | "PLAYER_6";

export const TEEN_PATTI_SEATS: TeenPattiSeat[] = [
  "PLAYER_1",
  "PLAYER_2",
  "PLAYER_3",
  "PLAYER_4",
  "PLAYER_5",
  "PLAYER_6",
];

export const STARTING_CHIPS = 1000;
export const BOOT_AMOUNT = 10;
export const MAX_CHAAL_LIMIT = 320;

const SUITS = ["S", "H", "C", "D"] as const;
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;

export const TP_SEAT_META: Record<
  TeenPattiSeat,
  { label: string; dotClass: string; badgeClass: string }
> = {
  PLAYER_1: {
    label: "Seat 1",
    dotClass: "bg-purple-500",
    badgeClass: "border-purple-500/40 bg-purple-500/12 text-purple-300",
  },
  PLAYER_2: {
    label: "Seat 2",
    dotClass: "bg-rose-500",
    badgeClass: "border-rose-500/40 bg-rose-500/12 text-rose-300",
  },
  PLAYER_3: {
    label: "Seat 3",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-500/40 bg-amber-500/12 text-amber-300",
  },
  PLAYER_4: {
    label: "Seat 4",
    dotClass: "bg-cyan-500",
    badgeClass: "border-cyan-500/40 bg-cyan-500/12 text-cyan-300",
  },
  PLAYER_5: {
    label: "Seat 5",
    dotClass: "bg-emerald-500",
    badgeClass: "border-emerald-500/40 bg-emerald-500/12 text-emerald-300",
  },
  PLAYER_6: {
    label: "Seat 6",
    dotClass: "bg-indigo-500",
    badgeClass: "border-indigo-500/40 bg-indigo-500/12 text-indigo-300",
  },
};

export interface TeenPattiBoardState {
  phase: "playing" | "finished";
  difficulty: string;
  seats: TeenPattiSeat[];
  hands: Record<string, string[]>;
  seen: Record<string, boolean>;
  packed: TeenPattiSeat[];
  chips: Record<string, number>;
  contributions: Record<string, number>;
  pot: number;
  current_stake: number;
  hand_number: number;
  dealer_idx: number;
  turn_seat: TeenPattiSeat | null;
  winner: string | null;
  winning_hand_name: string | null;
  revealed_seats: TeenPattiSeat[];
  logs: string[];
}

function cardValue(card: string): number {
  const r = card.slice(0, -1);
  const idx = RANKS.indexOf(r as (typeof RANKS)[number]);
  return idx >= 0 ? idx + 2 : 0;
}

function cardSuit(card: string): string {
  return card.slice(-1);
}

export function evaluateTeenPattiHand(cards: string[]): {
  category: number;
  tieBreakers: number[];
  name: string;
} {
  if (cards.length < 3) return { category: 0, tieBreakers: [0], name: "Incomplete" };
  const vals = cards.map(cardValue).sort((a, b) => b - a);
  const suits = cards.map(cardSuit);
  const isFlush = new Set(suits).size === 1;

  let isSeq = false;
  let seqKey = vals;
  if (vals[0] === 14 && vals[1] === 3 && vals[2] === 2) {
    isSeq = true;
    seqKey = [13, 14, 2];
  } else if (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) {
    isSeq = true;
    seqKey = vals;
  }

  if (new Set(vals).size === 1) {
    return { category: 6, tieBreakers: [vals[0]], name: `Trail (${cards[0].slice(0, -1)}s)` };
  }
  if (isFlush && isSeq) return { category: 5, tieBreakers: seqKey, name: "Pure Sequence" };
  if (isSeq) return { category: 4, tieBreakers: seqKey, name: "Sequence" };
  if (isFlush) return { category: 3, tieBreakers: vals, name: "Color" };
  if (new Set(vals).size === 2) {
    if (vals[0] === vals[1]) return { category: 2, tieBreakers: [vals[0], vals[2]], name: "Pair" };
    return { category: 2, tieBreakers: [vals[1], vals[0]], name: "Pair" };
  }
  return { category: 1, tieBreakers: vals, name: "High Card" };
}

function compareHands(aCards: string[], bCards: string[]): number {
  const a = evaluateTeenPattiHand(aCards);
  const b = evaluateTeenPattiHand(bCards);
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tieBreakers.length, b.tieBreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tieBreakers[i] ?? 0) - (b.tieBreakers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function getBetCost(
  state: TeenPattiBoardState,
  seat: TeenPattiSeat,
  isRaise = false
): number {
  const stake = state.current_stake ?? BOOT_AMOUNT;
  const isSeen = Boolean(state.seen?.[seat]);
  const base = isSeen ? stake * 2 : stake;
  const raw = isRaise ? base * 2 : base;
  const cap = MAX_CHAAL_LIMIT * (isSeen ? 2 : 1);
  const capped = Math.min(raw, cap);
  const chips = state.chips?.[seat] ?? 0;
  return chips > 0 ? Math.min(capped, chips) : 0;
}

export function getActiveSeats(state: TeenPattiBoardState): TeenPattiSeat[] {
  const packed = new Set(state.packed || []);
  return (state.seats || []).filter((s) => !packed.has(s));
}

export function getPrevActiveSeat(
  state: TeenPattiBoardState,
  fromSeat: TeenPattiSeat
): TeenPattiSeat | null {
  const seats = state.seats || [];
  const packed = new Set(state.packed || []);
  const idx = seats.indexOf(fromSeat);
  if (idx === -1) return null;
  for (let off = 1; off <= seats.length; off++) {
    const cand = seats[(idx - off + seats.length) % seats.length];
    if (!packed.has(cand) && cand !== fromSeat) return cand;
  }
  return null;
}

function getNextActiveSeat(
  seats: TeenPattiSeat[],
  packed: TeenPattiSeat[],
  fromSeat: TeenPattiSeat
): TeenPattiSeat | null {
  const packedSet = new Set(packed);
  const idx = seats.indexOf(fromSeat);
  if (idx === -1) return null;
  for (let off = 1; off <= seats.length; off++) {
    const cand = seats[(idx + off) % seats.length];
    if (!packedSet.has(cand)) return cand;
  }
  return null;
}

export function initializeTeenPattiState(
  seats: TeenPattiSeat[],
  difficulty = "local",
  existingChips?: Record<string, number>,
  dealerIdx = 0,
  handNumber = 1
): TeenPattiBoardState {
  const deck: string[] = [];
  for (const s of SUITS) {
    for (const r of RANKS) deck.push(`${r}${s}`);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const chips: Record<string, number> = {};
  const hands: Record<string, string[]> = {};
  const seen: Record<string, boolean> = {};
  const contributions: Record<string, number> = {};
  let pot = 0;

  seats.forEach((s, idx) => {
    const prev = existingChips?.[s] ?? STARTING_CHIPS;
    const stack = prev >= BOOT_AMOUNT ? prev : STARTING_CHIPS;
    const ante = Math.min(BOOT_AMOUNT, stack);
    chips[s] = stack - ante;
    contributions[s] = ante;
    pot += ante;
    hands[s] = deck.slice(idx * 3, (idx + 1) * 3).sort((a, b) => cardValue(b) - cardValue(a));
    seen[s] = false;
  });

  const firstSeat = seats[dealerIdx % seats.length];

  return {
    phase: "playing",
    difficulty,
    seats: [...seats],
    hands,
    seen,
    packed: [],
    chips,
    contributions,
    pot,
    current_stake: BOOT_AMOUNT,
    hand_number: handNumber,
    dealer_idx: dealerIdx % seats.length,
    turn_seat: firstSeat,
    winner: null,
    winning_hand_name: null,
    revealed_seats: [],
    logs: [
      `Hand #${handNumber} dealt (${seats.length} players). Boot ₹${BOOT_AMOUNT} each — Pot: ₹${pot}. ${TP_SEAT_META[firstSeat].label} to act.`,
    ],
  };
}

export function performTeenPattiLocalAction(
  state: TeenPattiBoardState,
  seat: TeenPattiSeat,
  action: "see_cards" | "bet" | "raise" | "pack" | "sideshow" | "show" | "new_hand"
): { nextState: TeenPattiBoardState; error?: string } {
  if (action === "new_hand") {
    const nextDealer = (state.dealer_idx + 1) % state.seats.length;
    return {
      nextState: initializeTeenPattiState(
        state.seats,
        state.difficulty,
        state.chips,
        nextDealer,
        state.hand_number + 1
      ),
    };
  }

  if (state.phase === "finished") {
    return { nextState: state, error: "Hand already finished." };
  }

  if (action === "see_cards") {
    if (state.seen[seat]) return { nextState: state };
    return {
      nextState: {
        ...state,
        seen: { ...state.seen, [seat]: true },
        logs: [...state.logs, `${TP_SEAT_META[seat].label} peeked at cards (Seen).`].slice(-24),
      },
    };
  }

  if (state.turn_seat !== seat) {
    return { nextState: state, error: "Not your turn." };
  }

  const active = getActiveSeats(state);

  if (action === "pack") {
    const nextPacked = [...state.packed, seat];
    const remaining = state.seats.filter((s) => !nextPacked.includes(s));
    if (remaining.length === 1) {
      const w = remaining[0];
      const nextChips = { ...state.chips, [w]: (state.chips[w] ?? 0) + state.pot };
      return {
        nextState: {
          ...state,
          packed: nextPacked,
          chips: nextChips,
          phase: "finished",
          winner: w,
          winning_hand_name: "Opponents Packed",
          revealed_seats: [w],
          turn_seat: null,
          logs: [
            ...state.logs,
            `${TP_SEAT_META[seat].label} packed. ${TP_SEAT_META[w].label} wins ₹${state.pot}!`,
          ].slice(-24),
        },
      };
    }

    return {
      nextState: {
        ...state,
        packed: nextPacked,
        turn_seat: getNextActiveSeat(state.seats, nextPacked, seat),
        logs: [...state.logs, `${TP_SEAT_META[seat].label} packed.`].slice(-24),
      },
    };
  }

  if (action === "bet" || action === "raise") {
    const isRaise = action === "raise";
    if (isRaise && state.current_stake * 2 > MAX_CHAAL_LIMIT) {
      return { nextState: state, error: `Max stake ₹${MAX_CHAAL_LIMIT} reached.` };
    }
    const cost = getBetCost(state, seat, isRaise);
    const isSeen = Boolean(state.seen[seat]);
    const nextPot = state.pot + cost;
    const nextStake = isRaise ? Math.min(MAX_CHAAL_LIMIT, state.current_stake * 2) : state.current_stake;
    const label = isSeen ? "Chaal" : "Blind";
    return {
      nextState: {
        ...state,
        chips: { ...state.chips, [seat]: Math.max(0, (state.chips[seat] ?? 0) - cost) },
        contributions: {
          ...state.contributions,
          [seat]: (state.contributions[seat] ?? 0) + cost,
        },
        pot: nextPot,
        current_stake: nextStake,
        turn_seat: getNextActiveSeat(state.seats, state.packed, seat),
        logs: [
          ...state.logs,
          `${TP_SEAT_META[seat].label} played ${isRaise ? `raised ${label}` : label} (₹${cost}). Pot: ₹${nextPot}`,
        ].slice(-24),
      },
    };
  }

  if (action === "sideshow") {
    if (active.length < 3 || !state.seen[seat]) {
      return { nextState: state, error: "Side Show unavailable." };
    }
    const prev = getPrevActiveSeat(state, seat);
    if (!prev || !state.seen[prev]) {
      return { nextState: state, error: "Previous active player must be Seen." };
    }
    const cost = getBetCost(state, seat, false);
    const nextPot = state.pot + cost;
    const cmp = compareHands(state.hands[seat], state.hands[prev]);
    const loser = cmp > 0 ? prev : seat;
    const winner = cmp > 0 ? seat : prev;
    const winHand = evaluateTeenPattiHand(state.hands[winner]).name;
    const nextPacked = [...state.packed, loser];

    return {
      nextState: {
        ...state,
        chips: { ...state.chips, [seat]: Math.max(0, (state.chips[seat] ?? 0) - cost) },
        contributions: {
          ...state.contributions,
          [seat]: (state.contributions[seat] ?? 0) + cost,
        },
        pot: nextPot,
        packed: nextPacked,
        turn_seat: getNextActiveSeat(state.seats, nextPacked, seat),
        logs: [
          ...state.logs,
          `Side Show: ${TP_SEAT_META[winner].label} beat ${TP_SEAT_META[loser].label} (${winHand}); ${TP_SEAT_META[loser].label} packed!`,
        ].slice(-24),
      },
    };
  }

  if (action === "show") {
    if (active.length !== 2) {
      return { nextState: state, error: "Show requires exactly 2 active players." };
    }
    const cost = getBetCost(state, seat, false);
    const nextPot = state.pot + cost;
    const cmp = compareHands(state.hands[active[0]], state.hands[active[1]]);
    const nextChips = {
      ...state.chips,
      [seat]: Math.max(0, (state.chips[seat] ?? 0) - cost),
    };

    let winners: TeenPattiSeat[];
    if (cmp > 0) winners = [active[0]];
    else if (cmp < 0) winners = [active[1]];
    else winners = [active[0], active[1]];

    const share = Math.floor(nextPot / winners.length);
    const rem = nextPot % winners.length;
    winners.forEach((w, idx) => {
      nextChips[w] = (nextChips[w] ?? 0) + share + (idx < rem ? 1 : 0);
    });

    const winName = evaluateTeenPattiHand(state.hands[winners[0]]).name;
    const winnerStr = winners.join(", ");

    return {
      nextState: {
        ...state,
        chips: nextChips,
        contributions: {
          ...state.contributions,
          [seat]: (state.contributions[seat] ?? 0) + cost,
        },
        pot: nextPot,
        phase: "finished",
        winner: winnerStr,
        winning_hand_name: winName,
        revealed_seats: [...active],
        turn_seat: null,
        logs: [
          ...state.logs,
          `Showdown (₹${cost}): ${winnerStr} won ₹${nextPot} with ${winName}!`,
        ].slice(-24),
      },
    };
  }

  return { nextState: state };
}
