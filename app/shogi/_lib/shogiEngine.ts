export type ShogiColor = "SENTE" | "GOTE";

export type HandBasePiece = "R" | "B" | "G" | "S" | "N" | "L" | "P";

export interface ShogiMove {
  from_pos: number | null;
  to_pos: number;
  promote: boolean;
  drop_piece: string | null;
}

export interface ShogiHands {
  SENTE: Record<string, number>;
  GOTE: Record<string, number>;
}

export interface ShogiLastMove {
  from: number | null;
  to: number;
  drop_piece: string | null;
  promote: boolean;
}

export interface ShogiBoardState {
  board: (string | null)[];
  hands: ShogiHands;
  difficulty?: string;
  move_count?: number;
  last_move?: ShogiLastMove | null;
  in_check?: ShogiColor | null;
  legal_moves?: ShogiMove[];
}

export const HAND_ORDER: HandBasePiece[] = ["R", "B", "G", "S", "N", "L", "P"];
const PROMOTABLE = new Set(["R", "B", "S", "N", "L", "P"]);

export interface PieceDisplayMeta {
  kanji: string;
  abbr: string;
  name: string;
  shortName: string;
  promoted: boolean;
}

export const PIECE_META: Record<string, PieceDisplayMeta> = {
  K: { kanji: "玉", abbr: "K", name: "King", shortName: "King", promoted: false },
  k: { kanji: "王", abbr: "K", name: "King", shortName: "King", promoted: false },
  R: { kanji: "飛", abbr: "R", name: "Rook", shortName: "Rook", promoted: false },
  "+R": { kanji: "龍", abbr: "+R", name: "Dragon King", shortName: "Dragon", promoted: true },
  B: { kanji: "角", abbr: "B", name: "Bishop", shortName: "Bishop", promoted: false },
  "+B": { kanji: "馬", abbr: "+B", name: "Dragon Horse", shortName: "Horse", promoted: true },
  G: { kanji: "金", abbr: "G", name: "Gold General", shortName: "Gold", promoted: false },
  S: { kanji: "銀", abbr: "S", name: "Silver General", shortName: "Silver", promoted: false },
  "+S": { kanji: "全", abbr: "+S", name: "Promoted Silver", shortName: "+Silver", promoted: true },
  N: { kanji: "桂", abbr: "N", name: "Knight", shortName: "Knight", promoted: false },
  "+N": { kanji: "圭", abbr: "+N", name: "Promoted Knight", shortName: "+Knight", promoted: true },
  L: { kanji: "香", abbr: "L", name: "Lance", shortName: "Lance", promoted: false },
  "+L": { kanji: "杏", abbr: "+L", name: "Promoted Lance", shortName: "+Lance", promoted: true },
  P: { kanji: "歩", abbr: "P", name: "Pawn", shortName: "Pawn", promoted: false },
  "+P": { kanji: "と", abbr: "+P", name: "Promoted Pawn", shortName: "+Pawn", promoted: true },
};

export function getSideLabel(color: ShogiColor): string {
  return color === "SENTE" ? "Black (First)" : "White (Second)";
}

export function getPieceMeta(code: string): PieceDisplayMeta {
  if (code === "k") return PIECE_META.k;
  const normalized = (code.startsWith("+") ? "+" : "") + code.replace("+", "").toUpperCase();
  return PIECE_META[normalized] ?? {
    kanji: code,
    abbr: code,
    name: code,
    shortName: code,
    promoted: code.startsWith("+"),
  };
}

export function getPieceOwner(piece: string | null): ShogiColor | null {
  if (!piece) return null;
  const ch = piece.replace("+", "");
  return ch === ch.toUpperCase() ? "SENTE" : "GOTE";
}

export function getBaseType(piece: string): string {
  return piece.replace("+", "").toUpperCase();
}

export function isPromotedPiece(piece: string): boolean {
  return piece.startsWith("+");
}

export function getNextTurn(color: ShogiColor): ShogiColor {
  return color === "SENTE" ? "GOTE" : "SENTE";
}

export function squareName(idx: number): string {
  const row = Math.floor(idx / 9);
  const col = idx % 9;
  const fileNum = 9 - col;
  const rankChar = String.fromCharCode(97 + row);
  return `${fileNum}${rankChar}`;
}

function makePieceCode(base: string, color: ShogiColor, promoted = false): string {
  const ch = color === "SENTE" ? base.toUpperCase() : base.toLowerCase();
  return promoted ? `+${ch}` : ch;
}

function promotePieceCode(piece: string): string {
  if (piece.startsWith("+")) return piece;
  const base = getBaseType(piece);
  if (base === "K" || base === "G") return piece;
  return `+${piece}`;
}

function inPromotionZone(row: number, color: ShogiColor): boolean {
  return color === "SENTE" ? row <= 2 : row >= 6;
}

function isDeadEndRank(base: string, row: number, color: ShogiColor): boolean {
  if (base === "P" || base === "L") {
    return row === (color === "SENTE" ? 0 : 8);
  }
  if (base === "N") {
    return color === "SENTE" ? row <= 1 : row >= 7;
  }
  return false;
}

function getDeltas(piece: string, owner: ShogiColor): { steps: [number, number][]; slides: [number, number][] } {
  const fwd = owner === "SENTE" ? -1 : 1;
  const base = getBaseType(piece);
  const prom = isPromotedPiece(piece);

  const goldSteps: [number, number][] = [
    [fwd, -1], [fwd, 0], [fwd, 1],
    [0, -1], [0, 1],
    [-fwd, 0],
  ];
  const kingSteps: [number, number][] = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
  ];
  const orthoDirs: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const diagDirs: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  if (prom) {
    if (base === "P" || base === "L" || base === "N" || base === "S") return { steps: goldSteps, slides: [] };
    if (base === "R") return { steps: diagDirs, slides: orthoDirs };
    if (base === "B") return { steps: orthoDirs, slides: diagDirs };
  }

  switch (base) {
    case "P":
      return { steps: [[fwd, 0]], slides: [] };
    case "L":
      return { steps: [], slides: [[fwd, 0]] };
    case "N":
      return { steps: [[2 * fwd, -1], [2 * fwd, 1]], slides: [] };
    case "S":
      return { steps: [[fwd, -1], [fwd, 0], [fwd, 1], [-fwd, -1], [-fwd, 1]], slides: [] };
    case "G":
      return { steps: goldSteps, slides: [] };
    case "K":
      return { steps: kingSteps, slides: [] };
    case "R":
      return { steps: [], slides: orthoDirs };
    case "B":
      return { steps: [], slides: diagDirs };
    default:
      return { steps: [], slides: [] };
  }
}

export function findKing(board: (string | null)[], color: ShogiColor): number | null {
  const target = color === "SENTE" ? "K" : "k";
  const idx = board.indexOf(target);
  return idx >= 0 ? idx : null;
}

export function isSquareAttacked(board: (string | null)[], targetIdx: number, attacker: ShogiColor): boolean {
  const tr = Math.floor(targetIdx / 9);
  const tc = targetIdx % 9;
  for (let idx = 0; idx < 81; idx++) {
    const piece = board[idx];
    if (!piece || getPieceOwner(piece) !== attacker) continue;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const { steps, slides } = getDeltas(piece, attacker);
    for (const [dr, dc] of steps) {
      if (r + dr === tr && c + dc === tc) return true;
    }
    for (const [dr, dc] of slides) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) {
        const nIdx = nr * 9 + nc;
        if (nIdx === targetIdx) return true;
        if (board[nIdx] !== null) break;
        nr += dr;
        nc += dc;
      }
    }
  }
  return false;
}

export function isInCheck(board: (string | null)[], color: ShogiColor): boolean {
  const kingIdx = findKing(board, color);
  if (kingIdx === null) return true;
  return isSquareAttacked(board, kingIdx, getNextTurn(color));
}

function cloneHands(hands: ShogiHands): ShogiHands {
  const cloneSide = (side: Record<string, number>) => {
    const out: Record<string, number> = {};
    for (const k of HAND_ORDER) out[k] = side?.[k] ?? 0;
    return out;
  };
  return { SENTE: cloneSide(hands.SENTE), GOTE: cloneSide(hands.GOTE) };
}

function applyRaw(board: (string | null)[], hands: ShogiHands, color: ShogiColor, move: ShogiMove) {
  const nextBoard = [...board];
  const nextHands = cloneHands(hands);

  if (move.drop_piece) {
    const base = move.drop_piece.toUpperCase();
    nextHands[color][base] = Math.max(0, (nextHands[color][base] ?? 0) - 1);
    nextBoard[move.to_pos] = makePieceCode(base, color, false);
    return { board: nextBoard, hands: nextHands };
  }

  if (move.from_pos === null) return { board: nextBoard, hands: nextHands };
  let movingPiece = nextBoard[move.from_pos];
  const captured = nextBoard[move.to_pos];
  if (captured) {
    const capBase = getBaseType(captured);
    if (capBase !== "K") {
      nextHands[color][capBase] = (nextHands[color][capBase] ?? 0) + 1;
    }
  }
  if (move.promote && movingPiece) {
    movingPiece = promotePieceCode(movingPiece);
  }
  nextBoard[move.from_pos] = null;
  nextBoard[move.to_pos] = movingPiece;
  return { board: nextBoard, hands: nextHands };
}

export function getLegalMoves(
  board: (string | null)[],
  hands: ShogiHands,
  color: ShogiColor,
  checkUchifuzume = true
): ShogiMove[] {
  const legal: ShogiMove[] = [];

  // Board moves
  for (let idx = 0; idx < 81; idx++) {
    const piece = board[idx];
    if (!piece || getPieceOwner(piece) !== color) continue;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const base = getBaseType(piece);
    const alreadyProm = isPromotedPiece(piece);
    const { steps, slides } = getDeltas(piece, color);

    const targets: number[] = [];
    for (const [dr, dc] of steps) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) {
        const nIdx = nr * 9 + nc;
        if (getPieceOwner(board[nIdx]) !== color) targets.push(nIdx);
      }
    }
    for (const [dr, dc] of slides) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) {
        const nIdx = nr * 9 + nc;
        const occupant = board[nIdx];
        if (!occupant) {
          targets.push(nIdx);
        } else {
          if (getPieceOwner(occupant) !== color) targets.push(nIdx);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    for (const toIdx of targets) {
      const tr = Math.floor(toIdx / 9);
      const canProm = !alreadyProm && PROMOTABLE.has(base) && (inPromotionZone(r, color) || inPromotionZone(tr, color));
      const mustProm = canProm && isDeadEndRank(base, tr, color);

      if (!mustProm) {
        const mv: ShogiMove = { from_pos: idx, to_pos: toIdx, promote: false, drop_piece: null };
        const next = applyRaw(board, hands, color, mv);
        if (!isInCheck(next.board, color)) legal.push(mv);
      }
      if (canProm) {
        const mv: ShogiMove = { from_pos: idx, to_pos: toIdx, promote: true, drop_piece: null };
        const next = applyRaw(board, hands, color, mv);
        if (!isInCheck(next.board, color)) legal.push(mv);
      }
    }
  }

  // Drops
  const colorHand = hands[color] ?? {};
  const pawnCode = color === "SENTE" ? "P" : "p";
  const opponent = getNextTurn(color);

  for (const base of HAND_ORDER) {
    if ((colorHand[base] ?? 0) <= 0) continue;
    for (let col = 0; col < 9; col++) {
      if (base === "P") {
        let hasPawnOnCol = false;
        for (let row = 0; row < 9; row++) {
          if (board[row * 9 + col] === pawnCode) {
            hasPawnOnCol = true;
            break;
          }
        }
        if (hasPawnOnCol) continue;
      }

      for (let row = 0; row < 9; row++) {
        const idx = row * 9 + col;
        if (board[idx] !== null) continue;
        if (isDeadEndRank(base, row, color)) continue;

        const mv: ShogiMove = { from_pos: null, to_pos: idx, promote: false, drop_piece: base };
        const next = applyRaw(board, hands, color, mv);
        if (isInCheck(next.board, color)) continue;

        if (checkUchifuzume && base === "P" && isInCheck(next.board, opponent)) {
          const oppMoves = getLegalMoves(next.board, next.hands, opponent, false);
          if (oppMoves.length === 0) continue;
        }
        legal.push(mv);
      }
    }
  }

  return legal;
}

export function createInitialBoardState(): ShogiBoardState {
  const board: (string | null)[] = Array(81).fill(null);
  const goteBack = ["l", "n", "s", "g", "k", "g", "s", "n", "l"];
  goteBack.forEach((p, c) => {
    board[c] = p;
  });
  board[1 * 9 + 1] = "r";
  board[1 * 9 + 7] = "b";
  for (let c = 0; c < 9; c++) board[2 * 9 + c] = "p";

  for (let c = 0; c < 9; c++) board[6 * 9 + c] = "P";
  board[7 * 9 + 1] = "B";
  board[7 * 9 + 7] = "R";
  const senteBack = ["L", "N", "S", "G", "K", "G", "S", "N", "L"];
  senteBack.forEach((p, c) => {
    board[8 * 9 + c] = p;
  });

  const hands: ShogiHands = {
    SENTE: { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 },
    GOTE: { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 },
  };

  return {
    board,
    hands,
    move_count: 0,
    last_move: null,
    in_check: null,
    legal_moves: getLegalMoves(board, hands, "SENTE"),
  };
}

export function executeLocalMove(
  state: ShogiBoardState,
  color: ShogiColor,
  move: ShogiMove
): { state: ShogiBoardState; winner: ShogiColor | null; description: string } | null {
  const legal = state.legal_moves ?? getLegalMoves(state.board, state.hands, color);
  const match = legal.find(
    (m) =>
      m.from_pos === move.from_pos &&
      m.to_pos === move.to_pos &&
      Boolean(m.promote) === Boolean(move.promote) &&
      (m.drop_piece ?? null) === (move.drop_piece ? move.drop_piece.toUpperCase() : null)
  );
  if (!match) return null;

  const captured = state.board[match.to_pos];
  const movingPiece = match.from_pos !== null ? state.board[match.from_pos] : null;
  const next = applyRaw(state.board, state.hands, color, match);
  const nextColor = getNextTurn(color);
  const nextInCheck = isInCheck(next.board, nextColor) ? nextColor : null;
  const nextLegal = getLegalMoves(next.board, next.hands, nextColor);
  const winner: ShogiColor | null = nextLegal.length === 0 ? color : null;

  let description: string;
  const sideText = getSideLabel(color);
  if (match.drop_piece) {
    const pieceName = getPieceMeta(match.drop_piece).shortName;
    description = `${sideText} dropped ${pieceName} (${match.drop_piece}*${squareName(match.to_pos)})`;
  } else {
    const pieceName = movingPiece ? getPieceMeta(movingPiece).shortName : "";
    const sep = captured ? "x" : "-";
    const promSuffix = match.promote ? "+" : "";
    description = `${sideText} moved ${pieceName} ${squareName(match.from_pos!)}${sep}${squareName(match.to_pos)}${promSuffix}`;
  }
  if (winner) {
    description += ` (Checkmate! ${sideText} wins)`;
  } else if (nextInCheck) {
    description += " (Check!)";
  }

  return {
    state: {
      board: next.board,
      hands: next.hands,
      move_count: (state.move_count ?? 0) + 1,
      last_move: {
        from: match.from_pos,
        to: match.to_pos,
        drop_piece: match.drop_piece,
        promote: match.promote,
      },
      in_check: nextInCheck,
      legal_moves: nextLegal,
    },
    winner,
    description,
  };
}
