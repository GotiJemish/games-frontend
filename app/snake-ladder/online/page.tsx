"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import api from "@/lib/axios";
import Link from "next/link";
import { Dice } from "@/app/_components/dice";
import { 
  User, ArrowLeft, Check, LogOut, Send, 
  MessageSquare, AlertCircle, Sparkles, Award, Globe, Copy, Users, Plus
} from "lucide-react";
import { BackgroundBlur } from "@/app/_components/utils";

// Board size definitions
const BOARD_ROWS = 10;
const BOARD_COLS = 10;

// Snakes mapping: start cell -> end cell (head -> tail)
const SNAKES: Record<number, number> = {
  17: 7,
  54: 34,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 79
};

// Ladders mapping: start cell -> end cell (bottom -> top)
const LADDERS: Record<number, number> = {
  4: 14,
  9: 31,
  20: 38,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  80: 100
};

const COLOR_THEMES: Record<string, { bg: string; text: string; border: string; token: string; hover: string; tint: string; ring: string }> = {
  RED: { 
    bg: "bg-red-600", 
    text: "text-red-600 dark:text-red-400", 
    border: "border-red-500",
    token: "bg-red-500 shadow-red-500/50 hover:shadow-red-500/80", 
    hover: "hover:bg-red-600",
    tint: "bg-red-500/10",
    ring: "ring-red-500/40"
  },
  GREEN: { 
    bg: "bg-emerald-600", 
    text: "text-emerald-600 dark:text-emerald-400", 
    border: "border-emerald-500",
    token: "bg-emerald-500 shadow-emerald-500/50 hover:shadow-emerald-500/80", 
    hover: "hover:bg-emerald-600",
    tint: "bg-emerald-500/10",
    ring: "ring-emerald-500/40"
  },
  YELLOW: { 
    bg: "bg-amber-500", 
    text: "text-amber-600 dark:text-amber-400", 
    border: "border-amber-500",
    token: "bg-amber-400 text-zinc-950 shadow-amber-400/50 hover:shadow-amber-400/80", 
    hover: "hover:bg-amber-500",
    tint: "bg-amber-500/10",
    ring: "ring-amber-500/40"
  },
  BLUE: { 
    bg: "bg-blue-600", 
    text: "text-blue-600 dark:text-blue-400", 
    border: "border-blue-500",
    token: "bg-blue-500 shadow-blue-500/50 hover:shadow-blue-500/80", 
    hover: "hover:bg-blue-600",
    tint: "bg-blue-500/10",
    ring: "ring-blue-500/40"
  }
};

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ detail?: string }>(err)) {
    return err.response?.data?.detail || fallback;
  }
  return fallback;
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
}

interface ChatMessage {
  type: "system" | "chat" | "roll" | "move";
  username?: string;
  color?: string;
  message: string;
}

// Converts cell number (1 to 100) to grid coordinates { col, row } where row 0 is top
const getCellCoords = (cellNum: number): { col: number; row: number } => {
  const adjusted = cellNum - 1;
  const rowFromBottom = Math.floor(adjusted / 10);
  const row = 9 - rowFromBottom;
  const isRowEvenFromBottom = rowFromBottom % 2 === 1;
  const col = isRowEvenFromBottom ? 9 - (adjusted % 10) : adjusted % 10;
  return { col, row };
};

export default function SnakeLadderOnlinePage() {
  const [actionType, setActionType] = useState<"select" | "create" | "join">("select");

  // Form input states
  const [username, setUsername] = useState("");
  const [color, setColor] = useState("RED");
  const [gameIdInput, setGameIdInput] = useState("");

  // Game states
  const [gameId, setGameId] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState<"log" | "chat">("log");
  const [errorMsg, setErrorMsg] = useState("");
  const [isRolling, setIsRolling] = useState(false);
  const [copied, setCopied] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingWsMessagesRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Resolve API Base URL
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/";
  const httpUrl = apiBaseUrl.endsWith("/") ? apiBaseUrl : `${apiBaseUrl}/`;

  // Autoscroll active deck feed without scrolling the outer viewport
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
    };
  }, []);

  const copyToClipboard = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(gameId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // WS Connect
  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = false;
    pendingWsMessagesRef.current = [];
    if (wsRef.current) wsRef.current.close();

    const wsProto = httpUrl.startsWith("https") ? "wss:" : "ws:";
    const cleanHost = httpUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const wsUrl = `${wsProto}//${cleanHost}/games/${gId}/ws?username=${encodeURIComponent(uName)}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (wsRef.current !== ws) return;
      setErrorMsg("");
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
      } else if (data.type === "roll" || data.type === "move") {
        setOnlineGame(data.game);
        setChatMessages(prev => [...prev, {
          type: data.type,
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
        setErrorMsg(data.message);
        setTimeout(() => setErrorMsg(""), 4000);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      pendingWsMessagesRef.current = [];
      if (!intentionalLeaveRef.current) {
        setIsJoined(false);
        setOnlineGame(null);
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
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const uName = username.trim() || "Player 1";
    setUsername(uName);
    
    try {
      const createRes = await api.post(`games/create`, {
        username: uName,
        color,
        game_type: "snake-ladder"
      });
      const lobby = createRes.data;
      const gId = lobby.id;
      
      setOnlineGame(lobby);
      setGameId(gId);
      setIsJoined(true);
      connectWebSocket(gId, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to create room"));
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const uName = username.trim() || "Player 2";
    setUsername(uName);
    const gId = gameIdInput.trim();
    if (!gId) {
      setErrorMsg("Please enter a room code");
      return;
    }

    try {
      const joinRes = await api.post(`games/${gId}/join`, {
        username: uName,
        color
      });
      
      setOnlineGame(joinRes.data);
      setGameId(gId);
      setIsJoined(true);
      connectWebSocket(gId, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to join room"));
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const handleStartGame = async () => {
    if (!gameId) return;
    try {
      const startRes = await api.post(`games/${gameId}/start`);
      setOnlineGame(startRes.data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to start match"));
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const handleAddBot = async () => {
    if (!gameId) return;
    const takenColors = game?.players.map(p => p.color) || [];
    const availableColors = ["RED", "GREEN", "YELLOW", "BLUE"].filter(c => !takenColors.includes(c));
    if (availableColors.length === 0) return;
    const botCol = availableColors[0];
    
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

  const handleRollDice = () => {
    if (!wsRef.current || !onlineGame) return;
    setIsRolling(true);
    setTimeout(() => {
      sendWsPayload({ action: "roll_dice" });
      setIsRolling(false);
    }, 800);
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

  const tokensByCell = useMemo(() => {
    const cells: Record<number, { color: string; username: string }[]> = {};
    if (!game || game.status === "waiting") return cells;

    Object.entries(game.board_state).forEach(([color, tokens]) => {
      const pos = tokens[0];
      if (pos > 0 && pos <= 100) {
        if (!cells[pos]) cells[pos] = [];
        const playerObj = game.players.find(p => p.color === color);
        cells[pos].push({ color, username: playerObj?.username || color });
      }
    });
    return cells;
  }, [game]);

  const offBoardPlayers = useMemo(() => {
    const list: { color: string; username: string }[] = [];
    if (!game || game.status === "waiting") return list;

    Object.entries(game.board_state).forEach(([color, tokens]) => {
      if (tokens[0] === 0) {
        const playerObj = game.players.find(p => p.color === color);
        list.push({ color, username: playerObj?.username || color });
      }
    });
    return list;
  }, [game]);

  const renderGridCells = () => {
    const cells = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      const rowNum = 9 - r;
      const isRowEvenFromBottom = rowNum % 2 === 1;

      for (let c = 0; c < BOARD_COLS; c++) {
        const colNum = isRowEvenFromBottom ? 9 - c : c;
        const cellNum = rowNum * 10 + colNum + 1;
        const cellTokens = tokensByCell[cellNum] || [];
        const isAlternate = (r + c) % 2 === 1;

        let cellBg = isAlternate 
          ? "bg-zinc-100/60 dark:bg-zinc-900/60 border border-zinc-200/50 dark:border-zinc-800/50" 
          : "bg-white dark:bg-zinc-950 border border-zinc-200/50 dark:border-zinc-800/50";

        if (cellNum === 100) {
          cellBg = "bg-amber-500/20 dark:bg-amber-400/25 border-2 border-amber-500/50";
        } else if (cellNum === 1) {
          cellBg = "bg-indigo-600/15 dark:bg-indigo-500/20 border-2 border-indigo-500/50";
        }

        cells.push(
          <div key={cellNum} className={`w-full aspect-square relative flex flex-col justify-between p-1 rounded-sm select-none transition-all ${cellBg}`}>
            <span className={`text-[9px] md:text-xs font-bold leading-none ${
              cellNum === 100 ? "text-amber-600 dark:text-amber-400" :
              cellNum === 1 ? "text-indigo-600 dark:text-indigo-400" :
              "text-zinc-400 dark:text-zinc-600"
            }`}>
              {cellNum}
            </span>

            <div className="flex-1 flex items-center justify-center">
              {cellTokens.length > 0 && (
                <div className={`grid gap-0.5 justify-center items-center ${cellTokens.length > 1 ? "grid-cols-2 p-0.5" : "grid-cols-1"}`}>
                  {cellTokens.map((t, idx) => (
                    <div 
                      key={idx}
                      title={t.username}
                      className={`w-4 h-4 md:w-6 md:h-6 rounded-full border border-white dark:border-zinc-900 flex items-center justify-center font-extrabold text-[8px] md:text-[10px] select-none shadow-md ${COLOR_THEMES[t.color].token}`}
                    >
                      {t.username.substring(0, 1).toUpperCase()}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }
    }
    return cells;
  };

  const renderSVGOverlay = () => {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none z-10">
        <defs>
          <linearGradient id="ladderGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id="snakeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Ladders */}
        {Object.entries(LADDERS).map(([startStr, endVal]) => {
          const start = parseInt(startStr);
          const end = endVal;
          const c1 = getCellCoords(start);
          const c2 = getCellCoords(end);

          const x1 = c1.col * 10 + 5;
          const y1 = c1.row * 10 + 5;
          const x2 = c2.col * 10 + 5;
          const y2 = c2.row * 10 + 5;

          const angle = Math.atan2(y2 - y1, x2 - x1);
          const dx = Math.sin(angle) * 1.5;
          const dy = -Math.cos(angle) * 1.5;

          return (
            <g key={`ladder-${start}`}>
              <line x1={x1 + dx} y1={y1 + dy} x2={x2 + dx} y2={y2 + dy} stroke="url(#ladderGrad)" strokeWidth="1.2" />
              <line x1={x1 - dx} y1={y1 - dy} x2={x2 - dx} y2={y2 - dy} stroke="url(#ladderGrad)" strokeWidth="1.2" />
              {Array.from({ length: 6 }).map((_, i) => {
                const t = (i + 1) / 7;
                const rx = x1 + (x2 - x1) * t;
                const ry = y1 + (y2 - y1) * t;
                return (
                  <line key={i} x1={rx + dx} y1={ry + dy} x2={rx - dx} y2={ry - dy} stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.8" />
                );
              })}
            </g>
          );
        })}

        {/* Snakes */}
        {Object.entries(SNAKES).map(([startStr, endVal]) => {
          const start = parseInt(startStr);
          const end = endVal;
          const c1 = getCellCoords(start);
          const c2 = getCellCoords(end);

          const x1 = c1.col * 10 + 5;
          const y1 = c1.row * 10 + 5;
          const x2 = c2.col * 10 + 5;
          const y2 = c2.row * 10 + 5;

          const midX1 = (x1 + x2) / 2 + (y2 - y1) * 0.12;
          const midY1 = (y1 + y2) / 2 - (x2 - x1) * 0.12;
          const midX2 = (x1 + x2) / 2 - (y2 - y1) * 0.12;
          const midY2 = (y1 + y2) / 2 + (x2 - x1) * 0.12;

          const pathD = `M ${x1} ${y1} C ${midX1} ${midY1}, ${midX2} ${midY2}, ${x2} ${y2}`;

          return (
            <g key={`snake-${start}`}>
              <path d={pathD} fill="none" stroke="url(#snakeGrad)" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx={x1} cy={y1} r="1.4" fill="#ef4444" />
              <circle cx={x1 - 0.4} cy={y1 - 0.4} r="0.3" fill="white" />
              <circle cx={x1 + 0.4} cy={y1 - 0.4} r="0.3" fill="white" />
              <circle cx={x2} cy={y2} r="0.5" fill="#dc2626" />
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {!isJoined ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10 transition-colors duration-300">
          <div className="text-center mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-indigo-500 to-indigo-700 text-white border border-indigo-300/40 shadow-[0_4px_0_#312e81,0_12px_24px_-4px_rgba(79,70,229,0.4)] mb-3">
              <Globe className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 dark:from-indigo-300 via-purple-500 dark:via-zinc-300 to-indigo-600 dark:to-indigo-300 bg-clip-text text-transparent">
              Online Lobby
            </h1>
            <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px] uppercase tracking-wider mt-1">Real-Time Multiplayer Race</p>
          </div>

          {errorMsg && (
            <div className="bg-red-500/15 dark:bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 p-3.5 rounded-[4px] flex items-start gap-2.5 mb-5 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {actionType === "select" && (
            <div className="space-y-4">
              <button
                onClick={() => setActionType("create")}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
              >
                Create Room
              </button>
              <button
                onClick={() => setActionType("join")}
                className="w-full bg-slate-100 dark:bg-[#040914] hover:bg-slate-200 dark:hover:bg-slate-800/80 text-slate-800 dark:text-cyan-100 font-bold border border-slate-300 dark:border-cyan-500/25 rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                Join with Room Code
              </button>
              <Link href="/snake-ladder" className="block text-center mt-5">
                <button type="button" className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer underline flex items-center gap-1.5 mx-auto font-bold">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Lobby
                </button>
              </Link>
            </div>
          )}

          {actionType === "create" && (
            <form onSubmit={handleCreateRoom} className="space-y-5">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/40 pl-10 text-slate-900 dark:text-cyan-50 surface-3d-inset transition-colors duration-300"
                  />
                  <User className="w-4 h-4 text-slate-400 dark:text-cyan-400/70 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Your Color</label>
                <div className="grid grid-cols-4 gap-2">
                  {Object.keys(COLOR_THEMES).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`py-3 rounded-[4px] border font-mono text-xs font-bold tracking-wider transition-all cursor-pointer
                        ${color === c 
                          ? `${COLOR_THEMES[c].bg} text-white border-white/40 btn-3d` 
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-indigo-500/50"
                        }
                      `}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setActionType("select")}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="submit"
                  className="flex-[2] bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 transition-all"
                >
                  Create &amp; Wait
                </button>
              </div>
            </form>
          )}

          {actionType === "join" && (
            <form onSubmit={handleJoinRoom} className="space-y-5">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Room Code / Game ID</label>
                <input
                  type="text"
                  required
                  placeholder="Enter game ID"
                  value={gameIdInput}
                  onChange={(e) => setGameIdInput(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 text-slate-900 dark:text-cyan-50 surface-3d-inset transition-colors duration-300 font-mono tracking-wider text-center uppercase"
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
                    className="w-full bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/40 pl-10 text-slate-900 dark:text-cyan-50 surface-3d-inset transition-colors duration-300"
                  />
                  <User className="w-4 h-4 text-slate-400 dark:text-cyan-400/70 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Color Choice</label>
                <div className="grid grid-cols-4 gap-2">
                  {Object.keys(COLOR_THEMES).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`py-3 rounded-[4px] border font-mono text-xs font-bold tracking-wider transition-all cursor-pointer
                        ${color === c 
                          ? `${COLOR_THEMES[c].bg} text-white border-white/40 btn-3d` 
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-indigo-500/50"
                        }
                      `}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setActionType("select")}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="submit"
                  className="flex-[2] bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 transition-all"
                >
                  Join Room
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="w-full max-w-[1100px] mx-auto relative z-10">
          {game?.status === "waiting" ? (
            <div className="w-full max-w-xl mx-auto bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-8 surface-3d text-center space-y-6 animate-fade-in">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-cyan-50 mb-1.5">Waiting Lobby</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">Share the code below with your opponent to play</p>
              </div>

              <div className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 p-4 rounded-[4px] surface-3d-inset flex items-center justify-between gap-4">
                <span className="font-mono text-lg font-bold tracking-wider text-indigo-600 dark:text-indigo-400 select-all overflow-hidden text-ellipsis whitespace-nowrap">{gameId}</span>
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-[4px] transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>

              <div className="space-y-4">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 flex items-center gap-2 justify-center">
                  <Users className="w-4 h-4 text-indigo-500" /> Players Joined ({game.players.length}/4)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {game.players.map((p, idx) => (
                    <div key={idx} className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 p-3.5 rounded-[4px] flex items-center gap-3">
                      <span className={`w-3.5 h-3.5 rounded-full ${COLOR_THEMES[p.color].bg} shadow-sm`} />
                      <div className="text-left min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-cyan-50 leading-none truncate">{p.username}</p>
                        <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 capitalize mt-1">{p.color.toLowerCase()}</p>
                      </div>
                    </div>
                  ))}
                  {game.players.length < 4 && (
                    <div className="bg-slate-50/60 dark:bg-[#040914]/60 border border-dashed border-slate-300 dark:border-cyan-500/25 p-3.5 rounded-[4px] flex items-center justify-center text-slate-400 text-sm">
                      <button
                        onClick={handleAddBot}
                        className="bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 font-semibold text-xs px-3 py-1.5 rounded-[4px] transition-all cursor-pointer active:scale-95 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Bot
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div className="bg-red-500/15 dark:bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 p-3.5 rounded-[4px] text-xs flex items-center gap-2 justify-center">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex gap-4">
                <button 
                  onClick={handleLeaveGame}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                >
                  Leave Lobby
                </button>
                {isHost && (
                  <button
                    disabled={game.players.length < 2}
                    onClick={handleStartGame}
                    className="flex-[2] bg-gradient-to-r from-indigo-600 to-purple-600 disabled:from-zinc-600 disabled:to-zinc-700 disabled:cursor-not-allowed hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 transition-all"
                  >
                    Start Match
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-5 items-stretch">
              {/* Main Board Area */}
              <div className="flex flex-col items-center justify-center gap-2.5">
                {/* Compact Top HUD Bar */}
                <div className="w-full max-w-[min(540px,calc(100vh-170px))] bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[5px] px-4 py-2 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded-[3px] bg-indigo-500/15 border border-indigo-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">
                      S&amp;L // ONLINE
                    </span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                      ID: <strong className="text-slate-800 dark:text-cyan-100 select-all">{game?.id}</strong>
                    </span>
                  </div>
                  <div className="font-mono text-xs font-bold">
                    {game?.status === "finished" ? (
                      <span className="text-amber-600 dark:text-amber-400">WINNER: {game.winner}</span>
                    ) : (
                      <span className={COLOR_THEMES[game?.current_turn || "RED"]?.text}>TURN: {game?.current_turn}</span>
                    )}
                  </div>
                </div>

                {/* Board */}
                <div className="w-full max-w-[min(540px,calc(100vh-170px))] aspect-square bg-zinc-100 dark:bg-zinc-900 rounded-[6px] p-2.5 border border-slate-300 dark:border-cyan-500/30 surface-3d relative">
                  <div 
                    className="grid w-full h-full gap-0.5"
                    style={{ 
                      gridTemplateColumns: "repeat(10, minmax(0, 1fr))", 
                      gridTemplateRows: "repeat(10, minmax(0, 1fr))" 
                    }}
                  >
                    {renderGridCells()}
                  </div>
                  {renderSVGOverlay()}
                </div>

                {/* Offboard List */}
                {offBoardPlayers.length > 0 && (
                  <div className="w-full max-w-[min(540px,calc(100vh-170px))] bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 px-3.5 py-2 rounded-[5px] flex flex-wrap gap-2 items-center surface-3d">
                    <span className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">At Start (0):</span>
                    {offBoardPlayers.map((p, idx) => (
                      <span key={idx} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-xs font-bold border ${COLOR_THEMES[p.color].border} ${COLOR_THEMES[p.color].tint} ${COLOR_THEMES[p.color].text}`}>
                        <span className={`w-2 h-2 rounded-full ${COLOR_THEMES[p.color].bg}`} />
                        {p.username}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Desktop Command Deck */}
              <div className="flex flex-col gap-4 lg:h-[min(604px,calc(100vh-100px))]">
                <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl shrink-0">
                  <div className="flex justify-between items-center pb-3 mb-4 border-b border-slate-200 dark:border-cyan-500/20">
                    <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-cyan-50 flex items-center gap-2">
                      <Award className="w-4 h-4 text-indigo-500" /> Command Deck
                    </h2>
                    <button
                      onClick={handleLeaveGame}
                      className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 rounded-[4px] cursor-pointer transition-colors flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Exit
                    </button>
                  </div>

                  <div className="space-y-3.5 text-sm">
                    {/* 2x2 Players Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {game?.players.map((p) => {
                        const isTurn = game?.status === "playing" && game?.current_turn === p.color;
                        const isMe = p.username === username;
                        const theme = COLOR_THEMES[p.color] || COLOR_THEMES.RED;
                        const pos = game.board_state[p.color]?.[0] || 0;
                        return (
                          <div 
                            key={p.username} 
                            className={`flex items-center justify-between px-3 py-2 rounded-[4px] border transition-all duration-200
                              ${isTurn 
                                ? `${theme.border} ${theme.tint} ring-1 ${theme.ring}` 
                                : "bg-slate-50 dark:bg-[#040914] border-slate-200 dark:border-slate-800"
                              }
                            `}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${theme.bg}`} />
                              <div className="min-w-0">
                                <p className={`text-xs truncate ${isMe ? "text-slate-900 dark:text-cyan-50 font-bold" : "text-slate-700 dark:text-slate-300 font-medium"}`}>
                                  {p.username} {isMe && "(You)"}
                                </p>
                                <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">Pos: {pos}/100</p>
                              </div>
                            </div>
                            {isTurn && (
                              <span className={`font-mono text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-[3px] ${theme.bg} text-white animate-pulse shrink-0`}>
                                Turn
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/20 px-4 py-3 rounded-[4px] surface-3d-inset gap-4">
                      <div className="flex-1">
                        {game?.status === "finished" ? (
                          <div className="text-amber-600 dark:text-amber-400 font-extrabold text-sm flex items-center gap-1.5 animate-pulse">
                            <Sparkles className="w-4 h-4" /> Winner: {game.winner}
                          </div>
                        ) : isMyTurn ? (
                          <div className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                            Your Turn — Roll!
                          </div>
                        ) : (
                          <div className="text-slate-500 dark:text-slate-400 text-xs font-mono">
                            Waiting for <span className="font-bold text-slate-800 dark:text-cyan-200">{game?.current_turn}</span>
                          </div>
                        )}
                      </div>

                      {game?.status === "playing" && (
                        <Dice
                          val={game?.last_roll || 0}
                          isRolling={isRolling}
                          onClick={handleRollDice}
                          disabled={!isMyTurn || isRolling}
                          color={myColor || "RED"}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Tabbed Move Log & Chat */}
                <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[260px] lg:min-h-0 overflow-hidden">
                  <div className="grid grid-cols-2 gap-1.5 p-1 mb-3 bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20 rounded-[4px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab("log")}
                      className={`py-1.5 rounded-[3px] font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        activeTab === "log"
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-cyan-200"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Move Log
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("chat")}
                      className={`py-1.5 rounded-[3px] font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        activeTab === "chat"
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-cyan-200"
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>

                  {activeTab === "log" ? (
                    <div ref={logContainerRef} className="flex-1 overflow-y-auto space-y-2 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs font-mono text-slate-600 dark:text-slate-300">
                      {chatMessages.filter(m => m.type === "roll" || m.type === "move" || m.type === "system").length === 0 ? (
                        <div className="text-slate-500 text-center py-8">Game started. Good luck!</div>
                      ) : (
                        chatMessages.filter(m => m.type === "roll" || m.type === "move" || m.type === "system").map((log, idx) => (
                          <div key={idx} className={`pb-1.5 border-b border-slate-200 dark:border-slate-800/70 last:border-0 ${log.type === "system" ? "text-amber-600 dark:text-amber-400 font-sans" : ""}`}>
                            {log.type === "system" ? log.message : `${log.color ? `${log.color}: ` : ""}${log.message}`}
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col min-h-0">
                      <div ref={chatContainerRef} className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs">
                        {chatMessages.filter(m => m.type === "chat").length === 0 ? (
                          <div className="text-slate-500 text-center py-8">No messages yet. Send a note!</div>
                        ) : (
                          chatMessages.filter(m => m.type === "chat").map((chat, idx) => (
                            <div key={idx} className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${COLOR_THEMES[chat.color || "RED"].bg}`} />
                                <span className="font-bold text-slate-700 dark:text-slate-300">{chat.username}</span>
                              </div>
                              <p className="bg-white dark:bg-[#081122] p-2.5 rounded-[4px] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-sans">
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
                          className="flex-1 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] px-3 py-2 text-xs text-slate-900 dark:text-cyan-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <button type="submit" className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[4px] cursor-pointer active:scale-95">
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
