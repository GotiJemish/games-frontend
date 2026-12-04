"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import api from "@/lib/axios";
import Link from "next/link";
import { 
  User, ArrowLeft, Play, LogOut, Send, 
  MessageSquare, AlertCircle, Sparkles, Award, Shield
} from "lucide-react";
import { BackgroundBlur } from "@/app/_components/utils";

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
  board_state: {
    size: number;
    stones: Record<string, string>; // "r_c" -> "BLACK" or "WHITE"
    captured: Record<string, number>;
    consecutive_passes: number;
  };
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function GoAIPage() {
  const [boardSize, setBoardSize] = useState<9 | 13 | 19>(9);

  // Form input states
  const [username, setUsername] = useState("");
  const [color, setColor] = useState("BLACK"); // BLACK or WHITE
  const [isJoined, setIsJoined] = useState(false);

  // Match states
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState<"log" | "chat">("log");
  const [errorMsg, setErrorMsg] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const pendingWsMessagesRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Resolve API URLs
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/";
  const httpUrl = apiBaseUrl.endsWith("/") ? apiBaseUrl : `${apiBaseUrl}/`;

  // Autoscroll internal log/chat container without scrolling page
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

  const sendWsPayload = (payload: Record<string, unknown>) => {
    const serialized = JSON.stringify(payload);
    const ws = wsRef.current;
    if (!ws) return;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    } else if (ws.readyState === WebSocket.CONNECTING) {
      pendingWsMessagesRef.current.push(serialized);
    }
  };

  // WS Connect
  const connectWebSocket = (gId: string, uName: string) => {
    const prevWs = wsRef.current;
    intentionalLeaveRef.current = false;
    pendingWsMessagesRef.current = [];

    const wsProto = httpUrl.startsWith("https") ? "wss:" : "ws:";
    const cleanHost = httpUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const wsUrl = `${wsProto}//${cleanHost}/go/${gId}/ws?username=${encodeURIComponent(uName)}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    if (prevWs && prevWs.readyState !== WebSocket.CLOSED) {
      prevWs.close();
    }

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
      } else if (data.type === "move") {
        setOnlineGame(data.game);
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
        setErrorMsg(data.message);
        setTimeout(() => setErrorMsg(""), 4000);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      if (!intentionalLeaveRef.current) {
        setErrorMsg("Connection to game server closed.");
        setTimeout(() => setErrorMsg(""), 4000);
      }
      setIsJoined(false);
      setOnlineGame(null);
    };
  };

  const handlePlayVsComputer = async (e: React.FormEvent) => {
    e.preventDefault();
    const uName = username.trim() || "Player";
    const myCol = color === "WHITE" ? "WHITE" : "BLACK";
    const botCol = myCol === "BLACK" ? "WHITE" : "BLACK";
    
    try {
      const createRes = await api.post(`go/createLobby`, {
        username: uName,
        color: myCol,
        game_type: "go",
        board_size: boardSize
      });
      const lobby = createRes.data;
      const gId = lobby.id;
      
      await api.post(`go/${gId}/add_bot`, {
        username: `Computer (Bot) ${botCol}`,
        color: botCol
      });
      
      const startRes = await api.post(`go/${gId}/start`);
      
      setOnlineGame(startRes.data);
      setIsJoined(true);
      connectWebSocket(gId, uName);
    } catch (err: unknown) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(detail || "Failed to start bot match");
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const handlePlaceStone = (row: number, col: number) => {
    if (!wsRef.current || !onlineGame) return;
    sendWsPayload({
      action: "place_stone",
      row,
      col
    });
  };

  const handleIntersectionClick = (e: React.MouseEvent<SVGGElement>) => {
    const r = Number(e.currentTarget.dataset.row);
    const c = Number(e.currentTarget.dataset.col);
    if (!Number.isNaN(r) && !Number.isNaN(c)) {
      handlePlaceStone(r, c);
    }
  };

  const handlePass = () => {
    if (!wsRef.current || !onlineGame) return;
    sendWsPayload({
      action: "place_stone",
      pass_turn: true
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
    if (wsRef.current) wsRef.current.close();
    setIsJoined(false);
    setOnlineGame(null);
    setChatMessages([]);
  };

  const game = onlineGame;
  const myPlayer = game?.players?.find(p => p.username === username);
  const myColor = myPlayer?.color;
  const isMyTurn = game?.status === "playing" && game?.current_turn === myColor;

  // Board dimensions for SVG rendering
  const activeBoardSize = game?.board_state?.size || 9;
  const boardSizeMargin = 5;
  const gridRange = 100 - (boardSizeMargin * 2);
  const cellDistance = gridRange / (activeBoardSize - 1);

  // Star Points (Hoshi) coordinates mapping
  const starPoints = useMemo(() => {
    const points: [number, number][] = [];
    if (activeBoardSize === 9) {
      const idxs = [2, 4, 6];
      for (const r of idxs) {
        for (const c of idxs) points.push([r, c]);
      }
    } else if (activeBoardSize === 13) {
      const idxs = [3, 6, 9];
      for (const r of idxs) {
        for (const c of idxs) points.push([r, c]);
      }
    } else if (activeBoardSize === 19) {
      const idxs = [3, 9, 15];
      for (const r of idxs) {
        for (const c of idxs) points.push([r, c]);
      }
    }
    return points;
  }, [activeBoardSize]);

  const moveLogs = chatMessages.filter(m => m.type === "move" || m.type === "system");
  const chatOnlyMessages = chatMessages.filter(m => m.type === "chat");

  return (
    <main className="min-h-screen lg:h-screen lg:overflow-hidden bg-background text-foreground flex items-center justify-center px-4 pt-20 pb-4 md:px-6 lg:pt-[76px] lg:pb-4 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {!isJoined ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-8 surface-3d relative z-10 transition-colors duration-300">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[5px] bg-slate-800 text-white border border-slate-600/50 shadow-xl mb-4">
              <Shield className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-slate-800 dark:from-slate-200 via-amber-600 dark:via-amber-400 to-slate-800 dark:to-slate-200 bg-clip-text text-transparent">
              Play vs. Computer
            </h1>
            <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px] uppercase tracking-wider mt-1">Single Player // Go Bot Arena</p>
          </div>

          {errorMsg && (
            <div className="bg-red-500/15 dark:bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 p-4 rounded-[4px] flex items-start gap-3 mb-6 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handlePlayVsComputer} className="space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">Username</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-[4px] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500/50 pl-10 text-zinc-900 dark:text-zinc-100 transition-colors duration-300"
                />
                <User className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">Board Size</label>
              <div className="grid grid-cols-3 gap-2">
                {([9, 13, 19] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setBoardSize(s)}
                    className={`py-2.5 rounded-[4px] border text-xs font-bold transition-all cursor-pointer
                      ${boardSize === s 
                        ? "bg-slate-800 text-white border-transparent shadow-md" 
                        : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300"
                      }
                    `}
                  >
                    {s}x{s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">Your Stone Color</label>
              <div className="grid grid-cols-2 gap-3">
                {["BLACK", "WHITE"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`py-3 rounded-[4px] border text-xs font-bold tracking-widest transition-all cursor-pointer
                      ${color === c 
                        ? "bg-slate-800 text-white border-transparent scale-[1.02] shadow-lg" 
                        : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300"
                      }
                    `}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Link href="/go" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-r from-slate-800 to-slate-900 hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> Play VS Bot
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-5 items-stretch relative z-10">
          {/* Main Board Area */}
          <div className="flex flex-col items-center justify-center gap-2.5">
            {/* Compact Top HUD Strip */}
            <div className="w-full max-w-[min(560px,calc(100vh-156px))] bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[5px] px-4 py-2.5 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/15 border border-amber-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                  GO // AI ({activeBoardSize}x{activeBoardSize})
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                  ID: <strong className="text-slate-800 dark:text-cyan-100 select-all">{game?.id}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                {game?.status === "finished" ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-3.5 h-3.5" /> WINNER: {game.winner}
                  </span>
                ) : isMyTurn ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 animate-pulse">
                    <span className={`w-2 h-2 rounded-full border border-slate-400 ${myColor === "BLACK" ? "bg-black" : "bg-white"}`} />
                    YOUR TURN ({myColor})
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                    BOT THINKING...
                  </span>
                )}
              </div>
            </div>

            {/* Board */}
            <div className="w-full max-w-[min(560px,calc(100vh-156px))] aspect-square bg-[#dfaf70] dark:bg-[#c99553] border-8 border-amber-950/60 rounded-[6px] p-4 md:p-5 surface-3d relative">
              <svg viewBox="0 0 100 100" className="w-full h-full select-none">
                {/* Grid Lines */}
                {Array.from({ length: activeBoardSize }).map((_, i) => {
                  const coord = boardSizeMargin + i * cellDistance;
                  return (
                    <React.Fragment key={i}>
                      <line x1={boardSizeMargin} y1={coord} x2={100 - boardSizeMargin} y2={coord} stroke="#452a0a" strokeWidth="0.3" />
                      <line x1={coord} y1={boardSizeMargin} x2={coord} y2={100 - boardSizeMargin} stroke="#452a0a" strokeWidth="0.3" />
                    </React.Fragment>
                  );
                })}

                {/* Star Points */}
                {starPoints.map(([sr, sc], idx) => {
                  const cx = boardSizeMargin + sc * cellDistance;
                  const cy = boardSizeMargin + sr * cellDistance;
                  return <circle key={idx} cx={cx} cy={cy} r="0.8" fill="#3b2005" />;
                })}

                {/* Stones & Intersections */}
                {Array.from({ length: activeBoardSize }).map((_, r) => 
                  Array.from({ length: activeBoardSize }).map((__, c) => {
                    const cx = boardSizeMargin + c * cellDistance;
                    const cy = boardSizeMargin + r * cellDistance;
                    const key = `${r}_${c}`;
                    const stoneColor = game?.board_state?.stones?.[key];
                    const hitRadius = cellDistance / 2;

                    if (stoneColor) {
                      const isBlack = stoneColor === "BLACK";
                      return (
                        <circle 
                          key={key}
                          cx={cx} 
                          cy={cy} 
                          r={cellDistance * 0.46} 
                          fill={isBlack ? "url(#blackStoneGrad)" : "url(#whiteStoneGrad)"}
                          filter="url(#stoneShadow)"
                        />
                      );
                    }

                    if (isMyTurn && game?.status === "playing") {
                      const isBlack = myColor === "BLACK";
                      return (
                        <g key={key} data-row={r} data-col={c} className="group cursor-pointer" onClick={handleIntersectionClick}>
                          <circle cx={cx} cy={cy} r={hitRadius} fill="transparent" />
                          <circle cx={cx} cy={cy} r={cellDistance * 0.42} fill={isBlack ? "black" : "white"} opacity="0" className="group-hover:opacity-40 transition-opacity" />
                        </g>
                      );
                    }

                    return null;
                  })
                )}

                <defs>
                  <filter id="stoneShadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0.5" dy="1.0" stdDeviation="0.6" floodOpacity="0.45" />
                  </filter>
                  <radialGradient id="blackStoneGrad" cx="30%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#555" />
                    <stop offset="25%" stopColor="#222" />
                    <stop offset="100%" stopColor="#050505" />
                  </radialGradient>
                  <radialGradient id="whiteStoneGrad" cx="30%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="45%" stopColor="#e8e8e8" />
                    <stop offset="100%" stopColor="#bcbcbc" />
                  </radialGradient>
                </defs>
              </svg>
            </div>
            
            {errorMsg && (
              <div className="w-full max-w-[min(560px,calc(100vh-156px))] text-xs font-semibold text-red-500 px-1 text-center">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Right Desktop Command Deck */}
          <div className="flex flex-col gap-4 lg:h-[min(608px,calc(100vh-110px))]">
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl shrink-0">
              <div className="flex justify-between items-center pb-3 mb-4 border-b border-slate-200 dark:border-cyan-500/20">
                <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-cyan-50 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" /> Go Bot Match
                </h2>
                <button
                  onClick={handleLeaveGame}
                  className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 rounded-[4px] cursor-pointer transition-colors flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider"
                >
                  <LogOut className="w-3.5 h-3.5" /> Exit
                </button>
              </div>

              <div className="space-y-3.5 text-sm">
                {/* 2-Column Player Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {game?.players.map((p) => {
                    const isTurn = game?.status === "playing" && game?.current_turn === p.color;
                    const isMe = p.username === username;
                    const captures = game.board_state.captured?.[p.color] || 0;
                    return (
                      <div
                        key={p.color}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-[4px] border transition-all
                          ${isTurn
                            ? "border-amber-500/70 bg-amber-500/10 ring-1 ring-amber-500/40"
                            : "bg-slate-50 dark:bg-[#040914] border-slate-200 dark:border-slate-800"
                          }
                        `}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-3 h-3 rounded-full shrink-0 border border-slate-400 dark:border-slate-600 ${p.color === "BLACK" ? "bg-black" : "bg-white"}`} />
                          <div className="min-w-0">
                            <p className={`text-xs truncate ${isMe ? "text-slate-900 dark:text-cyan-50 font-bold" : "text-slate-700 dark:text-slate-300 font-medium"}`}>
                              {p.username} {isMe && "(You)"}
                            </p>
                            <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              Captures: {captures}
                            </p>
                          </div>
                        </div>
                        {isTurn && (
                          <span className="font-mono text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-[3px] bg-amber-500 text-slate-950 animate-pulse shrink-0">
                            Turn
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Match Metadata & Pass Control */}
                <div className="flex items-center justify-between bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/20 px-3.5 py-2.5 rounded-[4px] surface-3d-inset gap-3">
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                    <div>
                      Status: <span className="uppercase font-bold text-cyan-600 dark:text-cyan-300">{game?.status}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Passes: {game?.board_state?.consecutive_passes || 0}/2 • Click intersections to play
                    </div>
                  </div>
                  {game?.status === "playing" && (
                    <button
                      disabled={!isMyTurn}
                      onClick={handlePass}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] shadow active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      Pass Turn
                    </button>
                  )}
                </div>

                {game?.winner && (
                  <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-[4px] flex items-center gap-2 font-bold text-center justify-center">
                    <Award className="w-5 h-5 shrink-0" />
                    <span>Winner: {game.winner}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Tabbed Telemetry & Chat Panel */}
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[260px] lg:min-h-0 overflow-hidden">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 dark:border-cyan-500/20 shrink-0">
                <div className="grid grid-cols-2 gap-1.5 w-full bg-slate-100 dark:bg-[#040914] p-1 rounded-[4px] border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveTab("log")}
                    className={`py-1.5 px-2.5 rounded-[3px] font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      activeTab === "log"
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Move Log ({moveLogs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("chat")}
                    className={`py-1.5 px-2.5 rounded-[3px] font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      activeTab === "chat"
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Chat ({chatOnlyMessages.length})
                  </button>
                </div>
              </div>

              {activeTab === "log" ? (
                <div
                  ref={logContainerRef}
                  className="flex-1 overflow-y-auto space-y-2 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs font-mono text-slate-600 dark:text-slate-300"
                >
                  {moveLogs.length === 0 ? (
                    <div className="text-slate-500 text-center py-8">Game started. Good luck!</div>
                  ) : (
                    moveLogs.map((log, idx) => (
                      <div key={idx} className={`pb-1.5 border-b border-slate-200 dark:border-slate-800/70 last:border-0 ${log.type === "system" ? "text-amber-600 dark:text-amber-400 font-sans" : ""}`}>
                        {log.type === "system" ? log.message : `${log.color === "BLACK" ? "Black" : "White"}: ${log.message}`}
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  <div
                    ref={chatContainerRef}
                    className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1.5 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset text-xs"
                  >
                    {chatOnlyMessages.length === 0 ? (
                      <div className="text-slate-500 text-center py-8">No messages yet. Send a note!</div>
                    ) : (
                      chatOnlyMessages.map((chat, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full border border-slate-400 ${chat.color === "BLACK" ? "bg-black" : "bg-white"}`} />
                            <span className="font-bold text-slate-700 dark:text-slate-300">{chat.username}</span>
                          </div>
                          <p className="bg-white dark:bg-slate-900/90 p-2 rounded-[4px] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-sans">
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
                      className="flex-1 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                    />
                    <button type="submit" className="p-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-[4px] cursor-pointer active:scale-95">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
