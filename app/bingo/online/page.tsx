"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { Play, Award, Globe, Users, Copy, Send, Check, User } from "lucide-react";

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
    boards: Record<string, number[]>; // "BLUE" | "RED" -> 25 numbers
    crossed: number[];
    difficulty: string;
    player_lines: Record<string, number>;
  };
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ detail?: string }>(err)) {
    return err.response?.data?.detail || fallback;
  }
  return fallback;
};

export default function BingoOnline() {
  const { setNavbarConfig } = useTheme();

  // Room config / Join states
  const [username, setUsername] = useState("");
  const [color, setColor] = useState("BLUE"); // BLUE or RED
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [isLobbyCreator, setIsLobbyCreator] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);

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

  // Poll lobby while waiting so host and guest never miss joins or match start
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

  // WebSocket Connection
  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];

    const wsUrl = getWsUrl(`/games/${gId}/ws?username=${encodeURIComponent(uName)}`);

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
    const myCol = color === "RED" ? "RED" : "BLUE";

    try {
      const createRes = await api.post(`games/create`, {
        username: uName,
        color: myCol,
        game_type: "bingo"
      });
      const lobby = createRes.data;
      setGameId(lobby.id);
      setOnlineGame(lobby);
      setIsLobbyCreator(true);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(lobby.id, uName);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Failed to create room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const uName = username.trim() || "Player";
    const code = roomCodeInput.trim().toLowerCase();

    if (!code) {
      setErrorMsg("Please enter a room code");
      return;
    }

    setIsSubmitting(true);
    setUsername(uName);

    try {
      let joinCol = color === "RED" ? "RED" : "BLUE";
      let joinRes;
      try {
        joinRes = await api.post(`games/${code}/join`, {
          username: uName,
          color: joinCol
        });
      } catch (joinErr: unknown) {
        const detail = axios.isAxiosError<{ detail?: string }>(joinErr)
          ? joinErr.response?.data?.detail
          : "";
        if (detail?.includes("Color") && detail.includes("already taken")) {
          joinCol = joinCol === "BLUE" ? "RED" : "BLUE";
          joinRes = await api.post(`games/${code}/join`, {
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
      const startRes = await api.post(`games/${gameId}/start`);
      setOnlineGame(startRes.data);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Failed to start game"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleNumberSelect = (num: number) => {
    if (!wsRef.current || !onlineGame) return;
    sendWsPayload({
      action: "choose_number",
      number: num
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

  const handleLeaveGame = useCallback(() => {
    intentionalLeaveRef.current = true;
    pendingWsMessagesRef.current = [];
    if (wsRef.current) wsRef.current.close();
    setIsJoined(false);
    setIsLobbyCreator(false);
    setOnlineGame(null);
    setGameId("");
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
        backHref: "/bingo",
        backLabel: "Back to Bingo Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/bingo",
        backLabel: "Back to Bingo Lobby",
        onBackClick: null,
      });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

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

  // Find players
  const myPlayer = onlineGame?.players.find(p => p.username === username);
  const opponentPlayer = onlineGame?.players.find(p => p.username !== username);

  const myBoard = myPlayer ? onlineGame?.board_state?.boards?.[myPlayer.color] || [] : [];
  const opponentBoard = opponentPlayer ? onlineGame?.board_state?.boards?.[opponentPlayer.color] || [] : [];
  const crossed = onlineGame?.board_state?.crossed || [];
  const myLines = myPlayer ? onlineGame?.board_state?.player_lines?.[myPlayer.color] || 0 : 0;
  const opponentLines = opponentPlayer ? onlineGame?.board_state?.player_lines?.[opponentPlayer.color] || 0 : 0;

  const getBingoLetters = (linesCount: number) => {
    const letters = ["B", "I", "N", "G", "O"];
    return (
      <div className="flex gap-1.5 justify-center my-2.5">
        {letters.map((l, i) => {
          const isActive = linesCount > i;
          return (
            <span
              key={i}
              className={`w-8 h-8 rounded-[4px] flex items-center justify-center font-mono text-xs font-black transition-all border duration-300
                ${isActive
                  ? "bg-amber-500 border-amber-300 text-slate-950 shadow-[0_3px_0_#b45309,0_8px_16px_-4px_rgba(245,158,11,0.45)] scale-105"
                  : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-400 dark:text-slate-600 surface-3d-inset"
                }
              `}
            >
              {l}
            </span>
          );
        })}
      </div>
    );
  };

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
        /* Lobby Configuration Form */
        <div className="w-full max-w-3xl bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-8 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-6 pb-5 border-b border-slate-200 dark:border-cyan-500/20">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-[5px] bg-gradient-to-b from-blue-500 to-purple-700 text-white border border-blue-300/40 shadow-[0_4px_0_#312e81,0_12px_24px_-4px_rgba(59,130,246,0.4)] mb-1">
              <Globe className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Online Bingo</h1>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Real-Time // Multiplayer Lobbies</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {/* Create Room Box */}
            <div className="space-y-4 md:pr-6 border-b md:border-b-0 md:border-r border-slate-200 dark:border-cyan-500/20 pb-6 md:pb-0 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-blue-600 dark:text-cyan-400 tracking-widest">Host Game</span>
                <h2 className="text-xl font-black text-slate-900 dark:text-cyan-50">Create a Room</h2>
              </div>
              <form onSubmit={handleCreateRoom} className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-blue-500" />
                      <input
                        type="text"
                        required
                        placeholder="Host Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Choose Color</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setColor("BLUE")}
                        className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${color === "BLUE"
                          ? "bg-gradient-to-b from-blue-500 to-blue-700 text-white border-blue-300/40 btn-3d"
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-blue-500/50"
                          }`}
                      >
                        Blue
                      </button>
                      <button
                        type="button"
                        onClick={() => setColor("RED")}
                        className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${color === "RED"
                          ? "bg-gradient-to-b from-rose-500 to-red-700 text-white border-rose-300/40 btn-3d"
                          : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-red-500/50"
                          }`}
                      >
                        Red
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-blue-300/40 btn-3d transition-all"
                >
                  <Play className="w-4 h-4 fill-current" /> {isSubmitting ? "Creating..." : "Host Match"}
                </button>
              </form>
            </div>

            {/* Join Room Box */}
            <div className="space-y-4 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400 tracking-widest">Join Friend</span>
                <h2 className="text-xl font-black text-slate-900 dark:text-cyan-50">Join a Room</h2>
              </div>
              <form onSubmit={handleJoinRoom} className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-purple-500" />
                      <input
                        type="text"
                        required
                        placeholder="Guest Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-purple-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Room Code (8 Chars)</label>
                    <input
                      type="text"
                      required
                      maxLength={8}
                      placeholder="e.g. a1b2c3d4"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono font-bold tracking-widest outline-none focus:ring-2 focus:ring-purple-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset placeholder:tracking-normal placeholder:font-normal"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-purple-300/40 btn-3d transition-all"
                >
                  <Globe className="w-4 h-4" /> {isSubmitting ? "Joining..." : "Join Match"}
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : onlineGame ? (
        /* Main Room Layout */
        <div className="w-full max-w-6xl mx-auto z-10 flex flex-col lg:flex-row gap-6 items-stretch justify-center">
          <div className="flex-1 flex flex-col items-center justify-center">
            {onlineGame?.status === "waiting" ? (
              /* Waiting Lobby Screen */
              <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 text-center surface-3d space-y-5">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-blue-500/15 border border-blue-500/30 text-blue-700 dark:text-cyan-300 font-mono text-[10px] font-bold rounded-[3px] uppercase tracking-widest animate-pulse">
                    Lobby Waiting
                  </span>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Room Lobby</h2>
                </div>

                <div className="p-4 bg-slate-100 dark:bg-[#040914] rounded-[4px] border border-slate-300 dark:border-cyan-500/25 surface-3d-inset flex flex-col items-center gap-2">
                  <p className="font-mono text-[10px] text-slate-500 dark:text-cyan-400/80 font-bold uppercase tracking-widest">Share Room Code</p>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-2xl font-black tracking-widest text-blue-600 dark:text-cyan-300 select-all">{gameId}</span>
                    <button
                      onClick={copyRoomCode}
                      className="p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-cyan-500/30 rounded-[4px] btn-3d transition-all cursor-pointer"
                    >
                      {copiedText ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-slate-600 dark:text-cyan-200" />}
                    </button>
                  </div>
                  {copiedText && <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">Copied code to clipboard!</span>}
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest text-left flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-500" /> Players ({onlineGame.players.length}/2)
                  </h4>
                  <div className="space-y-2">
                    {onlineGame.players.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center px-3.5 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20 rounded-[4px]">
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{p.username}</span>
                        <span className={`font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded-[3px] border ${p.color === "BLUE"
                          ? "bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400"
                          : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
                          }`}>{p.color}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {isLobbyCreator ? (
                  <button
                    onClick={handleStartGame}
                    disabled={onlineGame.players.length < 2 || isStartingMatch}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-blue-300/40 btn-3d transition-all disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <Play className="w-4 h-4 fill-current" /> {isStartingMatch ? "Starting..." : "Start Match"}
                  </button>
                ) : (
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">Waiting for host to start the match...</p>
                )}
              </div>
            ) : (
              /* Active Game Screen */
              <div className="w-full flex flex-col xl:flex-row gap-5 items-stretch justify-center">
                {/* Left: Player Board */}
                <div className="flex-1 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d flex flex-col justify-between items-center text-center">
                  <div>
                    <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-1">
                      Your Board
                    </span>
                    <h3 className={`text-lg font-black truncate max-w-48 ${myPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}>
                      {myPlayer?.username} (You)
                    </h3>
                    {getBingoLetters(myLines)}
                  </div>

                  {/* Grid 5x5 */}
                  <div className="w-full max-w-xs aspect-square grid grid-cols-5 gap-1.5 my-4">
                    {myBoard.map((num, idx) => {
                      const isCrossed = crossed.includes(num);
                      const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === myPlayer?.color;
                      return (
                        <button
                          key={idx}
                          onClick={() => handleNumberSelect(num)}
                          disabled={isCrossed || onlineGame.status === "finished" || !isMyTurn}
                          className={`w-full aspect-square rounded-[4px] border flex items-center justify-center font-mono text-sm font-black transition-all duration-200 active:scale-95
                            ${isCrossed
                              ? myPlayer?.color === "BLUE"
                                ? "bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 line-through decoration-blue-500 decoration-2"
                                : "bg-red-500/15 border-red-500/50 text-red-600 dark:text-red-400 line-through decoration-red-500 decoration-2"
                              : isMyTurn
                                ? "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/25 hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer surface-3d-inset"
                                : "bg-slate-100/60 dark:bg-[#040914]/50 border-slate-200 dark:border-cyan-500/15 opacity-70 cursor-not-allowed"
                            }
                          `}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>

                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Completed: <strong className={myPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}>{myLines}</strong> / 5
                  </div>
                </div>

                {/* Middle Control status */}
                <div className="xl:w-56 flex flex-col justify-center items-center gap-3">
                  <div className="w-full bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d text-center space-y-3">
                    {onlineGame.status === "finished" ? (
                      <div className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-xs font-black text-amber-700 dark:text-amber-300">
                        <Award className="w-4 h-4 text-amber-500" />
                        <span>
                          {onlineGame.winner === "DRAW" ? "It's a Draw!" : `${onlineGame.winner === myPlayer?.color ? "You Won!" : "You Lost!"}`}
                        </span>
                      </div>
                    ) : (
                      <div className="font-mono text-xs font-bold flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] surface-3d-inset">
                        {onlineGame.current_turn === myPlayer?.color ? (
                          <>
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                            </span>
                            <span className="text-blue-600 dark:text-cyan-300 uppercase">Your Turn</span>
                          </>
                        ) : (
                          <>
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-500"></span>
                            </span>
                            <span className="text-slate-600 dark:text-slate-400 uppercase">Opponent Turn</span>
                          </>
                        )}
                      </div>
                    )}

                    {/* Room code display */}
                    <div className="px-3 py-2 bg-slate-100 dark:bg-[#040914] rounded-[4px] border border-slate-200 dark:border-cyan-500/20 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      Room: <strong className="text-blue-600 dark:text-cyan-300 font-extrabold select-all">{gameId}</strong>
                    </div>
                  </div>
                </div>

                {/* Right: Opponent Hidden Board Grid (Hides numbers, shows cross progress) */}
                <div className="flex-1 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d flex flex-col justify-between items-center text-center">
                  <div>
                    <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-1">
                      Opponent Board
                    </span>
                    <h3 className={`text-lg font-black truncate max-w-48 ${opponentPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}>
                      {opponentPlayer?.username || "Opponent"}
                    </h3>
                    {getBingoLetters(opponentLines)}
                  </div>

                  {/* Grid 5x5 containing ? marks */}
                  <div className="w-full max-w-xs aspect-square grid grid-cols-5 gap-1.5 my-4">
                    {opponentBoard.map((num, idx) => {
                      const isCrossed = crossed.includes(num);
                      return (
                        <div
                          key={idx}
                          className={`w-full aspect-square rounded-[4px] border flex items-center justify-center font-mono text-xs font-bold select-none
                            ${isCrossed
                              ? opponentPlayer?.color === "BLUE"
                                ? "bg-blue-500/15 border-blue-500/40 text-blue-600/80 dark:text-blue-400/80 font-black"
                                : "bg-red-500/15 border-red-500/40 text-red-600/80 dark:text-red-400/80 font-black"
                              : "bg-slate-100/70 dark:bg-[#040914]/70 border-slate-200 dark:border-cyan-500/15 text-slate-400 dark:text-slate-600"
                            }
                          `}
                        >
                          {isCrossed ? "✓" : "?"}
                        </div>
                      );
                    })}
                  </div>

                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Completed: <strong className={opponentPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}>{opponentLines}</strong> / 5
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Chat Room / Game Logs */}
          <div className="w-full lg:w-80 min-h-96 max-h-[540px] flex flex-col bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d">
            <h3 className="font-mono text-xs font-black tracking-widest uppercase text-slate-500 dark:text-cyan-400/80 border-b border-slate-200 dark:border-cyan-500/20 pb-3 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-500" /> Room Feed
            </h3>
            <div ref={feedContainerRef} className="flex-1 overflow-y-auto mt-3 space-y-2 text-xs font-semibold pr-1">
              {chatMessages.length === 0 ? (
                <p className="text-slate-400 dark:text-slate-500 italic">Welcome to the lobby feed.</p>
              ) : (
                chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-[4px] border break-words
                      ${msg.type === "move"
                        ? "bg-blue-500/10 text-blue-700 dark:text-cyan-200 border-blue-500/20"
                        : msg.type === "system"
                          ? "bg-slate-100 dark:bg-[#040914] border-slate-200 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                          : "bg-purple-500/10 text-purple-700 dark:text-purple-200 border-purple-500/20"
                      }
                    `}
                  >
                    {msg.type === "chat" && <strong>{msg.username}: </strong>}
                    {msg.message}
                  </div>
                ))
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="Send a chat message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-3 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-xs font-mono outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
              />
              <button type="submit" className="px-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-[4px] border border-blue-300/40 btn-3d transition-all cursor-pointer">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
