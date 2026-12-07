"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { ShogiBoard } from "../_components/ShogiBoard";
import { ShogiBoardState, ShogiColor, ShogiMove, getSideLabel } from "../_lib/shogiEngine";
import { User, Play, Award, Globe, Users, Copy, Send, Check, Eye } from "lucide-react";

interface GamePlayer {
  username: string;
  color: ShogiColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: ShogiColor | null;
  winner: ShogiColor | null;
  board_state: ShogiBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ detail?: string }>(err)) {
    return err.response?.data?.detail || err.message || fallback;
  }
  return fallback;
}

export default function ShogiOnline() {
  const { setNavbarConfig } = useTheme();
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<ShogiColor>("SENTE");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [isLobbyCreator, setIsLobbyCreator] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [showKanji, setShowKanji] = useState(false);

  const [gameId, setGameId] = useState("");
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const pendingWsMessagesRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);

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
        backLabel: "Leave Room",
        onBackClick: handleLeaveGame,
        backHref: null,
      });
    } else {
      setNavbarConfig({
        backHref: "/shogi",
        backLabel: "Back to Shogi Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/shogi",
        backLabel: "Back to Shogi Lobby",
        onBackClick: null,
      });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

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

  useEffect(() => {
    if (!isJoined || !gameId || onlineGame?.status !== "waiting") return;
    let cancelled = false;
    const pollLobby = async () => {
      try {
        const res = await api.get(`games/${gameId}`);
        if (!cancelled && res.data) {
          setOnlineGame(res.data);
        }
      } catch {
        // Ignore transient poll errors while waiting
      }
    };
    const interval = setInterval(pollLobby, 2500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isJoined, gameId, onlineGame?.status]);

  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];

    const wsUrl = getWsUrl(`/shogi/${gId}/ws?username=${encodeURIComponent(uName)}`);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    intentionalLeaveRef.current = false;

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
        setChatMessages((prev) => [
          ...prev,
          { type: "move", username: data.username, color: data.color, message: data.message },
        ]);
      } else if (data.type === "chat") {
        setChatMessages((prev) => [
          ...prev,
          { type: "chat", username: data.username, color: data.color, message: data.message },
        ]);
      } else if (data.type === "system") {
        setChatMessages((prev) => [...prev, { type: "system", message: data.message }]);
      } else if (data.type === "error") {
        setErrorMsg(data.message);
        setTimeout(() => setErrorMsg(""), 4000);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      pendingWsMessagesRef.current = [];
      if (intentionalLeaveRef.current) {
        setIsJoined(false);
        setOnlineGame(null);
      } else {
        setErrorMsg("Connection lost. Attempting to stay synced...");
        setTimeout(() => setErrorMsg(""), 4000);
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

    const uName = username.trim() || "Host";
    setUsername(uName);
    const myCol: ShogiColor = color === "GOTE" ? "GOTE" : "SENTE";

    try {
      const res = await api.post("shogi/createLobby", {
        username: uName,
        color: myCol,
        difficulty: "medium",
      });
      const lobby = res.data;
      setGameId(lobby.id);
      setOnlineGame(lobby);
      setIsLobbyCreator(true);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(lobby.id, uName);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Failed to create Shogi room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const uName = username.trim() || "Guest";
    const code = roomCodeInput.trim().toLowerCase();
    if (!code) {
      setErrorMsg("Please enter a room code");
      return;
    }

    setIsSubmitting(true);
    setUsername(uName);

    try {
      const res = await api.post(`shogi/${code}/joinLobby`, {
        username: uName,
        color: "AUTO",
      });
      const lobby = res.data;
      setGameId(lobby.id);
      setOnlineGame(lobby);
      setIsLobbyCreator(false);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(lobby.id, uName);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Failed to join room. Verify code or username."));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartGame = async () => {
    if (!gameId || isStartingMatch) return;
    setIsStartingMatch(true);
    try {
      const res = await api.post(`shogi/${gameId}/start`);
      setOnlineGame(res.data);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Failed to start match"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleMove = (move: ShogiMove) => {
    if (!onlineGame) return;
    sendWsPayload({
      action: "move_shogi",
      from_pos: move.from_pos,
      to_pos: move.to_pos,
      promote: move.promote,
      drop_piece: move.drop_piece,
    });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsRef.current || !chatInput.trim()) return;
    sendWsPayload({
      action: "chat",
      message: chatInput.trim(),
    });
    setChatInput("");
  };

  const copyRoomCode = async () => {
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
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Clipboard may be restricted on insecure origins
    }
  };

  const myPlayer = onlineGame?.players.find((p) => p.username === username);
  const opponentPlayer = onlineGame?.players.find((p) => p.username !== username);
  const isMyTurn =
    Boolean(onlineGame) &&
    onlineGame?.status === "playing" &&
    onlineGame?.current_turn === myPlayer?.color;

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-5 md:px-6 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {errorMsg && (
        <div className="fixed bottom-6 left-6 z-50 bg-red-600 text-white font-semibold py-3 px-5 rounded-[4px] border border-red-400/40 shadow-xl flex items-center gap-2 text-sm">
          <span>{errorMsg}</span>
        </div>
      )}

      {!isJoined ? (
        <div className="w-full max-w-3xl bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-8 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-6 pb-5 border-b border-slate-200 dark:border-cyan-500/20">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-[5px] bg-gradient-to-b from-rose-500 to-amber-600 text-white border border-rose-300/40 shadow-[0_4px_0_#9f1239,0_12px_24px_-4px_rgba(244,63,94,0.4)] mb-1">
              <Globe className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Online Shogi</h1>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">
              Real-Time // Multiplayer Lobbies
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {/* Host Room */}
            <div className="space-y-4 md:pr-6 border-b md:border-b-0 md:border-r border-slate-200 dark:border-cyan-500/20 pb-6 md:pb-0 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 tracking-widest">
                  Host Game
                </span>
                <h2 className="text-xl font-black text-slate-900 dark:text-cyan-50">Create a Room</h2>
              </div>

              <form onSubmit={handleCreateRoom} className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                      Username
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-amber-500" />
                      <input
                        type="text"
                        required
                        placeholder="Host Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                      Choose Side
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setColor("SENTE")}
                        className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                          color === "SENTE"
                            ? "bg-gradient-to-b from-amber-500 to-orange-600 text-white border-amber-300/40 btn-3d"
                            : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-amber-500/50"
                        }`}
                      >
                        Black (First)
                      </button>
                      <button
                        type="button"
                        onClick={() => setColor("GOTE")}
                        className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                          color === "GOTE"
                            ? "bg-gradient-to-b from-rose-500 to-red-700 text-white border-rose-300/40 btn-3d"
                            : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-rose-500/50"
                        }`}
                      >
                        White (Second)
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-amber-300/40 btn-3d transition-all"
                >
                  <Play className="w-4 h-4 fill-current" /> {isSubmitting ? "Creating..." : "Host Match"}
                </button>
              </form>
            </div>

            {/* Join Room */}
            <div className="space-y-4 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 tracking-widest">
                  Join Friend
                </span>
                <h2 className="text-xl font-black text-slate-900 dark:text-cyan-50">Join a Room</h2>
              </div>

              <form onSubmit={handleJoinRoom} className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                      Username
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-rose-500" />
                      <input
                        type="text"
                        required
                        placeholder="Guest Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-rose-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                      Room Code (8 Chars)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={8}
                      placeholder="e.g. a1b2c3d4"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono font-bold tracking-widest outline-none focus:ring-2 focus:ring-rose-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset placeholder:tracking-normal placeholder:font-normal"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-rose-300/40 btn-3d transition-all"
                >
                  <Globe className="w-4 h-4" /> {isSubmitting ? "Joining..." : "Join Match"}
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : onlineGame ? (
        <div className="w-full max-w-6xl mx-auto z-10 flex flex-col lg:flex-row gap-6 items-stretch justify-center">
          <div className="flex-1 flex flex-col items-center justify-center">
            {onlineGame.status === "waiting" ? (
              <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 text-center surface-3d space-y-5">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-mono text-[10px] font-bold rounded-[3px] uppercase tracking-widest animate-pulse">
                    Lobby Waiting
                  </span>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Room Lobby</h2>
                </div>

                <div className="p-4 bg-slate-100 dark:bg-[#040914] rounded-[4px] border border-slate-300 dark:border-cyan-500/25 surface-3d-inset flex flex-col items-center gap-2">
                  <p className="font-mono text-[10px] text-slate-500 dark:text-cyan-400/80 font-bold uppercase tracking-widest">
                    Share Room Code
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-2xl font-black tracking-widest text-amber-600 dark:text-amber-300 select-all">
                      {gameId}
                    </span>
                    <button
                      onClick={copyRoomCode}
                      className="p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-cyan-500/30 rounded-[4px] btn-3d transition-all cursor-pointer"
                    >
                      {copiedText ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-slate-600 dark:text-cyan-200" />}
                    </button>
                  </div>
                  {copiedText && (
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                      Copied code to clipboard!
                    </span>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest text-left flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-amber-500" /> Players ({onlineGame.players.length}/2)
                  </h4>
                  <div className="space-y-2">
                    {onlineGame.players.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center px-3.5 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20 rounded-[4px]"
                      >
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{p.username}</span>
                        <span
                          className={`font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded-[3px] border ${
                            p.color === "SENTE"
                              ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                              : "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {getSideLabel(p.color)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {isLobbyCreator ? (
                  <button
                    onClick={handleStartGame}
                    disabled={onlineGame.players.length < 2 || isStartingMatch}
                    className="w-full bg-gradient-to-r from-amber-500 to-rose-600 hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-amber-300/40 btn-3d transition-all disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <Play className="w-4 h-4 fill-current" /> {isStartingMatch ? "Starting..." : "Start Match"}
                  </button>
                ) : (
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    Waiting for host to start the match...
                  </p>
                )}
              </div>
            ) : (
              <div className="w-full bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 sm:p-5 surface-3d space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/15 border border-amber-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                      SHOGI // ONLINE
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      vs <strong className="text-slate-800 dark:text-cyan-200">{opponentPlayer?.username || "Opponent"}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowKanji((v) => !v)}
                      className="px-2.5 py-1 rounded-[4px] border border-slate-300 dark:border-cyan-500/25 bg-slate-100 dark:bg-[#040914] font-mono text-[10px] font-bold uppercase text-slate-600 dark:text-cyan-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" /> {showKanji ? "Kanji" : "English"}
                    </button>
                    {onlineGame.status === "finished" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-amber-500/15 border border-amber-500/40 font-mono text-xs font-black text-amber-700 dark:text-amber-300">
                        <Award className="w-3.5 h-3.5 text-amber-500" />
                        {onlineGame.winner === myPlayer?.color ? "You Won!" : "You Lost!"}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-[4px] bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25">
                        {isMyTurn ? "YOUR TURN" : "OPPONENT TURN"}
                        {onlineGame.board_state.in_check ? " • CHECK!" : ""}
                      </span>
                    )}
                  </div>
                </div>

                <ShogiBoard
                  boardState={onlineGame.board_state}
                  currentTurn={onlineGame.current_turn}
                  perspective={myPlayer?.color === "GOTE" ? "GOTE" : "SENTE"}
                  canInteract={isMyTurn}
                  showKanji={showKanji}
                  onMove={handleMove}
                />
              </div>
            )}
          </div>

          {/* Right Column: Room Chat & Move Feed */}
          <div className="w-full lg:w-80 min-h-96 max-h-[640px] flex flex-col bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d">
            <h3 className="font-mono text-xs font-black tracking-widest uppercase text-slate-500 dark:text-cyan-400/80 border-b border-slate-200 dark:border-cyan-500/20 pb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-500" /> Room Feed
              </span>
              <span className="text-[10px] text-amber-600 dark:text-amber-300 select-all">{gameId}</span>
            </h3>
            <div ref={feedContainerRef} className="flex-1 overflow-y-auto mt-3 space-y-2 text-xs font-semibold pr-1">
              {chatMessages.length === 0 ? (
                <p className="text-slate-400 dark:text-slate-500 italic">Welcome to the Shogi room feed.</p>
              ) : (
                chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-[4px] border break-words ${
                      msg.type === "move"
                        ? "bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-500/20 font-mono text-[11px]"
                        : msg.type === "system"
                          ? "bg-slate-100 dark:bg-[#040914] border-slate-200 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                          : "bg-rose-500/10 text-rose-700 dark:text-rose-200 border-rose-500/20"
                    }`}
                  >
                    {msg.type === "chat" && <strong>{msg.username}: </strong>}
                    {msg.message}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="Send a chat message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-3 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-xs font-mono outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
              />
              <button
                type="submit"
                className="px-3 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-[4px] border border-amber-300/40 btn-3d transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
