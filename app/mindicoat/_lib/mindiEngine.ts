export type MindiSeat = "SOUTH" | "WEST" | "NORTH" | "EAST";
export type MindiTeam = "TEAM_A" | "TEAM_B";
export type MindiSuit = "S" | "H" | "C" | "D";

export const MINDI_SEATS: MindiSeat[] = ["SOUTH", "WEST", "NORTH", "EAST"];
export const SUITS: MindiSuit[] = ["S", "H", "C", "D"];
export const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;

export const MINDI_SEAT_META: Record<
  MindiSeat,
  { label: string; team: MindiTeam; teamName: string; badgeClass: string; dotClass: string }
> = {
  SOUTH: {
    label: "South",
    team: "TEAM_A",
    teamName: "Team Royal",
    badgeClass: "border-cyan-500/40 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300",
    dotClass: "bg-cyan-500",
  },
  NORTH: {
    label: "North",
    team: "TEAM_A",
    teamName: "Team Royal",
    badgeClass: "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
    dotClass: "bg-sky-500",
  },
  WEST: {
    label: "West",
    team: "TEAM_B",
    teamName: "Team Crimson",
    badgeClass: "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300",
    dotClass: "bg-rose-500",
  },
  EAST: {
    label: "East",
    team: "TEAM_B",
    teamName: "Team Crimson",
    badgeClass: "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300",
    dotClass: "bg-amber-500",
  },
};

export const TEAM_BY_SEAT: Record<MindiSeat, MindiTeam> = {
  SOUTH: "TEAM_A",
  NORTH: "TEAM_A",
  WEST: "TEAM_B",
  EAST: "TEAM_B",
};

export const SUIT_META: Record<MindiSuit, { symbol: string; name: string; isRed: boolean }> = {
  S: { symbol: "♠", name: "Spades", isRed: false },
  H: { symbol: "♥", name: "Hearts", isRed: true },
  C: { symbol: "♣", name: "Clubs", isRed: false },
  D: { symbol: "♦", name: "Diamonds", isRed: true },
};

export interface TrickEntry {
  seat: MindiSeat;
  card: string;
}

export interface LastTrickInfo {
  trick_number: number;
  cards: TrickEntry[];
  winner: MindiSeat;
  team: MindiTeam;
  mindis: string[];
}

export interface MindiBoardState {
  phase: "playing" | "finished";
  difficulty: string;
  seats: MindiSeat[];
  hands: Record<MindiSeat, string[]>;
  current_trick: TrickEntry[];
  lead_suit: MindiSuit | null;
  trump_suit: MindiSuit | null;
  trump_declared_by: MindiSeat | null;
  trick_number: number;
  tricks_won: Record<MindiTeam, number>;
  mindis: Record<MindiTeam, string[]>;
  last_trick: LastTrickInfo | null;
  logs: string[];
  winner: MindiTeam | null;
  kot: boolean;
  turn_seat: MindiSeat | null;
}

export function cardSuit(card: string): MindiSuit {
  return card.slice(-1) as MindiSuit;
}

export function cardRank(card: string): string {
  return card.slice(0, -1);
}

export function cardValue(card: string): number {
  const idx = RANKS.indexOf(cardRank(card) as (typeof RANKS)[number]);
  return idx >= 0 ? idx + 2 : 0;
}

export function formatCardLabel(card: string): string {
  const suit = cardSuit(card);
  return `${cardRank(card)}${SUIT_META[suit]?.symbol ?? suit}`;
}

export function sortHand(hand: string[]): string[] {
  const order: Record<MindiSuit, number> = { S: 0, H: 1, C: 2, D: 3 };
  return [...hand].sort((a, b) => {
    const suitDiff = (order[cardSuit(a)] ?? 9) - (order[cardSuit(b)] ?? 9);
    if (suitDiff !== 0) return suitDiff;
    return cardValue(a) - cardValue(b);
  });
}

export function getLegalCards(state: MindiBoardState, seat: MindiSeat): string[] {
  const hand = state.hands?.[seat] || [];
  if (!state.lead_suit) return hand;
  const matching = hand.filter((c) => cardSuit(c) === state.lead_suit);
  return matching.length > 0 ? matching : hand;
}

export function evaluateTrickWinner(
  trick: TrickEntry[],
  leadSuit: MindiSuit | null,
  trumpSuit: MindiSuit | null
): MindiSeat | null {
  if (!trick.length) return null;
  let best = trick[0];

  for (let i = 1; i < trick.length; i++) {
    const cand = trick[i];
    const cs = cardSuit(cand.card);
    const bs = cardSuit(best.card);

    if (trumpSuit) {
      if (cs === trumpSuit && bs !== trumpSuit) {
        best = cand;
        continue;
      }
      if (cs !== trumpSuit && bs === trumpSuit) continue;
      if (cs === trumpSuit && bs === trumpSuit) {
        if (cardValue(cand.card) > cardValue(best.card)) best = cand;
        continue;
      }
    }

    if (leadSuit) {
      if (cs === leadSuit && bs !== leadSuit) best = cand;
      else if (cs === leadSuit && bs === leadSuit && cardValue(cand.card) > cardValue(best.card)) {
        best = cand;
      }
    }
  }
  return best.seat;
}

export function initializeMindiState(
  difficulty = "local",
  leadSeat: MindiSeat = "SOUTH"
): MindiBoardState {
  const deck: string[] = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push(`${r}${s}`);
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return {
    phase: "playing",
    difficulty,
    seats: [...MINDI_SEATS],
    hands: {
      SOUTH: sortHand(deck.slice(0, 13)),
      WEST: sortHand(deck.slice(13, 26)),
      NORTH: sortHand(deck.slice(26, 39)),
      EAST: sortHand(deck.slice(39, 52)),
    },
    current_trick: [],
    lead_suit: null,
    trump_suit: null,
    trump_declared_by: null,
    trick_number: 1,
    tricks_won: { TEAM_A: 0, TEAM_B: 0 },
    mindis: { TEAM_A: [], TEAM_B: [] },
    last_trick: null,
    logs: [`New MindiCoat hand dealt! ${leadSeat} leads Trick 1 (Cut-Hukum).`],
    winner: null,
    kot: false,
    turn_seat: leadSeat,
  };
}

export function playCardLocal(
  state: MindiBoardState,
  seat: MindiSeat,
  card: string
): { nextState: MindiBoardState; error?: string; trickCompleted: boolean } {
  if (state.phase === "finished") {
    return { nextState: state, error: "Hand is already finished.", trickCompleted: false };
  }
  if (state.turn_seat !== seat) {
    return { nextState: state, error: `It is ${state.turn_seat}'s turn.`, trickCompleted: false };
  }

  const legal = getLegalCards(state, seat);
  if (!legal.includes(card)) {
    return {
      nextState: state,
      error: `Must follow suit (${SUIT_META[state.lead_suit!]?.symbol ?? ""}).`,
      trickCompleted: false,
    };
  }

  const nextHands: Record<MindiSeat, string[]> = {
    SOUTH: [...state.hands.SOUTH],
    WEST: [...state.hands.WEST],
    NORTH: [...state.hands.NORTH],
    EAST: [...state.hands.EAST],
  };
  nextHands[seat] = nextHands[seat].filter((c) => c !== card);

  const playedSuit = cardSuit(card);
  let nextLead = state.lead_suit;
  let nextTrump = state.trump_suit;
  let nextDeclaredBy = state.trump_declared_by;
  let cutNote = "";

  if (state.current_trick.length === 0) {
    nextLead = playedSuit;
  } else if (!nextTrump && nextLead && playedSuit !== nextLead) {
    nextTrump = playedSuit;
    nextDeclaredBy = seat;
    cutNote = ` — HUKUM declared (${SUIT_META[playedSuit].symbol})!`;
  }

  const updatedTrick = [...state.current_trick, { seat, card }];
  const moveMsg = `${seat} played ${formatCardLabel(card)}${cutNote}`;

  if (updatedTrick.length < 4) {
    const nxt = MINDI_SEATS[(MINDI_SEATS.indexOf(seat) + 1) % 4];
    return {
      trickCompleted: false,
      nextState: {
        ...state,
        hands: nextHands,
        current_trick: updatedTrick,
        lead_suit: nextLead,
        trump_suit: nextTrump,
        trump_declared_by: nextDeclaredBy,
        turn_seat: nxt,
        logs: [...state.logs, moveMsg].slice(-24),
      },
    };
  }

  const trickWinner = evaluateTrickWinner(updatedTrick, nextLead, nextTrump) ?? seat;
  const winTeam = TEAM_BY_SEAT[trickWinner];
  const nextTricksWon = {
    ...state.tricks_won,
    [winTeam]: state.tricks_won[winTeam] + 1,
  };
  const tensInTrick = updatedTrick
    .map((e) => e.card)
    .filter((c) => cardRank(c) === "10");
  const nextMindis: Record<MindiTeam, string[]> = {
    TEAM_A: [...state.mindis.TEAM_A],
    TEAM_B: [...state.mindis.TEAM_B],
  };
  if (tensInTrick.length) {
    nextMindis[winTeam].push(...tensInTrick);
  }

  const lastTrick: LastTrickInfo = {
    trick_number: state.trick_number,
    cards: updatedTrick,
    winner: trickWinner,
    team: winTeam,
    mindis: tensInTrick.map(formatCardLabel),
  };

  const tenNote = tensInTrick.length
    ? ` & captured ${tensInTrick.map(formatCardLabel).join(", ")}!`
    : ".";
  const trickMsg = `${moveMsg} | ${trickWinner} won Trick ${state.trick_number}${tenNote}`;
  const totalTricks = nextTricksWon.TEAM_A + nextTricksWon.TEAM_B;

  if (totalTricks >= 13) {
    const mA = nextMindis.TEAM_A.length;
    const mB = nextMindis.TEAM_B.length;
    let winner: MindiTeam;
    let kot = false;
    if (mA > mB) {
      winner = "TEAM_A";
      kot = mA === 4;
    } else if (mB > mA) {
      winner = "TEAM_B";
      kot = mB === 4;
    } else {
      winner = nextTricksWon.TEAM_A > nextTricksWon.TEAM_B ? "TEAM_A" : "TEAM_B";
    }
    const label = winner === "TEAM_A" ? "Team Royal" : "Team Crimson";
    const kotSuffix = kot ? " — MINDIKOT (ALL 4 TENS)!" : "";
    const finalMsg = `${trickMsg} ${label} wins (${mA}-${mB} Mindis, ${nextTricksWon.TEAM_A}-${nextTricksWon.TEAM_B} Tricks)${kotSuffix}`;

    return {
      trickCompleted: true,
      nextState: {
        ...state,
        phase: "finished",
        hands: nextHands,
        current_trick: [],
        lead_suit: null,
        trump_suit: nextTrump,
        trump_declared_by: nextDeclaredBy,
        tricks_won: nextTricksWon,
        mindis: nextMindis,
        last_trick: lastTrick,
        winner,
        kot,
        turn_seat: null,
        logs: [...state.logs, finalMsg].slice(-24),
      },
    };
  }

  return {
    trickCompleted: true,
    nextState: {
      ...state,
      hands: nextHands,
      current_trick: [],
      lead_suit: null,
      trump_suit: nextTrump,
      trump_declared_by: nextDeclaredBy,
      trick_number: totalTricks + 1,
      tricks_won: nextTricksWon,
      mindis: nextMindis,
      last_trick: lastTrick,
      turn_seat: trickWinner,
      logs: [...state.logs, trickMsg].slice(-24),
    },
  };
}
