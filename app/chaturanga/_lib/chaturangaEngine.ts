export type ChaturangaColor = "WHITE" | "BLACK";

export interface ChaturangaMove {
  from_pos: number;
  to_pos: number;
}

export interface ChaturangaBoardState {
  board: (string | null)[];
  difficulty?: string;
  move_count?: number;
  halfmove_clock?: number;
  last_move?: { from: number; to: number } | null;
  in_check?: ChaturangaColor | null;
  legal_moves?: ChaturangaMove[];
}

export interface ChaturangaPieceMeta {
  code: string;
  english: string;
  sanskrit: string;
  symbol: string;
  moveHint: string;
}

export const CHATURANGA_PIECES: Record<string, ChaturangaPieceMeta> = {
  K: {
    code: "K",
    english: "King",
    sanskrit: "Raja",
    symbol: "♔",
    moveHint: "1 square in any direction (no castling)",
  },
  M: {
    code: "M",
    english: "Advisor",
    sanskrit: "Mantri",
    symbol: "♕",
    moveHint: "1 square diagonally",
  },
  E: {
    code: "E",
    english: "Elephant",
    sanskrit: "Gaja",
    symbol: "♗",
    moveHint: "Jumps exactly 2 squares diagonally (leaps pieces)",
  },
  N: {
    code: "N",
    english: "Horse",
    sanskrit: "Ashva",
    symbol: "♘",
    moveHint: "L-shape jump (2×1)",
  },
  R: {
    code: "R",
    english: "Chariot",
    sanskrit: "Ratha",
    symbol: "♖",
    moveHint: "Slides any distance horizontally or vertically",
  },
  P: {
    code: "P",
    english: "Pawn",
    sanskrit: "Padāti",
    symbol: "♙",
    moveHint: "1 step forward (no double-step); promotes only to Advisor",
  },
};

export function getPieceMeta(code: string): ChaturangaPieceMeta {
  return (
    CHATURANGA_PIECES[code.toUpperCase()] ?? {
      code: code.toUpperCase(),
      english: code,
      sanskrit: code,
      symbol: code,
      moveHint: "",
    }
  );
}

export function getPieceOwner(piece: string | null): ChaturangaColor | null {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? "WHITE" : "BLACK";
}

export function getNextTurn(color: ChaturangaColor): ChaturangaColor {
  return color === "WHITE" ? "BLACK" : "WHITE";
}

export function squareName(idx: number): string {
  const row = Math.floor(idx / 8);
  const col = idx % 8;
  return `${String.fromCharCode(97 + col)}${8 - row}`;
}

function getDeltas(piece: string): { steps: [number, number][]; slides: [number, number][] } {
  switch (piece.toUpperCase()) {
    case "K":
      return {
        steps: [
          [-1, -1], [-1, 0], [-1, 1],
          [0, -1], [0, 1],
          [1, -1], [1, 0], [1, 1],
        ],
        slides: [],
      };
    case "M":
      return { steps: [[-1, -1], [-1, 1], [1, -1], [1, 1]], slides: [] };
    case "E":
      return { steps: [[-2, -2], [-2, 2], [2, -2], [2, 2]], slides: [] };
    case "N":
      return {
        steps: [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ],
        slides: [],
      };
    case "R":
      return { steps: [], slides: [[-1, 0], [1, 0], [0, -1], [0, 1]] };
    default:
      return { steps: [], slides: [] };
  }
}

export function findKing(board: (string | null)[], color: ChaturangaColor): number | null {
  const target = color === "WHITE" ? "K" : "k";
  const idx = board.indexOf(target);
  return idx >= 0 ? idx : null;
}

export function isSquareAttacked(board: (string | null)[], targetIdx: number, attacker: ChaturangaColor): boolean {
  const tr = Math.floor(targetIdx / 8);
  const tc = targetIdx % 8;
  const fwd = attacker === "WHITE" ? -1 : 1;

  for (let idx = 0; idx < 64; idx++) {
    const piece = board[idx];
    if (!piece || getPieceOwner(piece) !== attacker) continue;
    const r = Math.floor(idx / 8);
    const c = idx % 8;

    if (piece.toUpperCase() === "P") {
      if (r + fwd === tr && (c - 1 === tc || c + 1 === tc)) return true;
      continue;
    }

    const { steps, slides } = getDeltas(piece);
    for (const [dr, dc] of steps) {
      if (r + dr === tr && c + dc === tc) return true;
    }
    for (const [dr, dc] of slides) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const nIdx = nr * 8 + nc;
        if (nIdx === targetIdx) return true;
        if (board[nIdx] !== null) break;
        nr += dr;
        nc += dc;
      }
    }
  }
  return false;
}

export function isInCheck(board: (string | null)[], color: ChaturangaColor): boolean {
  const kingIdx = findKing(board, color);
  if (kingIdx === null) return true;
  return isSquareAttacked(board, kingIdx, getNextTurn(color));
}

function applyRaw(board: (string | null)[], fromPos: number, toPos: number): (string | null)[] {
  const next = [...board];
  let piece = next[fromPos];
  if (!piece) return next;
  const tr = Math.floor(toPos / 8);
  if (piece === "P" && tr === 0) piece = "M";
  else if (piece === "p" && tr === 7) piece = "m";
  next[fromPos] = null;
  next[toPos] = piece;
  return next;
}

export function getLegalMoves(board: (string | null)[], color: ChaturangaColor): ChaturangaMove[] {
  const legal: ChaturangaMove[] = [];
  const fwd = color === "WHITE" ? -1 : 1;

  for (let idx = 0; idx < 64; idx++) {
    const piece = board[idx];
    if (!piece || getPieceOwner(piece) !== color) continue;
    const r = Math.floor(idx / 8);
    const c = idx % 8;
    const targets: number[] = [];

    if (piece.toUpperCase() === "P") {
      const nr = r + fwd;
      if (nr >= 0 && nr < 8) {
        const fwdIdx = nr * 8 + c;
        if (board[fwdIdx] === null) targets.push(fwdIdx);
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc >= 0 && nc < 8) {
            const capIdx = nr * 8 + nc;
            if (board[capIdx] !== null && getPieceOwner(board[capIdx]) !== color) targets.push(capIdx);
          }
        }
      }
    } else {
      const { steps, slides } = getDeltas(piece);
      for (const [dr, dc] of steps) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const nIdx = nr * 8 + nc;
          if (getPieceOwner(board[nIdx]) !== color) targets.push(nIdx);
        }
      }
      for (const [dr, dc] of slides) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const nIdx = nr * 8 + nc;
          const occ = board[nIdx];
          if (occ === null) {
            targets.push(nIdx);
          } else {
            if (getPieceOwner(occ) !== color) targets.push(nIdx);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    }

    for (const toIdx of targets) {
      const nb = applyRaw(board, idx, toIdx);
      if (!isInCheck(nb, color)) {
        legal.push({ from_pos: idx, to_pos: toIdx });
      }
    }
  }
  return legal;
}

function countNonKingPieces(board: (string | null)[], color: ChaturangaColor): number {
  return board.filter((p) => p !== null && getPieceOwner(p) === color && p.toUpperCase() !== "K").length;
}

export function createInitialBoardState(): ChaturangaBoardState {
  const board: (string | null)[] = Array(64).fill(null);
  const blackBack = ["r", "n", "e", "k", "m", "e", "n", "r"];
  blackBack.forEach((p, c) => {
    board[c] = p;
  });
  for (let c = 0; c < 8; c++) board[8 + c] = "p";
  for (let c = 0; c < 8; c++) board[6 * 8 + c] = "P";
  const whiteBack = ["R", "N", "E", "M", "K", "E", "N", "R"];
  whiteBack.forEach((p, c) => {
    board[7 * 8 + c] = p;
  });

  return {
    board,
    move_count: 0,
    halfmove_clock: 0,
    last_move: null,
    in_check: null,
    legal_moves: getLegalMoves(board, "WHITE"),
  };
}

export function executeLocalMove(
  state: ChaturangaBoardState,
  color: ChaturangaColor,
  move: ChaturangaMove
): { state: ChaturangaBoardState; winner: ChaturangaColor | "DRAW" | null; description: string } | null {
  const legal = state.legal_moves ?? getLegalMoves(state.board, color);
  if (!legal.some((m) => m.from_pos === move.from_pos && m.to_pos === move.to_pos)) {
    return null;
  }

  const movingPiece = state.board[move.from_pos];
  const captured = state.board[move.to_pos];
  const nextBoard = applyRaw(state.board, move.from_pos, move.to_pos);
  const nextColor = getNextTurn(color);
  const nextInCheck = isInCheck(nextBoard, nextColor) ? nextColor : null;
  const nextLegal = getLegalMoves(nextBoard, nextColor);
  const isPawnOrCap = Boolean(captured) || (movingPiece !== null && movingPiece.toUpperCase() === "P");
  const nextHalfmove = isPawnOrCap ? 0 : (state.halfmove_clock ?? 0) + 1;

  const promoted =
    movingPiece !== null &&
    movingPiece.toUpperCase() === "P" &&
    nextBoard[move.to_pos] !== null &&
    nextBoard[move.to_pos]!.toUpperCase() === "M";

  const meta = getPieceMeta(movingPiece ?? "");
  let description = `${color === "WHITE" ? "White" : "Black"} moved ${meta.english} ${squareName(move.from_pos)}${captured ? "x" : "-"}${squareName(move.to_pos)}`;
  if (promoted) description += " (Promoted to Advisor!)";

  let winner: ChaturangaColor | "DRAW" | null = null;
  const nextNonK = countNonKingPieces(nextBoard, nextColor);
  const myNonK = countNonKingPieces(nextBoard, color);

  if (nextNonK === 0 && myNonK === 0) {
    winner = "DRAW";
    description += " (King vs. King Draw!)";
  } else if (nextLegal.length === 0) {
    winner = color;
    description += nextInCheck ? ` (Checkmate! ${color} wins!)` : ` (Stalemate! Old rules: ${color} wins!)`;
  } else if (nextNonK === 0 && myNonK > 0) {
    const canBareBack = nextLegal.some((mv) => countNonKingPieces(applyRaw(nextBoard, mv.from_pos, mv.to_pos), color) === 0);
    if (!canBareBack) {
      winner = color;
      description += ` (Bare King! ${color} wins!)`;
    }
  } else if (nextHalfmove >= 100) {
    winner = "DRAW";
    description += " (Draw by 50-move rule!)";
  } else if (nextInCheck) {
    description += " (Check!)";
  }

  return {
    state: {
      board: nextBoard,
      move_count: (state.move_count ?? 0) + 1,
      halfmove_clock: nextHalfmove,
      last_move: { from: move.from_pos, to: move.to_pos },
      in_check: nextInCheck,
      legal_moves: nextLegal,
    },
    winner,
    description,
  };
}
