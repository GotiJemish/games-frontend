"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { Dice } from "@/app/_components/dice";
import PlayerToken from "@/app/_components/PlayerToken";
import {
  User, ArrowLeft, Check, LogOut, Send,
  MessageSquare, AlertCircle, Sparkles, Globe, Copy, Users, Plus, Star
} from "lucide-react";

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
  }
};

interface GamePlayer {
  username: string;
  color: string;
}

interface GameState {
  id: string;
  status: string; // waiting, playing, finished
  current_turn: string | null;
  last_roll: number | null;
  has_rolled: boolean;
  winner: string | null;
  board_state: Record<string, number[]>;
  players: GamePlayer[];
  mode?: string;
  custom_player_count?: number;
  custom_pawn_count?: number;
  active_colors?: string[];
}

interface ChatMessage {
  type: "system" | "chat" | "roll" | "move";
  username?: string;
  color?: string;
  message: string;
}

// Helper to convert strings like 'COLOR_5' into vibrant HSL hexes
const getCSSColor = (c: string) => {
    if (c === "RED") return "#ef4444";
    if (c === "GREEN") return "#10b981";
    if (c === "YELLOW") return "#eab308";
    if (c === "BLUE") return "#3b82f6";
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

interface CreateRoomPayload {
  username: string;
  color: string;
  game_type: string;
  num_players?: number;
  num_pawns?: number;
}

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ detail?: string }>(err)) {
    return err.response?.data?.detail || fallback;
  }
  return fallback;
};

export default function LudoOnlinePage() {
  const [actionType, setActionType] = useState<"select" | "create" | "join">("select");

  // Form input states
  const [username, setUsername] = useState("");
  const color = "RED";
  const [gameIdInput, setGameIdInput] = useState("");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customPlayerCount, setCustomPlayerCount] = useState<number>(5);
  const [customPawnCount, setCustomPawnCount] = useState<number>(4);
  const [pawnTheme, setPawnTheme] = useState("CuteBoyCookie");

  // Game states
  const [gameId, setGameId] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isRolling, setIsRolling] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [activeFeedTab, setActiveFeedTab] = useState<"log" | "chat">("log");
  const [isWsConnected, setIsWsConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingWsMessagesRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);

  // Autoscroll inside feed container without scrolling window
  useEffect(() => {
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTop = feedContainerRef.current.scrollHeight;
    }
  }, [chatMessages, activeFeedTab]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
    };
  }, []);

  // Poll lobby state while waiting so Host & Guest never miss player joins or match start
  useEffect(() => {
    if (!isJoined || !gameId || onlineGame?.status !== "waiting") return;
    let cancelled = false;
    const syncLobby = async () => {
      try {
        const res = await api.get(`games/${gameId}`);
        if (!cancelled && res.data) {
          setOnlineGame(res.data);
        }
      } catch {
        // Ignore transient poll errors while waiting
      }
    };
    const timer = setInterval(syncLobby, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isJoined, gameId, onlineGame?.status]);

  const copyToClipboard = async () => {
    if (!gameId) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(gameId);
      } else if (typeof document !== "undefined") {
        const textarea = document.createElement("textarea");
        textarea.value = gameId;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked on insecure origins
    }
  };

  // WS Connect
  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];
    setIsWsConnected(false);

    const wsUrl = getWsUrl(`/games/${gId}/ws?username=${encodeURIComponent(uName)}`);

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    intentionalLeaveRef.current = false;

    ws.onopen = () => {
      if (wsRef.current !== ws) return;
      setErrorMsg("");
      setIsWsConnected(true);
      while (pendingWsMessagesRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
        const queued = pendingWsMessagesRef.current.shift();
        if (queued) ws.send(queued);
      }
    };

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "state") {
        setOnlineGame(data.game);
        setIsActionPending(false);
      } else if (data.type === "roll") {
        setOnlineGame(data.game);
        setIsActionPending(false);
        setChatMessages(prev => [...prev, {
          type: "roll",
          username: data.username,
          color: data.color,
          message: data.message
        }]);
      } else if (data.type === "move") {
        setOnlineGame(data.game);
        setIsActionPending(false);
        setChatMessages(prev => [...prev, {
          type: "move",
          username: data.username,
          color: data.color,
          message: data.message
        }]);
      } else if (data.type === "chat") {
        setChatMessages(prev => [...prev, {
          type: "chat",
          username: data.username,
          color: data.color,
          message: data.message
        }]);
      } else if (data.type === "system") {
        setChatMessages(prev => [...prev, {
          type: "system",
          message: data.message
        }]);
      } else if (data.type === "error") {
        setIsActionPending(false);
        setErrorMsg(data.message);
        setTimeout(() => setErrorMsg(""), 4000);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      pendingWsMessagesRef.current = [];
      setIsWsConnected(false);
      setIsActionPending(false);
      if (intentionalLeaveRef.current) {
        setIsJoined(false);
        setOnlineGame(null);
      } else {
        setErrorMsg("Connection lost. Please rejoin if needed.");
      }
    };
  };

  const sendWsPayload = (payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws) return;
    const serialized = JSON.stringify(payload);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    } else if (ws.readyState === WebSocket.CONNECTING) {
      pendingWsMessagesRef.current.push(serialized);
    } else {
      setErrorMsg("WebSocket disconnected. Please rejoin the match.");
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const uName = username.trim() || "Player 1";
    setUsername(uName);
    
    try {
      const payload: CreateRoomPayload = {
        username: uName,
        color,
        game_type: "ludo",
        ...(isCustomMode
          ? { num_players: customPlayerCount, num_pawns: customPawnCount }
          : {}),
      };
      const createRes = await api.post(`games/create`, payload);
      const lobby = createRes.data;
      const gId = lobby.id;
      
      setOnlineGame(lobby);
      setGameId(gId);
      setIsJoined(true);
      connectWebSocket(gId, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to create room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const uName = username.trim() || "Player 2";
    const gId = gameIdInput.trim().toLowerCase();
    if (!gId) {
      setErrorMsg("Please enter a room code");
      return;
    }

    setIsSubmitting(true);
    setUsername(uName);

    try {
      const joinRes = await api.post(`games/${gId}/join`, {
        username: uName,
        color: "AUTO"
      });
      
      const lobby = joinRes.data;
      setOnlineGame(lobby);
      setGameId(lobby.id);
      setIsJoined(true);
      connectWebSocket(lobby.id, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to join room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartGame = async () => {
    if (!gameId || isStartingMatch) return;
    setIsStartingMatch(true);
    try {
      const startRes = await api.post(`games/${gameId}/start`);
      setOnlineGame(startRes.data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to start match"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleAddBot = async () => {
    if (!gameId) return;
    const takenColors = new Set(game?.players.map(p => p.color) || []);
    const candidateColors = [
      "RED",
      "GREEN",
      "YELLOW",
      "BLUE",
      ...Array.from({ length: 16 }, (_, idx) => `COLOR_${idx + 4}`)
    ];
    const botCol = candidateColors.find(c => !takenColors.has(c));
    if (!botCol) return;
    
    try {
      const res = await api.post(`games/${gameId}/add_bot`, {
        username: `Computer (Bot) ${botCol}`,
        color: botCol
      });
      setOnlineGame(res.data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to add bot"));
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const game = onlineGame;
  const myPlayer = game?.players?.find(p => p.username === username);
  const myColor = myPlayer?.color;
  const isMyTurn = game?.status === "playing" && game?.current_turn === myColor;
  
  const isCustomGameRender = game?.mode === "custom";

  const handleRollDice = () => {
    if (!wsRef.current || !onlineGame || isRolling || isActionPending) return;
    setIsRolling(true);
    setIsActionPending(true);
    setTimeout(() => {
      sendWsPayload({ action: "roll_dice" });
      setIsRolling(false);
    }, 650);
  };

  const handleMoveToken = (tokenIdx: number) => {
    if (!wsRef.current || !onlineGame || isActionPending) return;
    setIsActionPending(true);
    sendWsPayload({
      action: "move_token",
      token_idx: tokenIdx
    });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsRef.current || !chatInput.trim()) return;

    sendWsPayload({
      action: "chat",
      message: chatInput.trim()
    });
    setChatInput("");
  };

  const handleLeaveGame = () => {
    intentionalLeaveRef.current = true;
    pendingWsMessagesRef.current = [];
    setIsWsConnected(false);
    setIsActionPending(false);
    if (wsRef.current) wsRef.current.close();
    setIsJoined(false);
    setActionType("select");
    setOnlineGame(null);
    setChatMessages([]);
  };

  const isHost = useMemo(() => {
    if (!game || game.players.length === 0) return false;
    return game.players[0].username === username;
  }, [game, username]);

  const getEligibleMoves = (col: string, tokens: number[], roll: number | null): number[] => {
    if (roll === null || !Array.isArray(tokens)) return [];
    const eligible: number[] = [];
    tokens.forEach((pos, idx) => {
      if (pos === 56) return;
      if (pos === -1) {
        if (roll === 6) eligible.push(idx);
      } else if (pos + roll <= 56) {
        eligible.push(idx);
      }
    });
    return eligible;
  };

  const eligibleMoves = useMemo(() => {
    if (!game || !myColor || !isMyTurn || !game.has_rolled || game.last_roll === null) return [];
    return getEligibleMoves(myColor, game.board_state[myColor], game.last_roll);
  }, [game, myColor, isMyTurn]);

  const tokensByCell = useMemo(() => {
    const cells: Record<string, { color: string; tokenIdx: number; stepCount: number }[]> = {};
    if (!game || game.status === "waiting") return cells;

    Object.entries(game.board_state).forEach(([color, tokens]) => {
      if (!Array.isArray(tokens)) return;
      tokens.forEach((stepCount, tokenIdx) => {
        if (stepCount === -1 || stepCount === 56) return;

        let r = -1;
        let c = -1;

        if (stepCount >= 51 && stepCount <= 55) {
          const coord = HOME_COLUMN_COORDINATES[color][stepCount - 51];
          r = coord[0];
          c = coord[1];
        } else if (stepCount >= 0 && stepCount <= 50) {
          const absIdx = (STARTING_TRACK_INDICES[color] + stepCount) % 52;
          const coord = TRACK_COORDINATES[absIdx];
          r = coord[0];
          c = coord[1];
        }

        if (r !== -1 && c !== -1) {
          const key = `${r}_${c}`;
          if (!cells[key]) cells[key] = [];
          cells[key].push({ color, tokenIdx, stepCount });
        }
      });
    });

    return cells;
  }, [game]);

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

    return (
      <div 
        style={{ gridColumn: `${colStart} / span 6`, gridRow: `${rowStart} / span 6` }}
        className={`bg-slate-100/95 dark:bg-[#071021]/90 border-2 ${themeInfo.border} ${isActiveTurn ? `ring-2 ${themeInfo.ring} shadow-[0_0_20px_-4px_rgba(6,182,212,0.45)]` : ""} rounded-[5px] relative flex items-center justify-center p-2.5 md:p-3 transition-all duration-300`}
      >
        <div className={`absolute top-1.5 left-2.5 font-mono text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${themeInfo.text}`}>
          <span>{yardColor}</span>
          {isYardOwner && <span className="opacity-75">(YOU)</span>}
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

      {!isJoined ? (
        <div className="w-full max-w-md bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-8 surface-3d relative z-10 transition-colors duration-300">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[5px] bg-gradient-to-b from-cyan-500 to-indigo-700 text-white border border-cyan-300/40 shadow-[0_4px_0_#1e3a8a,0_12px_24px_-4px_rgba(6,182,212,0.45)] mb-4">
              <Globe className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-cyan-600 dark:from-cyan-300 via-blue-600 dark:via-sky-300 to-indigo-600 dark:to-indigo-400 bg-clip-text text-transparent">
              Online Ludo
            </h1>
            <p className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mt-1">Real-Time // Multiplayer Lobbies</p>
          </div>

          {errorMsg && (
            <div className="bg-red-500/15 dark:bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 p-4 rounded-[4px] flex items-start gap-3 mb-6 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {actionType === "select" && (
            <div className="space-y-4">
              <button
                onClick={() => setActionType("create")}
                className="w-full bg-gradient-to-b from-cyan-500 to-indigo-700 hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-4 flex items-center justify-center gap-2 cursor-pointer border border-cyan-300/40 btn-3d transition-all"
              >
                Create Room
              </button>
              <button
                onClick={() => setActionType("join")}
                className="w-full bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 hover:border-cyan-500/60 text-slate-800 dark:text-cyan-100 font-bold font-mono text-xs uppercase tracking-wider border border-border rounded-[4px] py-4 flex items-center justify-center gap-2 cursor-pointer btn-3d transition-all"
              >
                Join with Room Code
              </button>
            </div>
          )}

          {actionType === "create" && (
            <form onSubmit={handleCreateRoom} className="space-y-6">
              <div className="flex bg-slate-200/80 dark:bg-[#040914] p-1 border border-border rounded-[5px] surface-3d-inset">
                <button
                  type="button"
                  onClick={() => setIsCustomMode(false)}
                  className={`flex-1 py-2 font-mono text-xs uppercase tracking-wider font-bold rounded-[4px] transition-all cursor-pointer ${!isCustomMode ? "bg-card surface-3d text-cyan-600 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Standard Mode
                </button>
                <button
                  type="button"
                  onClick={() => setIsCustomMode(true)}
                  className={`flex-1 py-2 font-mono text-xs uppercase tracking-wider font-bold rounded-[4px] transition-all cursor-pointer ${isCustomMode ? "bg-card surface-3d text-cyan-600 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Custom Mode
                </button>
              </div>

              {isCustomMode && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Total Players: {customPlayerCount}</label>
                    <input 
                      type="range" min="2" max="20" 
                      value={customPlayerCount}
                      onChange={(e) => setCustomPlayerCount(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-[4px] appearance-none cursor-pointer dark:bg-slate-700 accent-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Total Pawns: {customPawnCount}</label>
                    <input 
                      type="range" min="4" max="10" 
                      value={customPawnCount}
                      onChange={(e) => setCustomPawnCount(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-[4px] appearance-none cursor-pointer dark:bg-slate-700 accent-cyan-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Pawn Theme</label>
                <select 
                  value={pawnTheme} 
                  onChange={(e) => setPawnTheme(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-[#040914] border border-border rounded-[4px] px-4 py-3 text-sm font-mono text-slate-900 dark:text-cyan-50 surface-3d-inset"
                >
                  <option value="CuteBoyCookie">Cute Boy Cookie</option>
                  <option value="Classic">Classic</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-[#040914] border border-border rounded-[4px] px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/40 pl-10 text-slate-900 dark:text-cyan-50 surface-3d-inset transition-all"
                  />
                  <User className="w-4 h-4 text-muted-foreground dark:text-cyan-400/70 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setActionType("select")}
                  className="flex-1 bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-border btn-3d"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] bg-gradient-to-b from-cyan-500 to-indigo-700 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-cyan-300/40 btn-3d transition-all"
                >
                  {isSubmitting ? "Creating..." : "Create & Wait"}
                </button>
              </div>
            </form>
          )}

          {actionType === "join" && (
            <form onSubmit={handleJoinRoom} className="space-y-6">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Room Code / Game ID</label>
                <input
                  type="text"
                  required
                  placeholder="Enter game ID"
                  value={gameIdInput}
                  onChange={(e) => setGameIdInput(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-[#040914] border border-border rounded-[4px] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40 text-slate-900 dark:text-cyan-50 surface-3d-inset transition-all font-mono tracking-wider text-center"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-[#040914] border border-border rounded-[4px] px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/40 pl-10 text-slate-900 dark:text-cyan-50 surface-3d-inset transition-all"
                  />
                  <User className="w-4 h-4 text-muted-foreground dark:text-cyan-400/70 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setActionType("select")}
                  className="flex-1 bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-border btn-3d"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] bg-gradient-to-b from-cyan-500 to-indigo-700 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-cyan-300/40 btn-3d transition-all"
                >
                  {isSubmitting ? "Joining..." : "Join Room"}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="w-full max-w-7xl relative z-10">
          {game?.status === "waiting" ? (
            <div className="w-full max-w-xl mx-auto bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-8 surface-3d text-center space-y-8 animate-fade-in">
              <div>
                <h1 className="text-3xl font-black text-slate-900 dark:text-cyan-50 mb-2">Waiting Lobby</h1>
                <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Share Room Code to Sync Opponents</p>
              </div>

              <div className="bg-slate-100 dark:bg-[#040914] border border-border p-4 rounded-[5px] surface-3d-inset flex items-center justify-between gap-4">
                <span className="font-mono text-lg font-bold tracking-wider text-cyan-600 dark:text-cyan-400 select-all overflow-hidden text-ellipsis whitespace-nowrap">{gameId}</span>
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-b from-cyan-500 to-blue-700 hover:brightness-110 text-white font-mono text-xs font-bold rounded-[4px] btn-3d transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>

              <div className="space-y-4">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 flex items-center gap-2 justify-center">
                  <Users className="w-4 h-4 text-cyan-500" /> Players Joined ({game.players.length}/4)
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {game.players.map((p, idx) => (
                    <div key={idx} className="bg-slate-100 dark:bg-[#040914] border border-border p-4 rounded-[5px] surface-3d-inset flex items-center gap-3">
                      <span className={`w-3.5 h-3.5 rounded-full ${COLOR_THEMES[p.color]?.bg || "bg-cyan-500"} shadow-sm`} />
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-900 dark:text-cyan-50 leading-none">{p.username}</p>
                        <p className="font-mono text-[10px] text-muted-foreground uppercase mt-1">{p.color}</p>
                      </div>
                    </div>
                  ))}
                  {game.players.length < 4 && (
                    <div className="bg-slate-100/50 dark:bg-[#040914]/50 border border-dashed border-border p-4 rounded-[5px] flex items-center justify-center text-muted-foreground text-sm">
                      <button
                        onClick={handleAddBot}
                        className="bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-700 dark:text-cyan-300 font-mono font-bold text-xs px-3.5 py-2 rounded-[4px] transition-all btn-3d flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Bot
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div className="bg-red-500/15 dark:bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 p-4 rounded-[4px] text-xs flex items-center gap-2 justify-center">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex gap-4">
                <button 
                  onClick={handleLeaveGame}
                  className="flex-1 bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-border btn-3d"
                >
                  Leave Lobby
                </button>
                {isHost && (
                  <button
                    disabled={game.players.length < 2 || isStartingMatch}
                    onClick={handleStartGame}
                    className="flex-[2] bg-gradient-to-b from-cyan-500 to-indigo-700 disabled:from-slate-500 disabled:to-slate-600 disabled:cursor-not-allowed hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-cyan-300/40 btn-3d transition-all"
                  >
                    {isStartingMatch ? "Starting..." : "Start Match"}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-5 items-stretch">
              {/* Left / Center Stage: HUD Bar + 3D Board */}
              <div className="flex flex-col items-center justify-center gap-2.5">
                {!isCustomGameRender && (
                  <div className="w-full max-w-[min(610px,calc(100vh-152px))] bg-card/95 border border-border rounded-[5px] px-4 py-2.5 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded-[3px] bg-cyan-500/15 border border-cyan-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-700 dark:text-cyan-300">
                        LUDO // ONLINE
                      </span>
                      {!isWsConnected && (
                        <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 animate-pulse">
                          SYNCING...
                        </span>
                      )}
                      <span className="font-mono text-xs text-muted-foreground hidden sm:inline">
                        ID: <strong className="text-slate-800 dark:text-cyan-100 select-all">{game?.id}</strong>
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
                            TURN: <strong className={COLOR_THEMES[game?.current_turn || "RED"]?.text}>{game?.current_turn}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {isCustomGameRender ? (
                  <DynamicLudoBoard 
                    numPlayers={game?.custom_player_count || 4}
                    numPawns={game?.custom_pawn_count || 4}
                    activeColors={game?.active_colors || []}
                    boardState={game?.board_state || {}}
                    onTokenClick={(color, idx) => handleMoveToken(idx)}
                    currentTurn={game?.current_turn || null}
                    pawnTheme={pawnTheme}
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
                      <Globe className="w-4 h-4 text-cyan-500" /> Command Deck
                    </h2>
                    <button
                      onClick={handleLeaveGame}
                      className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 rounded-[4px] cursor-pointer transition-colors flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Exit
                    </button>
                  </div>

                  <div className="space-y-4 text-sm">
                    {/* 2x2 Desktop Player Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {game?.players.map((p) => {
                        const isTurn = game?.status === "playing" && game?.current_turn === p.color;
                        const isMe = p.username === username;
                        const themeInfo = COLOR_THEMES[p.color];
                        const homeCount = Array.isArray(game?.board_state?.[p.color])
                          ? game.board_state[p.color].filter((pos) => pos === 56).length
                          : 0;
                        return (
                          <div 
                            key={p.username} 
                            className={`flex items-center justify-between px-3 py-2.5 rounded-[4px] border transition-all duration-200
                              ${isTurn 
                                ? (themeInfo ? `${themeInfo.border} ${themeInfo.tint} ring-1 ${themeInfo.ring}` : "border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40")
                                : "bg-slate-50 dark:bg-[#040914] border-slate-200 dark:border-slate-800"
                              }
                            `}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span 
                                className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ${themeInfo ? themeInfo.bg : ""}`} 
                                style={!themeInfo ? { backgroundColor: p.color } : {}}
                              />
                              <div className="min-w-0">
                                <p className={`text-xs truncate ${isMe ? "text-slate-900 dark:text-cyan-50 font-bold" : "text-slate-700 dark:text-slate-300 font-medium"}`}>
                                  {p.username} {isMe && "(You)"}
                                </p>
                                <p className="font-mono text-[10px] text-muted-foreground">
                                  Home: {homeCount}/4
                                </p>
                              </div>
                            </div>
                            {isTurn && (
                              <span 
                                className={`font-mono text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-[3px] text-white animate-pulse shrink-0 ${themeInfo ? themeInfo.bg : ""}`}
                                style={!themeInfo ? { backgroundColor: p.color } : {}}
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
                            <Sparkles className="w-4 h-4" /> {game?.winner} Wins!
                          </div>
                        ) : isMyTurn ? (
                          <div className="text-cyan-700 dark:text-cyan-300 font-bold text-sm">
                            {game?.has_rolled ? "Select a glowing token" : "Your Turn — Click Dice to Roll"}
                          </div>
                        ) : (
                          <div className="text-muted-foreground text-xs font-mono">
                            Waiting for <span className="font-bold text-slate-800 dark:text-cyan-200">{game?.current_turn}</span>...
                          </div>
                        )}
                      </div>

                      {game?.status === "playing" && (
                        <Dice
                          val={game?.last_roll || 0}
                          isRolling={isRolling}
                          onClick={handleRollDice}
                          disabled={!isMyTurn || !!game?.has_rolled || isRolling || isActionPending}
                          color={game?.current_turn || myColor || "RED"}
                        />
                      )}
                    </div>

                    {isMyTurn && game?.has_rolled && eligibleMoves.length > 0 && (
                      <div className="bg-cyan-500/8 border border-cyan-500/30 p-3.5 rounded-[5px]">
                        <div className="font-mono text-[10px] font-bold text-cyan-700 dark:text-cyan-300 uppercase tracking-widest mb-2">Available Token Moves</div>
                        <div className="flex flex-wrap gap-2">
                          {eligibleMoves.map((tIdx) => {
                            const pos = game?.board_state[myColor || ""]?.[tIdx];
                            return (
                              <button
                                key={tIdx}
                                disabled={isActionPending}
                                onClick={() => handleMoveToken(tIdx)}
                                className="bg-gradient-to-b from-cyan-500 to-blue-700 hover:brightness-110 disabled:opacity-50 text-white font-bold font-mono text-xs px-3 py-2 rounded-[4px] border border-cyan-300/40 btn-3d cursor-pointer flex items-center gap-1.5"
                              >
                                <span>Token {tIdx + 1}</span>
                                <span className="text-[10px] font-normal text-cyan-100/90">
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

                {/* Tabbed Move Log & Chat Room */}
                <div className="bg-card/95 border border-border rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[240px] overflow-hidden">
                  <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
                    <div className="flex bg-slate-200/80 dark:bg-[#040914] p-1 border border-border rounded-[5px] surface-3d-inset w-full">
                      <button
                        type="button"
                        onClick={() => setActiveFeedTab("log")}
                        className={`flex-1 py-1.5 font-mono text-[11px] uppercase tracking-wider font-bold rounded-[4px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${activeFeedTab === "log" ? "bg-card surface-3d text-cyan-700 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40" : "text-slate-500 hover:text-slate-700 dark:hover:text-cyan-200"}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Move Log
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveFeedTab("chat")}
                        className={`flex-1 py-1.5 font-mono text-[11px] uppercase tracking-wider font-bold rounded-[4px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${activeFeedTab === "chat" ? "bg-card surface-3d text-cyan-700 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40" : "text-slate-500 hover:text-slate-700 dark:hover:text-cyan-200"}`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Chat ({chatMessages.filter(m => m.type === "chat").length})
                      </button>
                    </div>
                  </div>

                  {activeFeedTab === "log" ? (
                    <div ref={feedContainerRef} className="flex-1 overflow-y-auto space-y-2 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs font-mono text-muted-foreground">
                      {chatMessages.filter(m => m.type === "roll" || m.type === "move" || m.type === "system").length === 0 ? (
                        <div className="text-slate-500 text-center py-8">Match started. Roll dice to begin!</div>
                      ) : (
                        chatMessages.filter(m => m.type === "roll" || m.type === "move" || m.type === "system").map((log, idx) => (
                          <div key={idx} className={`pb-1.5 border-b border-slate-200 dark:border-slate-800/70 last:border-0 ${log.type === "system" ? "text-amber-600 dark:text-amber-400 font-sans" : ""}`}>
                            {log.type === "system" ? log.message : `${log.color ? `[${log.color}] ` : ""}${log.message}`}
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col min-h-0">
                      <div ref={feedContainerRef} className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs">
                        {chatMessages.filter(m => m.type === "chat").length === 0 ? (
                          <div className="text-slate-500 text-center py-8">No messages yet. Send a note!</div>
                        ) : (
                          chatMessages.filter(m => m.type === "chat").map((chat, idx) => (
                            <div key={idx} className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${COLOR_THEMES[chat.color || "RED"]?.bg || "bg-cyan-500"}`} />
                                <span className="font-bold text-slate-700 dark:text-cyan-200">{chat.username}</span>
                              </div>
                              <p className="bg-card p-2.5 rounded-[4px] border border-slate-200 dark:border-cyan-500/20 text-slate-800 dark:text-slate-200 font-sans">
                                {chat.message}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                      <form onSubmit={handleSendChat} className="flex gap-2 shrink-0">
                        <input
                          type="text"
                          placeholder="Type message..."
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          className="flex-1 bg-slate-100 dark:bg-[#040914] border border-border rounded-[4px] px-3 py-2 text-xs font-mono text-slate-900 dark:text-cyan-50 surface-3d-inset focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                        />
                        <button type="submit" className="px-3 py-2 bg-gradient-to-b from-cyan-500 to-blue-700 hover:brightness-110 text-white rounded-[4px] border border-cyan-300/40 btn-3d cursor-pointer">
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
