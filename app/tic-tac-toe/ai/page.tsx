"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import axios from "axios";
import api from "@/lib/axios";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { 
  User, ArrowLeft, Play, LogOut, Award, Shield, Send, RotateCcw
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
  winner: string | null;
  board_state: {
    board: (string | null)[];
    difficulty: string;
  };
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

const WINNING_COMBOS: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ detail?: string }>(err)) {
    return err.response?.data?.detail || fallback;
  }
  return fallback;
};

export default function TicTacToeAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  // Form input states
  const [username, setUsername] = useState("");
  const [color, setColor] = useState("X"); // X or O
  const [isJoined, setIsJoined] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);

  // Match states
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const pendingWsMessagesRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);

  // Resolve API URLs
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/";
  const httpUrl = apiBaseUrl.endsWith("/") ? apiBaseUrl : `${apiBaseUrl}/`;

  const handleLeaveGame = useCallback(() => {
    intentionalLeaveRef.current = true;
    pendingWsMessagesRef.current = [];
    if (wsRef.current) wsRef.current.close();
    setIsJoined(false);
    setOnlineGame(null);
    setChatMessages([]);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({
        backLabel: "Leave Game",
        onBackClick: handleLeaveGame,
        backHref: null,
      });
    } else {
      setNavbarConfig({
        backHref: "/tic-tac-toe",
        backLabel: "Back to Tic-Tac-Toe Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/tic-tac-toe",
        backLabel: "Back to Tic-Tac-Toe Lobby",
        onBackClick: null,
      });
    };
  }, [isJoined, handleLeaveGame, setNavbarConfig]);

  // Autoscroll feed container without scrolling the outer page
  useEffect(() => {
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTop = feedContainerRef.current.scrollHeight;
    }
  }, [chatMessages]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
    };
  }, []);

  // WS Connect
  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = false;
    pendingWsMessagesRef.current = [];
    if (wsRef.current) wsRef.current.close();

    const wsProto = httpUrl.startsWith("https") ? "wss:" : "ws:";
    const cleanHost = httpUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const wsUrl = `${wsProto}//${cleanHost}/tic-tac-toe/${gId}/ws?username=${encodeURIComponent(uName)}`;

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

  const handlePlayVsComputer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isStartingMatch) return;
    setIsStartingMatch(true);

    const uName = username.trim() || "Player";
    setUsername(uName);
    const myCol = color === "O" ? "O" : "X";
    const botCol = myCol === "X" ? "O" : "X";
    
    try {
      const createRes = await api.post(`tic-tac-toe/createLobby`, {
        username: uName,
        color: myCol,
        game_type: "tic-tac-toe",
        difficulty
      });
      const lobby = createRes.data;
      const gId = lobby.id;
      
      await api.post(`tic-tac-toe/${gId}/add_bot`, {
        username: `Computer (Bot) ${botCol}`,
        color: botCol
      });
      
      const startRes = await api.post(`tic-tac-toe/${gId}/start`);
      
      setOnlineGame(startRes.data);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(gId, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to start bot match"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleCellClick = (position: number) => {
    if (!wsRef.current || !onlineGame) return;
    sendWsPayload({
      action: "place_mark",
      position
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

  // Find opponent player info
  const botPlayer = onlineGame?.players.find(p => p.username.startsWith("Computer (Bot)"));
  const humanPlayer = onlineGame?.players.find(p => !p.username.startsWith("Computer (Bot)"));

  const winningLine = useMemo(() => {
    const board = onlineGame?.board_state?.board;
    if (!board || !onlineGame?.winner || onlineGame.winner === "DRAW") return null;
    for (const combo of WINNING_COMBOS) {
      const [a, b, c] = combo;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return combo;
      }
    }
    return null;
  }, [onlineGame]);

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {errorMsg && (
        <div className="fixed bottom-6 left-6 z-50 bg-red-600 text-white font-semibold py-3 px-5 rounded-[4px] shadow-xl flex items-center gap-2 text-sm">
          <span>{errorMsg}</span>
        </div>
      )}

      {!isJoined ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-indigo-500 to-fuchsia-700 text-white border border-indigo-300/40 shadow-[0_4px_0_#312e81,0_12px_24px_-4px_rgba(99,102,241,0.4)] mb-2">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Play vs. Computer</h2>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Single Player // AI Tic-Tac-Toe</p>
          </div>

          <form onSubmit={handlePlayVsComputer} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-indigo-500" />
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Your Mark</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setColor("X")}
                  className={`py-3 rounded-[4px] border font-mono text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                    color === "X" 
                      ? "bg-indigo-600 text-white border-white/40 btn-3d" 
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-indigo-500/50"
                  }`}
                >
                  X (Plays First)
                </button>
                <button
                  type="button"
                  onClick={() => setColor("O")}
                  className={`py-3 rounded-[4px] border font-mono text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                    color === "O" 
                      ? "bg-fuchsia-600 text-white border-white/40 btn-3d" 
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-fuchsia-500/50"
                  }`}
                >
                  O (Bot First)
                </button>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                      difficulty === diff 
                        ? "bg-gradient-to-r from-indigo-600 to-fuchsia-600 border-white/40 text-white btn-3d" 
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-indigo-500/50"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/tic-tac-toe" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                disabled={isStartingMatch}
                className="flex-[2] bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:opacity-95 disabled:opacity-60 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" /> {isStartingMatch ? "Starting..." : "Play Game"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-6 items-stretch relative z-10">
          {/* Left Column: Board & Status */}
          <div className="flex flex-col items-center justify-center gap-3">
            {/* Compact Top HUD */}
            <div className="w-full max-w-[min(460px,calc(100vh-190px))] bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[5px] px-4 py-2.5 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
              <span className="px-2 py-0.5 rounded-[3px] bg-indigo-500/15 border border-indigo-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">
                TTT // AI ({difficulty})
              </span>
              {onlineGame?.status === "finished" ? (
                <div className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  {onlineGame.winner === "DRAW"
                    ? "DRAW!"
                    : onlineGame.winner === humanPlayer?.color
                      ? "YOU WON!"
                      : "BOT WON!"}
                </div>
              ) : (
                <div className="font-mono text-xs font-bold flex items-center gap-2">
                  {onlineGame?.current_turn === botPlayer?.color ? (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-fuchsia-500" />
                      </span>
                      <span className="text-fuchsia-600 dark:text-fuchsia-400">BOT THINKING...</span>
                    </>
                  ) : (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
                      </span>
                      <span className="text-indigo-600 dark:text-indigo-400">YOUR TURN ({humanPlayer?.color})</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Tic Tac Toe Grid */}
            <div className="relative w-full max-w-[min(460px,calc(100vh-190px))] aspect-square bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d backdrop-blur-xl flex items-center justify-center">
              <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-3">
                {onlineGame?.board_state.board.map((cell, idx) => {
                  const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === humanPlayer?.color;
                  const isWinning = winningLine?.includes(idx);
                  return (
                    <button
                      key={idx}
                      onClick={() => handleCellClick(idx)}
                      disabled={!!cell || onlineGame.status === "finished" || !isMyTurn}
                      className={`w-full h-full rounded-[5px] border transition-all relative flex items-center justify-center text-4xl font-extrabold focus:outline-none cursor-pointer active:scale-95
                        ${cell === null ? "bg-slate-100/80 dark:bg-[#040914] border-slate-300 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-900/80" : ""}
                        ${cell === "X" ? "border-indigo-500/30 text-indigo-500 bg-indigo-500/10" : ""}
                        ${cell === "O" ? "border-fuchsia-500/30 text-fuchsia-500 bg-fuchsia-500/10" : ""}
                        ${isWinning ? "ring-4 ring-amber-500 border-amber-500 shadow-lg shadow-amber-500/25" : ""}
                      `}
                    >
                      {cell === "X" && (
                        <svg className="w-14 h-14 animate-draw" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      )}
                      {cell === "O" && (
                        <svg className="w-12 h-12 animate-draw" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <circle cx="12" cy="12" r="9" />
                        </svg>
                      )}
                      {!cell && isMyTurn && (
                        <div className="opacity-0 hover:opacity-25 absolute inset-0 flex items-center justify-center transition-opacity">
                          {humanPlayer?.color === "X" ? (
                            <svg className="w-10 h-10 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          ) : (
                            <svg className="w-9 h-9 text-fuchsia-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <circle cx="12" cy="12" r="9" />
                            </svg>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Desktop Command Deck */}
          <div className="flex flex-col gap-4 lg:h-[min(524px,calc(100vh-110px))]">
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl shrink-0 space-y-3.5">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-200 dark:border-cyan-500/20">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-cyan-300">Match Roster</span>
                <button
                  onClick={handleLeaveGame}
                  className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 rounded-[4px] cursor-pointer transition-colors flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider"
                >
                  <LogOut className="w-3 h-3" /> Exit
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className={`px-3 py-2 rounded-[4px] border ${
                  onlineGame?.current_turn === humanPlayer?.color
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#040914]"
                }`}>
                  <p className="text-xs font-bold text-slate-900 dark:text-cyan-50 truncate">{humanPlayer?.username}</p>
                  <p className="font-mono text-[11px] font-extrabold text-indigo-500">{humanPlayer?.color} (You)</p>
                </div>
                <div className={`px-3 py-2 rounded-[4px] border ${
                  onlineGame?.current_turn === botPlayer?.color
                    ? "border-fuchsia-500 bg-fuchsia-500/10"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#040914]"
                }`}>
                  <p className="text-xs font-bold text-slate-900 dark:text-cyan-50 truncate">{botPlayer?.username}</p>
                  <p className="font-mono text-[11px] font-extrabold text-fuchsia-500">{botPlayer?.color} (Bot)</p>
                </div>
              </div>

              {onlineGame?.status === "finished" && (
                <button
                  onClick={() => handlePlayVsComputer()}
                  disabled={isStartingMatch}
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:opacity-95 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-[4px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {isStartingMatch ? "Starting..." : "Play Again"}
                </button>
              )}
            </div>

            {/* Game Feed & Chat */}
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[240px] lg:min-h-0 overflow-hidden">
              <h3 className="font-mono text-xs font-bold tracking-widest uppercase text-slate-600 dark:text-cyan-300 pb-2.5 mb-3 border-b border-slate-200 dark:border-cyan-500/20 flex items-center gap-2 shrink-0">
                <Shield className="w-4 h-4 text-indigo-500" /> Game Feed
              </h3>
              <div ref={feedContainerRef} className="flex-1 overflow-y-auto space-y-2 text-xs font-mono pr-1 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset">
                {chatMessages.length === 0 ? (
                  <p className="text-slate-500 italic text-center py-6">Game has started.</p>
                ) : (
                  chatMessages.map((msg, i) => (
                    <div 
                      key={i} 
                      className={`p-2 rounded-[4px] border break-words ${
                        msg.type === "move" 
                          ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20" 
                          : msg.type === "system" 
                            ? "bg-white dark:bg-[#081122] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                            : "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/20"
                      }`}
                    >
                      {msg.type === "chat" && <strong>{msg.username}: </strong>}
                      {msg.message}
                    </div>
                  ))
                )}
              </div>
              
              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="mt-3 flex gap-2 shrink-0">
                <input
                  type="text"
                  placeholder="Send a note..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-xs font-semibold outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-slate-900 dark:text-cyan-50"
                />
                <button type="submit" className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[4px] active:scale-95 transition-all cursor-pointer">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
