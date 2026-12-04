"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import axios from "axios";
import api from "@/lib/axios";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { 
  ArrowLeft, Play, LogOut, Award, Globe, Users, Copy, Send, Check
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

export default function TicTacToeOnline() {
  const { setNavbarConfig } = useTheme();

  // Room config / Join states
  const [username, setUsername] = useState("");
  const [color, setColor] = useState("X"); // X or O
  const [roomCodeInput, setRoomCodeInput] = useState("");
  
  const [isLobbyCreator, setIsLobbyCreator] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Gameplay State
  const [gameId, setGameId] = useState("");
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
    setIsLobbyCreator(false);
    setOnlineGame(null);
    setChatMessages([]);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({
        backLabel: "Leave Room",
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

  // WebSocket Connection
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

  const createLobby = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const uName = username.trim() || "Host";
    setUsername(uName);
    const myCol = color === "O" ? "O" : "X";

    try {
      const createRes = await api.post(`tic-tac-toe/createLobby`, {
        username: uName,
        color: myCol,
        game_type: "tic-tac-toe"
      });
      const lobby = createRes.data;
      setGameId(lobby.id);
      setOnlineGame(lobby);
      setIsLobbyCreator(true);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(lobby.id, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to create room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const joinLobby = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const uName = username.trim() || "Player";
    const code = roomCodeInput.trim().toLowerCase();

    if (!code) {
      setErrorMsg("Please enter a room code");
      setTimeout(() => setErrorMsg(""), 4000);
      return;
    }

    setIsSubmitting(true);
    setUsername(uName);

    try {
      let joinCol = color === "O" ? "O" : "X";
      let joinRes;
      try {
        joinRes = await api.post(`tic-tac-toe/${code}/joinLobby`, {
          username: uName,
          color: joinCol
        });
      } catch (joinErr) {
        const detail = axios.isAxiosError<{ detail?: string }>(joinErr)
          ? joinErr.response?.data?.detail
          : "";
        if (detail?.includes("Color") && detail.includes("already taken")) {
          joinCol = joinCol === "X" ? "O" : "X";
          joinRes = await api.post(`tic-tac-toe/${code}/joinLobby`, {
            username: uName,
            color: joinCol
          });
        } else {
          throw joinErr;
        }
      }

      const lobby = joinRes.data;
      setGameId(lobby.id);
      setOnlineGame(lobby);
      setIsLobbyCreator(false);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(lobby.id, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to join room. Verify code or username."));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartGame = async () => {
    if (!gameId) return;
    try {
      const startRes = await api.post(`tic-tac-toe/${gameId}/start`);
      setOnlineGame(startRes.data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to start game"));
      setTimeout(() => setErrorMsg(""), 4000);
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

  const copyRoomCode = () => {
    if (typeof navigator !== "undefined" && gameId) {
      navigator.clipboard.writeText(gameId);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  // Find self and opponent player info
  const myPlayer = onlineGame?.players.find(p => p.username === username);
  const opponentPlayer = onlineGame?.players.find(p => p.username !== username);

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
        <div className="w-full max-w-2xl space-y-4 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d">
            {/* Create Room Box */}
            <div className="space-y-4 pr-0 md:pr-6 border-b md:border-b-0 md:border-r border-slate-200 dark:border-cyan-500/20 pb-6 md:pb-0">
              <div className="text-center md:text-left space-y-1 mb-3">
                <span className="font-mono text-[10px] font-bold uppercase text-violet-600 dark:text-violet-400 tracking-widest">Host Game</span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Create a Room</h2>
              </div>
              <form onSubmit={createLobby} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    placeholder="Host Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-violet-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">Choose Mark</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setColor("X")}
                      className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                        color === "X" 
                          ? "bg-violet-600 text-white border-white/40 btn-3d" 
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-violet-500/50"
                      }`}
                    >
                      X
                    </button>
                    <button
                      type="button"
                      onClick={() => setColor("O")}
                      className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                        color === "O" 
                          ? "bg-purple-600 text-white border-white/40 btn-3d" 
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-400 hover:border-purple-500/50"
                      }`}
                    >
                      O
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:opacity-95 disabled:opacity-60 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" /> Host Match
                </button>
              </form>
            </div>

            {/* Join Room Box */}
            <div className="space-y-4">
              <div className="text-center md:text-left space-y-1 mb-3">
                <span className="font-mono text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400 tracking-widest">Join Friend</span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Join a Room</h2>
              </div>
              <form onSubmit={joinLobby} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    placeholder="Guest Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-purple-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">Room Code (8 Chars)</label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    placeholder="e.g. a1b2c3d4"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono font-bold tracking-widest outline-none focus:ring-2 focus:ring-purple-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset placeholder:tracking-normal placeholder:font-normal"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 disabled:opacity-60 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
                >
                  <Globe className="w-4 h-4" /> Join Match
                </button>
              </form>
            </div>
          </div>

          <div className="text-center">
            <Link href="/tic-tac-toe" className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-500 hover:text-slate-800 dark:hover:text-cyan-200 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Tic-Tac-Toe Lobby
            </Link>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-6 items-stretch relative z-10">
          {/* Left Column: Waiting Lobby OR Active Board */}
          <div className="flex flex-col items-center justify-center gap-3">
            {onlineGame?.status === "waiting" ? (
              <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 text-center surface-3d space-y-5">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-violet-500/15 border border-violet-500/30 text-violet-600 dark:text-violet-300 font-mono text-[10px] font-bold rounded-[3px] uppercase tracking-widest">
                    Lobby Waiting
                  </span>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Room Lobby</h2>
                </div>

                <div className="p-4 bg-slate-100 dark:bg-[#040914] rounded-[4px] border border-slate-300 dark:border-cyan-500/25 surface-3d-inset flex flex-col items-center gap-2">
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">Share Room Code</p>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-2xl font-black tracking-widest text-violet-600 dark:text-violet-400 select-all">{gameId}</span>
                    <button
                      type="button"
                      onClick={copyRoomCode}
                      className="p-2 bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] active:scale-90 transition-all cursor-pointer"
                    >
                      {copiedText ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  {copiedText && <span className="font-mono text-[10px] text-emerald-500 font-bold">Copied code to clipboard!</span>}
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-mono text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider text-left flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-violet-500" /> Players ({onlineGame.players.length}/2)
                  </h4>
                  <div className="space-y-2">
                    {onlineGame.players.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center px-3.5 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-slate-800 rounded-[4px]">
                        <span className="text-sm font-bold text-slate-900 dark:text-cyan-50">{p.username}</span>
                        <span className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded-[3px] border ${
                          p.color === "X" 
                            ? "bg-violet-500/15 border-violet-500/30 text-violet-600 dark:text-violet-300" 
                            : "bg-purple-500/15 border-purple-500/30 text-purple-600 dark:text-purple-300"
                        }`}>{p.color}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleLeaveGame}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                  >
                    Leave
                  </button>
                  {isLobbyCreator && (
                    <button
                      onClick={handleStartGame}
                      disabled={onlineGame.players.length < 2}
                      className="flex-[2] bg-gradient-to-r from-violet-600 to-purple-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <Play className="w-4 h-4 fill-current" /> Start Match
                    </button>
                  )}
                </div>
                {!isLobbyCreator && (
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 italic">Waiting for host to start the match...</p>
                )}
              </div>
            ) : (
              <>
                {/* Compact Top HUD */}
                <div className="w-full max-w-[min(460px,calc(100vh-190px))] bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[5px] px-4 py-2.5 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
                  <span className="px-2 py-0.5 rounded-[3px] bg-violet-500/15 border border-violet-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-violet-700 dark:text-violet-300">
                    TTT // {gameId}
                  </span>
                  {onlineGame?.status === "finished" ? (
                    <div className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      {onlineGame.winner === "DRAW"
                        ? "DRAW!"
                        : onlineGame.winner === myPlayer?.color
                          ? "YOU WON!"
                          : "OPPONENT WON!"}
                    </div>
                  ) : (
                    <div className="font-mono text-xs font-bold flex items-center gap-2">
                      {onlineGame?.current_turn === myPlayer?.color ? (
                        <>
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500" />
                          </span>
                          <span className="text-violet-600 dark:text-violet-400">YOUR TURN ({myPlayer?.color})</span>
                        </>
                      ) : (
                        <>
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-500" />
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">OPPONENT TURN</span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Board Grid */}
                <div className="relative w-full max-w-[min(460px,calc(100vh-190px))] aspect-square bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d backdrop-blur-xl flex items-center justify-center">
                  <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-3">
                    {onlineGame?.board_state.board.map((cell, idx) => {
                      const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === myPlayer?.color;
                      const isWinning = winningLine?.includes(idx);
                      return (
                        <button
                          key={idx}
                          onClick={() => handleCellClick(idx)}
                          disabled={!!cell || onlineGame.status === "finished" || !isMyTurn}
                          className={`w-full h-full rounded-[5px] border transition-all relative flex items-center justify-center text-4xl font-extrabold focus:outline-none cursor-pointer active:scale-95
                            ${cell === null ? "bg-slate-100/80 dark:bg-[#040914] border-slate-300 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-900/80" : ""}
                            ${cell === "X" ? "border-violet-500/30 text-violet-500 bg-violet-500/10" : ""}
                            ${cell === "O" ? "border-purple-500/30 text-purple-500 bg-purple-500/10" : ""}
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
                              {myPlayer?.color === "X" ? (
                                <svg className="w-10 h-10 text-violet-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                  <line x1="18" y1="6" x2="6" y2="18" />
                                  <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                              ) : (
                                <svg className="w-9 h-9 text-purple-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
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
              </>
            )}
          </div>

          {/* Right Desktop Command Deck */}
          <div className="flex flex-col gap-4 lg:h-[min(524px,calc(100vh-110px))]">
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl shrink-0 space-y-3">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-200 dark:border-cyan-500/20">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-cyan-300">Players</span>
                <button
                  onClick={handleLeaveGame}
                  className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 rounded-[4px] cursor-pointer transition-colors flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider"
                >
                  <LogOut className="w-3 h-3" /> Leave
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className={`px-3 py-2 rounded-[4px] border ${
                  onlineGame?.current_turn === myPlayer?.color
                    ? "border-violet-500 bg-violet-500/10"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#040914]"
                }`}>
                  <p className="text-xs font-bold text-slate-900 dark:text-cyan-50 truncate">{myPlayer?.username || username}</p>
                  <p className="font-mono text-[11px] font-extrabold text-violet-500">{myPlayer?.color || "-"} (You)</p>
                </div>
                <div className={`px-3 py-2 rounded-[4px] border ${
                  onlineGame?.current_turn === opponentPlayer?.color
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#040914]"
                }`}>
                  <p className="text-xs font-bold text-slate-900 dark:text-cyan-50 truncate">{opponentPlayer?.username || "Waiting..."}</p>
                  <p className="font-mono text-[11px] font-extrabold text-purple-500">{opponentPlayer?.color || "-"}</p>
                </div>
              </div>
            </div>

            {/* Room Feed and Chat */}
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[240px] lg:min-h-0 overflow-hidden">
              <h3 className="font-mono text-xs font-bold tracking-widest uppercase text-slate-600 dark:text-cyan-300 pb-2.5 mb-3 border-b border-slate-200 dark:border-cyan-500/20 flex items-center gap-2 shrink-0">
                <Globe className="w-4 h-4 text-violet-500" /> Room Feed &amp; Chat
              </h3>
              <div ref={feedContainerRef} className="flex-1 overflow-y-auto space-y-2 text-xs font-mono pr-1 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset">
                {chatMessages.length === 0 ? (
                  <p className="text-slate-500 italic text-center py-6">Welcome to the lobby feed.</p>
                ) : (
                  chatMessages.map((msg, i) => (
                    <div 
                      key={i} 
                      className={`p-2 rounded-[4px] border break-words ${
                        msg.type === "move" 
                          ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20" 
                          : msg.type === "system" 
                            ? "bg-white dark:bg-[#081122] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                            : "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20"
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
                  placeholder="Send a chat message..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-xs font-semibold outline-none focus:ring-1 focus:ring-violet-500 transition-all text-slate-900 dark:text-cyan-50"
                />
                <button type="submit" className="p-2 bg-violet-600 hover:bg-violet-700 text-white rounded-[4px] active:scale-95 transition-all cursor-pointer">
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
