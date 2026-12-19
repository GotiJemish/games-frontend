"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Dice } from "@/app/_components/dice";
import { 
  Users, ArrowLeft, Monitor, LogOut, Check, Sparkles, Play, Star
} from "lucide-react";
import PlayerToken from "@/app/_components/PlayerToken";

const DynamicLudoBoard = dynamic(
  () => import("../_components/DynamicLudoBoard").then((mod) => mod.DynamicLudoBoard),
  { ssr: false }
);

// Track coordinate points around the Ludo board (0-51)
const TRACK_COORDINATES: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0]
];

const YARD_SEAT_OFFSETS = [0, 1, 2, 3];

const HOME_COLUMN_COORDINATES: Record<string, [number, number][]> = {
  RED: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  GREEN: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  YELLOW: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  BLUE: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
};

const STARTING_TRACK_INDICES: Record<string, number> = {
  RED: 0,
  GREEN: 13,
  YELLOW: 26,
  BLUE: 39
};

const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const MAX_PASS_PLAY_PLAYERS = 7;

const PLAYER_COLOR_PALETTE = [
  "RED",
  "GREEN",
  "YELLOW",
  "BLUE",
  "PURPLE",
  "ORANGE",
  "CYAN",
];

const COLOR_THEMES: Record<string, { bg: string; text: string; border: string; token: string; hover: string; tint: string; ring: string }> = {
  RED: { 
    bg: "bg-red-600", 
    text: "text-red-600 dark:text-red-400", 
    border: "border-red-500",
    token: "bg-red-500 shadow-red-500/50 hover:shadow-red-500/80", 
    hover: "hover:bg-red-600",
    tint: "bg-red-500/12",
    ring: "ring-red-500/50"
  },
  GREEN: { 
    bg: "bg-emerald-600", 
    text: "text-emerald-600 dark:text-emerald-400", 
    border: "border-emerald-500",
    token: "bg-emerald-500 shadow-emerald-500/50 hover:shadow-emerald-500/80", 
    hover: "hover:bg-emerald-600",
    tint: "bg-emerald-500/12",
    ring: "ring-emerald-500/50"
  },
  YELLOW: { 
    bg: "bg-amber-500", 
    text: "text-amber-600 dark:text-amber-400", 
    border: "border-amber-500",
    token: "bg-amber-400 text-zinc-950 shadow-amber-400/50 hover:shadow-amber-400/80", 
    hover: "hover:bg-amber-500",
    tint: "bg-amber-500/12",
    ring: "ring-amber-500/50"
  },
  BLUE: { 
    bg: "bg-blue-600", 
    text: "text-blue-600 dark:text-blue-400", 
    border: "border-blue-500",
    token: "bg-blue-500 shadow-blue-500/50 hover:shadow-blue-500/80", 
    hover: "hover:bg-blue-600",
    tint: "bg-blue-500/12",
    ring: "ring-blue-500/50"
  },
  PURPLE: {
    bg: "bg-purple-600",
    text: "text-purple-600 dark:text-purple-400",
    border: "border-purple-500",
    token: "bg-purple-500 shadow-purple-500/50 hover:shadow-purple-500/80",
    hover: "hover:bg-purple-600",
    tint: "bg-purple-500/12",
    ring: "ring-purple-500/50"
  },
  ORANGE: {
    bg: "bg-orange-600",
    text: "text-orange-600 dark:text-orange-400",
    border: "border-orange-500",
    token: "bg-orange-500 shadow-orange-500/50 hover:shadow-orange-500/80",
    hover: "hover:bg-orange-600",
    tint: "bg-orange-500/12",
    ring: "ring-orange-500/50"
  },
  CYAN: {
    bg: "bg-cyan-600",
    text: "text-cyan-600 dark:text-cyan-400",
    border: "border-cyan-500",
    token: "bg-cyan-500 shadow-cyan-500/50 hover:shadow-cyan-500/80",
    hover: "hover:bg-cyan-600",
    tint: "bg-cyan-500/12",
    ring: "ring-cyan-500/50"
  }
};

interface GamePlayer {
  username: string;
  color: string;
}

interface GameState {
  id: string;
  status: string; // playing, finished
  current_turn: string | null;
  last_roll: number | null;
  has_rolled: boolean;
  winner: string | null;
  board_state: Record<string, number[]>;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "roll" | "move";
  username?: string;
  color?: string;
  message: string;
}

// Local mode utilities supporting both classic 4-arm board and dynamic N-player (up to 7) board
const getTrackGeometry = (activeColors: string[], useDynamicBoard: boolean) => {
  if (!useDynamicBoard) {
    return {
      homeGoal: 56,
      safeIndices: SAFE_TRACK_INDICES,
      getAbsPos: (color: string, stepCount: number): number => {
        if (stepCount < 0 || stepCount > 50) return -1;
        const start = STARTING_TRACK_INDICES[color];
        if (start === undefined) return -1;
        return (start + stepCount) % 52;
      },
    };
  }

  const numPlayers = Math.max(2, activeColors.length);
  const trackSize = numPlayers * 13;
  const homeStretchStart = trackSize - 2;
  const homeGoal = trackSize + 4;
  const safeIndices = new Set<number>();
  for (let i = 0; i < numPlayers; i++) {
    safeIndices.add(i * 13);
    safeIndices.add(i * 13 + 8);
  }

  return {
    homeGoal,
    safeIndices,
    getAbsPos: (color: string, stepCount: number): number => {
      if (stepCount < 0 || stepCount > homeStretchStart) return -1;
      const idx = activeColors.indexOf(color);
      if (idx === -1) return -1;
      return (idx * 13 + stepCount) % trackSize;
    },
  };
};

const getLocalNextTurn = (current: string, activeColors: string[]): string => {
  if (!activeColors.length) return current;
  const idx = activeColors.indexOf(current);
  if (idx === -1) return activeColors[0];
  return activeColors[(idx + 1) % activeColors.length];
};

const executeLocalMove = (
  boardState: Record<string, number[]>,
  color: string,
  tokenIdx: number,
  roll: number,
  activeColors: string[],
  useDynamicBoard: boolean
): { boardState: Record<string, number[]>; captured: boolean; message: string; homeGoal: number } => {
  const { homeGoal, safeIndices, getAbsPos } = getTrackGeometry(activeColors, useDynamicBoard);
  const tokens = [...boardState[color]];
  const currPos = tokens[tokenIdx];
  let newPos = currPos;

  if (currPos === -1) {
    if (roll === 6) newPos = 0;
  } else {
    newPos = currPos + roll;
  }

  tokens[tokenIdx] = newPos;
  
  const nextBoardState = { ...boardState, [color]: tokens };
  let captured = false;
  let captureMsg = "";
  const absPos = getAbsPos(color, newPos);

  if (absPos !== -1 && !safeIndices.has(absPos)) {
    Object.entries(nextBoardState).forEach(([oppColor, oppTokens]) => {
      if (oppColor === color) return;
      const updatedOppTokens = [...oppTokens];
      let oppUpdated = false;
      
      updatedOppTokens.forEach((oppPos, oppIdx) => {
        const oppAbs = getAbsPos(oppColor, oppPos);
        if (oppAbs === absPos) {
          updatedOppTokens[oppIdx] = -1; // Reset to yard
          oppUpdated = true;
          captured = true;
          captureMsg = ` Captured ${oppColor}'s token ${oppIdx + 1}!`;
        }
      });
      
      if (oppUpdated) {
        nextBoardState[oppColor] = updatedOppTokens;
      }
    });
  }

  let message = `${color} token ${tokenIdx + 1} moved to step ${newPos}.`;
  if (newPos === homeGoal) message += " Reached Home!";
  if (captured) message += captureMsg;

  return { boardState: nextBoardState, captured, message, homeGoal };
};

// Helper to convert color tokens into vibrant CSS hexes
const getCSSColor = (c: string) => {
    if (c === "RED") return "#ef4444";
    if (c === "GREEN") return "#10b981";
    if (c === "YELLOW") return "#eab308";
    if (c === "BLUE") return "#3b82f6";
    if (c === "PURPLE") return "#9333ea";
    if (c === "ORANGE") return "#f97316";
    if (c === "CYAN") return "#06b6d4";
    if (c.startsWith("COLOR_")) {
        const num = parseInt(c.replace("COLOR_", ""), 10);
        const hue = (num * 137.5) % 360;
        const l = 50 / 100;
        const a = 70 * Math.min(l, 1 - l) / 100;
        const f = (n: number) => {
          const k = (n + hue / 30) % 12;
          const cl = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
          return Math.round(255 * cl).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    }
    return c;
};

export default function LudoLocalPage() {
  const [isStarted, setIsStarted] = useState(false);

  // Setup state (supports 2 to 7 players in Pass & Play)
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [localPlayerCount, setLocalPlayerCount] = useState<number>(2);
  const [customPlayerCount, setCustomPlayerCount] = useState<number>(5);
  const [customPawnCount, setCustomPawnCount] = useState<number>(4);
  const [localPlayerNames, setLocalPlayerNames] = useState<Record<string, string>>({
    RED: "Player 1",
    GREEN: "Player 2",
    YELLOW: "Player 3",
    BLUE: "Player 4",
    PURPLE: "Player 5",
    ORANGE: "Player 6",
    CYAN: "Player 7"
  });
  
  const pawnTheme = "CuteBoyCookie";

  // Active player colors (up to 7 players)
  const allActiveColors = useMemo(() => {
    const count = Math.min(MAX_PASS_PLAY_PLAYERS, Math.max(2, isCustomMode ? customPlayerCount : localPlayerCount));
    if (!isCustomMode) {
      if (count === 2) return ["RED", "YELLOW"];
      if (count === 3) return ["RED", "GREEN", "YELLOW"];
      if (count === 4) return ["RED", "GREEN", "YELLOW", "BLUE"];
    }
    return PLAYER_COLOR_PALETTE.slice(0, count);
  }, [isCustomMode, localPlayerCount, customPlayerCount]);

  // Game state
  const [localGame, setLocalGame] = useState<GameState | null>(null);
  const [localLogs, setLocalLogs] = useState<ChatMessage[]>([]);
  const [isRolling, setIsRolling] = useState(false);

  const activeMatchColors = useMemo(
    () => (localGame ? localGame.players.map((p) => p.color) : allActiveColors),
    [localGame, allActiveColors]
  );
  const useDynamicBoard = isCustomMode || activeMatchColors.length > 4;
  const activeHomeGoal = useMemo(
    () => getTrackGeometry(activeMatchColors, useDynamicBoard).homeGoal,
    [activeMatchColors, useDynamicBoard]
  );

  const logContainerRef = useRef<HTMLDivElement | null>(null);

  // Autoscroll logs inside container without scrolling window
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [localLogs]);

  const handleStartLocalGame = (e: React.FormEvent) => {
    e.preventDefault();
    
    const colors = allActiveColors;
    const numPawns = isCustomMode ? customPawnCount : 4;

    const board: Record<string, number[]> = {};
    colors.forEach(col => {
      board[col] = Array(numPawns).fill(-1);
    });

    const players: GamePlayer[] = colors.map((col, idx) => ({
      color: col,
      username: localPlayerNames[col] || `Player ${idx + 1}`
    }));

    setLocalGame({
      id: "local_game",
      status: "playing",
      current_turn: "RED",
      last_roll: null,
      has_rolled: false,
      winner: null,
      board_state: board,
      players
    });
    setLocalLogs([{ type: "system", message: "Game started." }]);
    setIsStarted(true);
  };

  const handleRollDice = () => {
    if (!localGame || localGame.status !== "playing") return;
    setIsRolling(true);
    
    setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      const turnColor = localGame.current_turn!;
      const tokens = localGame.board_state[turnColor];
      const activePlayer = localGame.players.find(p => p.color === turnColor)!;

      const updatedGame: GameState = { ...localGame, last_roll: roll, has_rolled: true };
      let logMsg = `${activePlayer.username} (${turnColor}) rolled a ${roll}.`;

      // Check valid moves locally
      const canMove = getEligibleMoves(turnColor, tokens, roll, activeHomeGoal).length > 0;
      
      if (!canMove) {
        const activeColors = localGame.players.map(p => p.color);
        const nextColor = getLocalNextTurn(turnColor, activeColors);
        updatedGame.current_turn = nextColor;
        updatedGame.has_rolled = false;
        updatedGame.last_roll = null;
        logMsg += ` No moves available. Turn passes to ${nextColor}.`;
        
        setLocalLogs(prev => [...prev, {
          type: "roll",
          username: activePlayer.username,
          color: turnColor,
          message: logMsg
        }]);
      } else {
        setLocalLogs(prev => [...prev, {
          type: "roll",
          username: activePlayer.username,
          color: turnColor,
          message: logMsg
        }]);
      }

      setLocalGame(updatedGame);
      setIsRolling(false);
    }, 800);
  };

  const handleMoveToken = (tokenIdx: number) => {
    if (!localGame || !localGame.has_rolled || localGame.last_roll === null) return;

    const turnColor = localGame.current_turn!;
    const roll = localGame.last_roll;
    const activePlayer = localGame.players.find(p => p.color === turnColor)!;

    const boardStateCopy: Record<string, number[]> = {};
    Object.entries(localGame.board_state).forEach(([k, v]) => {
      if (Array.isArray(v)) {
        boardStateCopy[k] = [...v];
      }
    });

    const activeColors = localGame.players.map(p => p.color);
    const dynamicMode = isCustomMode || activeColors.length > 4;
    const { boardState: nextBoardState, captured, message, homeGoal } = executeLocalMove(
      boardStateCopy, turnColor, tokenIdx, roll, activeColors, dynamicMode
    );

    const updatedGame: GameState = { ...localGame, board_state: nextBoardState };
    let logMsg = message;

    const hasWon = nextBoardState[turnColor].every(pos => pos === homeGoal);
    if (hasWon) {
      updatedGame.status = "finished";
      updatedGame.winner = turnColor;
      updatedGame.current_turn = null;
      logMsg += ` ${activePlayer.username} (${turnColor}) HAS WON THE GAME!`;
    } else {
      if (roll === 6 || captured) {
        logMsg += ` ${turnColor} gets another roll!`;
      } else {
        const activeColors = localGame.players.map(p => p.color);
        const nextColor = getLocalNextTurn(turnColor, activeColors);
        updatedGame.current_turn = nextColor;
      }
    }

    updatedGame.has_rolled = false;
    updatedGame.last_roll = null;

    setLocalGame(updatedGame);
    setLocalLogs(prev => [...prev, {
      type: "move",
      username: activePlayer.username,
      color: turnColor,
      message: logMsg
    }]);
  };

  const handleLeaveGame = () => {
    setIsStarted(false);
    setLocalGame(null);
    setLocalLogs([]);
  };

  const game = localGame;
  const myColor = game?.current_turn; 
  const isMyTurn = game?.status === "playing";

  const getEligibleMoves = (col: string, tokens: number[], roll: number | null, homeGoal = activeHomeGoal): number[] => {
    if (roll === null || !Array.isArray(tokens)) return [];
    const eligible: number[] = [];
    tokens.forEach((pos, idx) => {
      if (pos === homeGoal) return;
      if (pos === -1) {
        if (roll === 6) eligible.push(idx);
      } else if (pos + roll <= homeGoal) {
        eligible.push(idx);
      }
    });
    return eligible;
  };

  const eligibleMoves = useMemo(() => {
    if (!game || !myColor || !isMyTurn || !game.has_rolled || game.last_roll === null) return [];
    const tokens = game.board_state[myColor];
    if (!Array.isArray(tokens)) return [];
    const roll = game.last_roll;
    const eligible: number[] = [];
    tokens.forEach((pos, idx) => {
      if (pos === activeHomeGoal) return;
      if (pos === -1) {
        if (roll === 6) eligible.push(idx);
      } else if (pos + roll <= activeHomeGoal) {
        eligible.push(idx);
      }
    });
    return eligible;
  }, [game, myColor, isMyTurn, activeHomeGoal]);

  const tokensByCell = useMemo(() => {
    const cells: Record<string, { color: string; tokenIdx: number; stepCount: number }[]> = {};
    if (!game || game.status === "waiting" || useDynamicBoard) return cells;

    Object.entries(game.board_state).forEach(([color, tokens]) => {
      if (!Array.isArray(tokens)) return;
      tokens.forEach((stepCount, tokenIdx) => {
        if (stepCount === -1 || stepCount === 56) return;

        let r = -1;
        let c = -1;

        if (stepCount >= 51 && stepCount <= 55) {
          const coord = HOME_COLUMN_COORDINATES[color]?.[stepCount - 51];
          if (coord) {
            r = coord[0];
            c = coord[1];
          }
        } else if (stepCount >= 0 && stepCount <= 50) {
          const startIdx = STARTING_TRACK_INDICES[color];
          if (startIdx !== undefined) {
            const absIdx = (startIdx + stepCount) % 52;
            const coord = TRACK_COORDINATES[absIdx];
            r = coord[0];
            c = coord[1];
          }
        }

        if (r !== -1 && c !== -1) {
          const key = `${r}_${c}`;
          if (!cells[key]) cells[key] = [];
          cells[key].push({ color, tokenIdx, stepCount });
        }
      });
    });

    return cells;
  }, [game, useDynamicBoard]);

  const tokensAtHome = useMemo(() => {
    const home: Record<string, { tokenIdx: number }[]> = { RED: [], GREEN: [], YELLOW: [], BLUE: [] };
    if (!game || game.status === "waiting") return home;

    Object.entries(game.board_state).forEach(([color, tokens]) => {
      if (!Array.isArray(tokens) || !home[color]) return;
      tokens.forEach((stepCount, tokenIdx) => {
        if (stepCount === 56) {
          home[color].push({ tokenIdx });
        }
      });
    });
    return home;
  }, [game]);

  const Token = ({ 
    color: tokenColor, 
    tokenIdx, 
    isInteractive, 
    onClick,
    sizeClass = "w-[84%] h-[84%]",
    wrapperClass = ""
  }: { 
    color: string; 
    tokenIdx: number; 
    isInteractive: boolean; 
    onClick?: () => void;
    sizeClass?: string;
    wrapperClass?: string;
  }) => {
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (isInteractive && onClick) onClick();
        }}
        disabled={!isInteractive}
        title={`${tokenColor} Token ${tokenIdx + 1}`}
        className={`relative flex items-center justify-center transition-transform ${sizeClass} ${wrapperClass} ${isInteractive ? "scale-110 cursor-pointer animate-pulse z-10 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" : "cursor-default drop-shadow-md z-0"}`}
      >
        <PlayerToken theme={pawnTheme} color={getCSSColor(tokenColor)} size="100%" />
      </button>
    );
  };

  const renderPathCell = (r: number, c: number) => {
    const key = `${r}_${c}`;
    const cellTokens = tokensByCell[key] || [];

    let cellBg = "bg-card/95 border border-slate-200 dark:border-slate-800 text-muted-foreground";
    let isStar = false;
    let label = "";

    if (SAFE_TRACK_INDICES.has(TRACK_COORDINATES.findIndex(coord => coord[0] === r && coord[1] === c))) {
      isStar = true;
      cellBg = "bg-slate-100 dark:bg-slate-800/90 border border-border text-slate-500 dark:text-cyan-300";
    }

    if (r === 6 && c === 1) {
      cellBg = "bg-red-600 dark:bg-red-500 border border-red-700 dark:border-red-400 text-white font-extrabold";
      label = "➔";
    } else if (r === 7 && c >= 1 && c <= 5) {
      cellBg = "bg-red-500/90 border border-red-300/60 dark:border-red-400/40 text-white";
    }
    else if (r === 1 && c === 8) {
      cellBg = "bg-emerald-600 dark:bg-emerald-500 border border-emerald-700 dark:border-emerald-400 text-white font-extrabold";
      label = "↓";
    } else if (c === 7 && r >= 1 && r <= 5) {
      cellBg = "bg-emerald-500/90 border border-emerald-300/60 dark:border-emerald-400/40 text-white";
    }
    else if (r === 8 && c === 13) {
      cellBg = "bg-amber-500 dark:bg-amber-400 border border-amber-600 dark:border-amber-300 text-slate-950 font-extrabold";
      label = "←";
    } else if (r === 7 && c >= 9 && c <= 13) {
      cellBg = "bg-amber-400/90 border border-amber-300/60 dark:border-amber-300/40 text-slate-950";
    }
    else if (r === 13 && c === 6) {
      cellBg = "bg-blue-600 dark:bg-blue-500 border border-blue-700 dark:border-blue-400 text-white font-extrabold";
      label = "↑";
    } else if (c === 7 && r >= 9 && r <= 13) {
      cellBg = "bg-blue-500/90 border border-blue-300/60 dark:border-blue-400/40 text-white";
    }

    return (
      <div 
        key={key} 
        style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
        className={`w-full aspect-square flex items-center justify-center relative select-none transition-all ${cellBg}`}
      >
        {isStar && !cellTokens.length && <Star className="w-5 h-5 text-muted-foreground dark:text-zinc-650" />}
        {label && !cellTokens.length && <span className="text-sm font-black opacity-90">{label}</span>}
        
        {cellTokens.length > 0 && (
          <div
            className={`w-full h-full grid place-items-center overflow-hidden ${
              cellTokens.length === 1
                ? "grid-cols-1"
                : cellTokens.length <= 4
                ? "grid-cols-2 p-[2px] gap-[1px]"
                : "grid-cols-3 p-[1px] gap-[1px]"
            }`}
          >
            {cellTokens.map((t, idx) => (
              <Token 
                key={`${t.color}_${t.tokenIdx}`} 
                color={t.color} 
                tokenIdx={t.tokenIdx} 
                isInteractive={!!(isMyTurn && game?.has_rolled && eligibleMoves.includes(t.tokenIdx) && myColor === t.color)}
                onClick={() => handleMoveToken(t.tokenIdx)}
                sizeClass={
                  cellTokens.length === 1
                    ? "w-[82%] h-[82%]"
                    : cellTokens.length === 2
                    ? "w-[15px] h-[15px] sm:w-[17px] sm:h-[17px]"
                    : cellTokens.length <= 4
                    ? "w-[13px] h-[13px] sm:w-[15px] sm:h-[15px]"
                    : "w-[10px] h-[10px] sm:w-[12px] sm:h-[12px]"
                }
                wrapperClass={cellTokens.length === 3 && idx === 2 ? "col-span-2" : ""}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderYard = (yardColor: string, colStart: number, rowStart: number) => {
    const themeInfo = COLOR_THEMES[yardColor];
    const isYardOwner = myColor === yardColor;
    const isActiveTurn = game?.status === "playing" && game?.current_turn === yardColor;

    // Check if player exists in local match
    const exists = game?.players.some(p => p.color === yardColor);
    if (!exists) return <div style={{ gridColumn: `${colStart} / span 6`, gridRow: `${rowStart} / span 6` }} className="bg-slate-200/30 dark:bg-[#040914]/40 border border-dashed border-slate-300 dark:border-slate-800 rounded-[5px]" />;

    return (
      <div 
        style={{ gridColumn: `${colStart} / span 6`, gridRow: `${rowStart} / span 6` }}
        className={`bg-slate-100/95 dark:bg-[#071021]/90 border-2 ${themeInfo.border} ${isActiveTurn ? `ring-2 ${themeInfo.ring} shadow-[0_0_20px_-4px_rgba(6,182,212,0.45)]` : ""} rounded-[5px] relative flex items-center justify-center p-2.5 md:p-3 transition-all duration-300`}
      >
        <div className={`absolute top-1.5 left-2.5 font-mono text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${themeInfo.text}`}>
          <span>{yardColor}</span>
          {isYardOwner && <span className="opacity-75">(TURN)</span>}
          {isActiveTurn && <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" />}
        </div>
        
        <div className="w-3/4 h-3/4 rounded-[4px] border border-slate-300 dark:border-slate-700/80 grid grid-cols-2 grid-rows-2 gap-2.5 md:gap-3 p-2.5 md:p-3 bg-card/95 surface-3d-inset">
          {YARD_SEAT_OFFSETS.map((seatIdx) => {
            const hasToken = game?.board_state[yardColor]?.[seatIdx] === -1;
            return (
              <div 
                key={seatIdx} 
                className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-slate-700/80 border-dashed rounded-full flex items-center justify-center aspect-square shadow-inner"
              >
                {hasToken && (
                  <Token 
                    color={yardColor} 
                    tokenIdx={seatIdx} 
                    isInteractive={!!(isMyTurn && game?.has_rolled && eligibleMoves.includes(seatIdx) && myColor === yardColor)}
                    onClick={() => handleMoveToken(seatIdx)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-50" />
      {/* Glow Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] aspect-square rounded-full bg-cyan-500/10 dark:bg-cyan-500/15 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] aspect-square rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-[120px]" />
      </div>

      {!isStarted ? (
        <div className="w-full max-w-md bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-8 surface-3d relative z-10 transition-colors duration-300">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[5px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 shadow-[0_4px_0_#134e4a,0_12px_24px_-4px_rgba(16,185,129,0.4)] mb-4">
              <Users className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-emerald-600 dark:from-emerald-300 via-teal-600 dark:via-cyan-300 to-indigo-600 dark:to-indigo-400 bg-clip-text text-transparent">
              Pass &amp; Play
            </h1>
            <p className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mt-1">Local Offline // Ludo Arena</p>
          </div>

          <form onSubmit={handleStartLocalGame} className="space-y-6">
            
            {/* Mode Selection */}
            <div className="flex bg-slate-200/80 dark:bg-[#040914] p-1 border border-border rounded-[5px] surface-3d-inset">
              <button
                type="button"
                onClick={() => setIsCustomMode(false)}
                className={`flex-1 py-2 font-mono text-xs uppercase tracking-wider font-bold rounded-[4px] transition-all cursor-pointer ${!isCustomMode ? "bg-card surface-3d text-emerald-600 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40" : "text-slate-500 hover:text-slate-700"}`}
              >
                Standard Mode
              </button>
              <button
                type="button"
                onClick={() => setIsCustomMode(true)}
                className={`flex-1 py-2 font-mono text-xs uppercase tracking-wider font-bold rounded-[4px] transition-all cursor-pointer ${isCustomMode ? "bg-card surface-3d text-emerald-600 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40" : "text-slate-500 hover:text-slate-700"}`}
              >
                Custom Mode
              </button>
            </div>

            {!isCustomMode ? (
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Total Players (Max 7)</label>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 3, 4, 5, 6, 7].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setLocalPlayerCount(num)}
                      className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold transition-all cursor-pointer ${localPlayerCount === num 
                          ? "bg-gradient-to-b from-emerald-500 to-teal-700 text-white border-emerald-300/40 btn-3d" 
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-muted-foreground hover:border-cyan-500/50"
                        }`}
                    >
                      {num} Players
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Total Players: {customPlayerCount} (Max 7)</label>
                  <input 
                    type="range" min="2" max={MAX_PASS_PLAY_PLAYERS} 
                    value={customPlayerCount}
                    onChange={(e) => setCustomPlayerCount(Math.min(MAX_PASS_PLAY_PLAYERS, Math.max(2, Number(e.target.value))))}
                    className="w-full h-2 bg-slate-200 rounded-[4px] appearance-none cursor-pointer dark:bg-slate-700 accent-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Total Pawns: {customPawnCount}</label>
                  <input 
                    type="range" min="4" max="10" 
                    value={customPawnCount}
                    onChange={(e) => setCustomPawnCount(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-[4px] appearance-none cursor-pointer dark:bg-slate-700 accent-emerald-500"
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80">Player Names</label>
              
              <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                {allActiveColors.map((col, i) => (
                  <div key={col}>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Player {i+1} ({col})
                    </span>
                    <input
                      type="text"
                      required
                      value={localPlayerNames[col] !== undefined ? localPlayerNames[col] : `Player ${i+1}`}
                      onChange={(e) => setLocalPlayerNames(prev => ({ ...prev, [col]: e.target.value }))}
                      className="w-full bg-slate-100 dark:bg-[#040914] border border-border rounded-[4px] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-cyan-50 surface-3d-inset focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Link href="/ludo" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-border btn-3d"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-b from-emerald-500 to-teal-700 hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-emerald-300/40 btn-3d transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> Start Game
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-5 items-stretch relative z-10">
          {/* Left / Center Stage: HUD Bar + 3D Board */}
          <div className="flex flex-col items-center justify-center gap-2.5">
            <div className="w-full max-w-[min(610px,calc(100vh-152px))] bg-card/95 border border-border rounded-[5px] px-4 py-2.5 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded-[3px] bg-emerald-500/15 border border-emerald-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
                  LUDO // LOCAL
                </span>
                <span className="font-mono text-xs text-muted-foreground hidden sm:inline">
                  {game?.players.length || 0} Players
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                {game?.status === "finished" ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                    <Sparkles className="w-3.5 h-3.5" /> WINNER: {game.winner}
                  </span>
                ) : (
                  <>
                    <span className={`w-2.5 h-2.5 rounded-full ${COLOR_THEMES[game?.current_turn || "RED"]?.bg} animate-pulse`} />
                    <span className="text-muted-foreground uppercase tracking-wider text-[11px]">
                      TURN: <strong className={COLOR_THEMES[game?.current_turn || "RED"]?.text}>{game?.players.find(p => p.color === game.current_turn)?.username || game?.current_turn}</strong>
                    </span>
                  </>
                )}
              </div>
            </div>

            {useDynamicBoard ? (
              <DynamicLudoBoard 
                numPlayers={game?.players.length || activeMatchColors.length}
                numPawns={isCustomMode ? customPawnCount : 4}
                activeColors={game?.players.map(p => p.color) || []}
                boardState={game?.board_state || {}}
                onTokenClick={(color, idx) => {
                  if (color === myColor && eligibleMoves.includes(idx)) {
                    handleMoveToken(idx);
                  }
                }}
                currentTurn={game?.current_turn || null}
                pawnTheme={pawnTheme}
                eligibleTokenIndices={isMyTurn && game?.has_rolled ? eligibleMoves : []}
              />
            ) : (
              <div className="w-full max-w-[min(610px,calc(100vh-152px))] aspect-square bg-card/95 border border-slate-300 dark:border-cyan-500/35 rounded-[6px] p-3 md:p-4 surface-3d relative transition-all">
                <div 
                  className="grid w-full h-full gap-0.5 md:gap-1"
                  style={{ 
                    gridTemplateColumns: "repeat(15, minmax(0, 1fr))", 
                    gridTemplateRows: "repeat(15, minmax(0, 1fr))" 
                  }}
                >
                  {/* Yards */}
                  {renderYard("RED", 1, 1)}
                  {renderYard("GREEN", 10, 1)}
                  {renderYard("YELLOW", 10, 10)}
                  {renderYard("BLUE", 1, 10)}

                  {/* Path mapping */}
                  {/* Top path */}
                  {Array.from({ length: 6 }).flatMap((_, r) => 
                    Array.from({ length: 3 }).map((__, cIndex) => renderPathCell(r, cIndex + 6))
                  )}
                  {/* Right path */}
                  {Array.from({ length: 3 }).flatMap((_, rIndex) => 
                    Array.from({ length: 6 }).map((__, cIndex) => renderPathCell(rIndex + 6, cIndex + 9))
                  )}
                  {/* Bottom path */}
                  {Array.from({ length: 6 }).flatMap((_, rIndex) => 
                    Array.from({ length: 3 }).map((__, cIndex) => renderPathCell(rIndex + 9, cIndex + 6))
                  )}
                  {/* Left path */}
                  {Array.from({ length: 3 }).flatMap((_, rIndex) => 
                    Array.from({ length: 6 }).map((__, cIndex) => renderPathCell(rIndex + 6, cIndex))
                  )}

                  {/* Center Home Triangle */}
                  <div 
                    style={{ gridColumn: "7 / span 3", gridRow: "7 / span 3" }}
                    className="relative w-full h-full border border-border overflow-hidden bg-slate-100 dark:bg-slate-900 rounded-[4px]"
                  >
                    <div className="absolute inset-0 bg-red-600 dark:bg-red-500 border-r border-red-500/10" style={{ clipPath: "polygon(0% 0%, 50% 50%, 0% 100%)" }} />
                    <div className="absolute inset-0 bg-emerald-600 dark:bg-emerald-500 border-b border-emerald-500/10" style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 50%)" }} />
                    <div className="absolute inset-0 bg-amber-500 dark:bg-amber-400 border-l border-amber-500/10" style={{ clipPath: "polygon(100% 0%, 100% 100%, 50% 50%)" }} />
                    <div className="absolute inset-0 bg-blue-600 dark:bg-blue-500 border-t border-blue-500/10" style={{ clipPath: "polygon(0% 100%, 100% 100%, 50% 50%)" }} />

                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-cyan-400/40 rounded-full z-15 flex items-center justify-center shadow">
                      <Check className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                    </div>

                    {/* Finished Tokens */}
                    <div className="absolute left-1 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center gap-0.5 z-10 pointer-events-none">
                      {tokensAtHome.RED.map((t) => (
                        <div key={t.tokenIdx} className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                          <PlayerToken theme={pawnTheme} color={getCSSColor("RED")} size="100%" />
                        </div>
                      ))}
                    </div>
                    <div className="absolute top-1 left-1/2 -translate-x-1/2 flex flex-row items-center justify-center gap-0.5 z-10 pointer-events-none">
                      {tokensAtHome.GREEN.map((t) => (
                        <div key={t.tokenIdx} className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                          <PlayerToken theme={pawnTheme} color={getCSSColor("GREEN")} size="100%" />
                        </div>
                      ))}
                    </div>
                    <div className="absolute right-1 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center gap-0.5 z-10 pointer-events-none">
                      {tokensAtHome.YELLOW.map((t) => (
                        <div key={t.tokenIdx} className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                          <PlayerToken theme={pawnTheme} color={getCSSColor("YELLOW")} size="100%" />
                        </div>
                      ))}
                    </div>
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex flex-row items-center justify-center gap-0.5 z-10 pointer-events-none">
                      {tokensAtHome.BLUE.map((t) => (
                        <div key={t.tokenIdx} className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                          <PlayerToken theme={pawnTheme} color={getCSSColor("BLUE")} size="100%" />
                        </div>
                      ))}
                    </div>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* Right Desktop Command Deck */}
          <div className="flex flex-col gap-4 lg:h-[min(662px,calc(100vh-100px))]">
            <div className="bg-card/95 border border-border rounded-[6px] p-5 surface-3d backdrop-blur-xl shrink-0">
              <div className="flex justify-between items-center pb-3 mb-4 border-b border-slate-200 dark:border-cyan-500/20">
                <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-cyan-50 flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-emerald-500" /> Command Deck
                </h2>
                <button
                  onClick={handleLeaveGame}
                  className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 rounded-[4px] cursor-pointer transition-colors flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider"
                >
                  <LogOut className="w-3.5 h-3.5" /> Exit
                </button>
              </div>

              <div className="space-y-4 text-sm">
                {/* Desktop Player Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-0.5">
                  {game?.players.map((p) => {
                    const isTurn = game?.status === "playing" && game?.current_turn === p.color;
                    const theme = COLOR_THEMES[p.color];
                    const totalTokens = Array.isArray(game?.board_state?.[p.color]) ? game.board_state[p.color].length : 4;
                    const homeGoal = activeHomeGoal;
                    const homeCount = Array.isArray(game?.board_state?.[p.color])
                      ? game.board_state[p.color].filter((pos) => pos === homeGoal).length
                      : 0;
                    return (
                      <div 
                        key={p.username} 
                        className={`flex items-center justify-between px-3 py-2.5 rounded-[4px] border transition-all duration-200
                          ${isTurn 
                            ? (theme ? `${theme.border} ${theme.tint} ring-1 ${theme.ring}` : "border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40")
                            : "bg-slate-50 dark:bg-[#040914] border-slate-200 dark:border-slate-800"
                          }
                        `}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span 
                            className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ${theme ? theme.bg : ""}`} 
                            style={!theme ? { backgroundColor: p.color } : {}}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate text-slate-800 dark:text-cyan-50">
                              {p.username}
                            </p>
                            <p className="font-mono text-[10px] text-muted-foreground">
                              Home: {homeCount}/{totalTokens}
                            </p>
                          </div>
                        </div>
                        {isTurn && (
                          <span 
                            className={`font-mono text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-[3px] text-white animate-pulse shrink-0 ${theme ? theme.bg : ""}`}
                            style={!theme ? { backgroundColor: p.color } : {}}
                          >
                            Turn
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Recessed Dice Dock */}
                <div className="flex items-center justify-between bg-slate-100 dark:bg-[#040914] border border-border px-4 py-3 rounded-[5px] surface-3d-inset gap-4">
                  <div className="flex-1">
                    <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground dark:text-cyan-400/70 mb-1">
                      Dice Control
                    </div>
                    {game?.status === "finished" ? (
                      <div className="text-amber-600 dark:text-amber-400 font-extrabold text-sm flex items-center gap-1.5 animate-pulse">
                        <Sparkles className="w-4 h-4" /> Winner: {game.winner}
                      </div>
                    ) : isMyTurn ? (
                      <div className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        {game?.has_rolled ? "Select a glowing token" : "Your Turn — Click Dice to Roll"}
                      </div>
                    ) : null}
                  </div>

                  {game?.status === "playing" && (
                    <Dice
                      val={game?.last_roll || 0}
                      isRolling={isRolling}
                      onClick={handleRollDice}
                      disabled={!isMyTurn || !!game?.has_rolled || isRolling}
                      color={game?.current_turn || myColor || "RED"}
                    />
                  )}
                </div>

                {isMyTurn && game?.has_rolled && eligibleMoves.length > 0 && (
                  <div className="bg-emerald-500/8 border border-emerald-500/30 p-3.5 rounded-[5px]">
                    <div className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-2">Available Token Moves</div>
                    <div className="flex flex-wrap gap-2">
                      {eligibleMoves.map((tIdx) => {
                        const pos = game?.board_state[myColor || ""]?.[tIdx];
                        return (
                          <button
                            key={tIdx}
                            onClick={() => handleMoveToken(tIdx)}
                            className="bg-gradient-to-b from-emerald-500 to-teal-700 hover:brightness-110 text-white font-bold font-mono text-xs px-3 py-2 rounded-[4px] border border-emerald-300/40 btn-3d cursor-pointer flex items-center gap-1.5"
                          >
                            <span>Token {tIdx + 1}</span>
                            <span className="text-[10px] font-normal text-emerald-100/90">
                              ({pos === -1 ? "Yard ➔ 0" : `${pos} ➔ ${pos + (game?.last_roll || 0)}`})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Move Log */}
            <div className="bg-card/95 border border-border rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[200px] overflow-hidden">
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-cyan-300 mb-3 flex items-center gap-2 shrink-0">
                <Sparkles className="w-4 h-4 text-emerald-500" /> Telemetry // Activity Log
              </h2>
              <div ref={logContainerRef} className="flex-1 overflow-y-auto space-y-2 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs font-mono text-muted-foreground">
                {localLogs.length === 0 ? (
                  <div className="text-slate-500 text-center py-8">Game started. Roll dice to begin!</div>
                ) : (
                  localLogs.map((log, idx) => (
                    <div key={idx} className={`pb-1.5 border-b border-slate-200 dark:border-slate-800/70 last:border-0 ${log.type === "system" ? "text-amber-600 dark:text-amber-400 font-sans" : ""}`}>
                      {log.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
