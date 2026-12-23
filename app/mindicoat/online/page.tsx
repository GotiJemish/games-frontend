"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { MindiCoatBoard } from "../_components/MindiCoatBoard";
import {
  MINDI_SEATS,
  MINDI_SEAT_META,
  MindiBoardState,
  MindiSeat,
} from "../_lib/mindiEngine";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Globe,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  User,
} from "lucide-react";

interface GamePlayer {
  username: string;
  color: MindiSeat;
}

interface GameState {
  id: string;
  status: string;
  current_turn: MindiSeat | null;
  winner: string | null;
  board_state: MindiBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function MindiCoatOnline() {
  const { setNavbarConfig } = useTheme();
  const [actionType, setActionType] = useState<"select" | "create" | "join">("select");
  const [username, setUsername] = useState("");
  const [seat, setSeat] = useState<MindiSeat>("SOUTH");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gameId, setGameId] = useState("");
  const [copied, setCopied] = useState(false);

  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState<"log" | "chat">("log");
  const [errorMsg, setErrorMsg] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const pendingRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const handleLeaveGame = useCallback(() => {
    intentionalLeaveRef.current = true;
    pendingRef.current = [];
    wsRef.current?.close();
    setIsJoined(false);
    setOnlineGame(null);
    setGameId("");
    setChatMessages([]);
    setActionType("select");
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({ backLabel: "Leave Room", onBackClick: handleLeaveGame, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/mindicoat", backLabel: "Back to MindiCoat Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/mindicoat", backLabel: "Back to MindiCoat Lobby", onBackClick: null });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
    };
  }, []);

  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    wsRef.current?.close();
    pendingRef.current = [];

    const ws = new WebSocket(getWsUrl(`/mindicoat/${gId}/ws?username=${encodeURIComponent(uName)}`));
    wsRef.current = ws;
    intentionalLeaveRef.current = false;

    ws.onopen = () => {
      if (wsRef.current !== ws) return;
      setErrorMsg("");
      const queued = pendingRef.current;
      pendingRef.current = [];
      queued.forEach((raw) => ws.send(raw));
    };

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "error") {
        setErrorMsg(typeof data.message === "string" ? data.message : "Action failed");
        setTimeout(() => setErrorMsg(""), 4000);
        return;
      }
      if (data.game) {
        setOnlineGame(data.game);
      }
      if (data.message && (data.type === "move" || data.type === "chat" || data.type === "system")) {
        setChatMessages((prev) => [
          ...prev,
          {
            type: data.type,
            username: data.username,
            color: data.color,
            message: data.message,
          },
        ]);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      if (!intentionalLeaveRef.current) {
        setErrorMsg("Room WebSocket closed.");
      }
    };
  };

  const sendAction = (action: string, payload: Record<string, unknown> = {}) => {
    const raw = JSON.stringify({ action, ...payload });
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(raw);
    } else if (wsRef.current?.readyState === WebSocket.CONNECTING) {
      pendingRef.current.push(raw);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg("");
    const uName = username.trim() || "Host";
    setUsername(uName);

    try {
      const res = await api.post("mindicoat/createLobby", {
        username: uName,
        color: seat,
        difficulty: "medium",
      });
      const lobby = res.data;
      setOnlineGame(lobby);
      setGameId(lobby.id);
      setIsJoined(true);
      connectWebSocket(lobby.id, uName);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(typeof msg === "string" ? msg : "Failed to create room");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const uName = username.trim() || "Player";
    const gId = roomCodeInput.trim().toLowerCase();
    if (!gId) {
      setErrorMsg("Enter a room code.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setUsername(uName);

    try {
      const res = await api.post(`mindicoat/${gId}/joinLobby`, {
        username: uName,
        color: "AUTO",
      });
      setOnlineGame(res.data);
      setGameId(res.data.id);
      setIsJoined(true);
      connectWebSocket(res.data.id, uName);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(typeof msg === "string" ? msg : "Failed to join room");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddBot = async () => {
    if (!gameId) return;
    try {
      const res = await api.post(`mindicoat/${gameId}/add_bot`, {
        color: "AUTO",
        difficulty: "medium",
      });
      setOnlineGame(res.data);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(typeof msg === "string" ? msg : "Could not add bot");
    }
  };

  const handleStartMatch = async () => {
    if (!gameId) return;
    try {
      const res = await api.post(`mindicoat/${gameId}/start`);
      setOnlineGame(res.data);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(typeof msg === "string" ? msg : "Need 4 players (or bots) to start");
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendAction("chat", { message: chatInput.trim() });
    setChatInput("");
  };

  const copyCode = () => {
    if (typeof navigator !== "undefined" && gameId) {
      navigator.clipboard.writeText(gameId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const game = onlineGame;
  const myPlayer = game?.players.find((p) => p.username === username);
  const mySeat: MindiSeat = myPlayer?.color ?? seat;
  const canPlay =
    game?.status === "playing" &&
    game?.board_state?.phase === "playing" &&
    game?.current_turn === mySeat;

  const moveLogs = chatMessages.filter((m) => m.type === "move" || m.type === "system");
  const chatOnly = chatMessages.filter((m) => m.type === "chat");

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {!isJoined ? (
        <div className="w-full max-w-md bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-cyan-500 to-indigo-600 text-white shadow-xl mb-3">
              <Globe className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-600 dark:from-cyan-300 via-sky-500 to-indigo-600 dark:to-indigo-300 bg-clip-text text-transparent">
              Online Table
            </h1>
            <p className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mt-1">
              MindiCoat // 4-Player Partnership Socket Room
            </p>
          </div>

          {errorMsg && (
            <div className="bg-red-500/15 border border-red-500/30 text-red-500 p-3 rounded-[5px] flex items-center gap-2 mb-4 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {actionType === "select" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setActionType("create")}
                className="w-full py-3.5 rounded-[4px] bg-gradient-to-r from-cyan-600 to-indigo-600 text-white font-bold text-sm cursor-pointer btn-3d"
              >
                Create Online Table
              </button>
              <button
                type="button"
                onClick={() => setActionType("join")}
                className="w-full py-3.5 rounded-[4px] bg-surface-subtle border border-border text-foreground font-bold text-sm cursor-pointer hover:border-cyan-500/50"
              >
                Join with Room Code
              </button>
              <Link href="/mindicoat" className="block pt-1">
                <button
                  type="button"
                  className="w-full py-2.5 rounded-[4px] text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to MindiCoat Lobby
                </button>
              </Link>
            </div>
          )}

          {actionType === "create" && (
            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Enter your handle"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-surface-subtle border border-border rounded-[4px] px-4 py-2.5 pl-10 text-sm"
                  />
                  <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Preferred Seat
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {MINDI_SEATS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSeat(s)}
                      className={`py-2 px-3 rounded-[4px] border text-left font-mono text-xs cursor-pointer ${
                        seat === s
                          ? "bg-cyan-600 text-white border-transparent"
                          : "bg-surface-subtle border-border text-muted-foreground"
                      }`}
                    >
                      {MINDI_SEAT_META[s].label} ({MINDI_SEAT_META[s].teamName})
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActionType("select")}
                  className="flex-1 py-3 rounded-[4px] border border-border bg-surface-subtle text-xs font-bold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] py-3 rounded-[4px] bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  {isSubmitting ? "Creating..." : "Create Room"}
                </button>
              </div>
            </form>
          )}

          {actionType === "join" && (
            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Room Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter Room ID"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  className="w-full bg-surface-subtle border border-border rounded-[4px] px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your handle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-surface-subtle border border-border rounded-[4px] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActionType("select")}
                  className="flex-1 py-3 rounded-[4px] border border-border bg-surface-subtle text-xs font-bold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] py-3 rounded-[4px] bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  {isSubmitting ? "Joining..." : "Join Table"}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="w-full max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-5 items-start relative z-10">
          <div>
            {errorMsg && (
              <div className="mb-3 bg-red-500/15 border border-red-500/30 text-red-500 p-3 rounded-[5px] text-xs font-mono">
                {errorMsg}
              </div>
            )}

            {game?.status === "waiting" ? (
              <div className="bg-card/95 border border-border rounded-[6px] p-6 surface-3d space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-heading">
                      Waiting for 4 Players ({game.players.length}/4)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Share your room code or add AI bots to fill empty seats.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-border bg-surface-subtle font-mono text-xs cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{gameId}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {MINDI_SEATS.map((s) => {
                    const occupant = game.players.find((p) => p.color === s);
                    return (
                      <div
                        key={s}
                        className="p-3 rounded-[5px] border border-border bg-surface-subtle flex items-center justify-between"
                      >
                        <div>
                          <div className="font-mono text-[10px] uppercase text-muted-foreground">
                            {MINDI_SEAT_META[s].label} • {MINDI_SEAT_META[s].teamName}
                          </div>
                          <div className="text-xs font-bold text-heading">
                            {occupant ? occupant.username : "Open Seat"}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  {game.players.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddBot}
                      className="px-4 py-2.5 rounded-[4px] border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add AI Bot
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={game.players.length < 4}
                    onClick={handleStartMatch}
                    className="px-5 py-2.5 rounded-[4px] bg-gradient-to-r from-emerald-600 to-teal-600 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" /> Deal &amp; Start Match
                  </button>
                </div>
              </div>
            ) : game?.board_state ? (
              <MindiCoatBoard
                boardState={game.board_state}
                players={game.players}
                viewerSeat={mySeat}
                canPlay={canPlay}
                onPlayCard={(card) => sendAction("play_card", { card })}
              />
            ) : null}
          </div>

          {/* Right Panel: Room Controls + Feed/Chat */}
          <div className="space-y-4">
            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-heading">Room: {gameId}</span>
                <button
                  type="button"
                  onClick={() => sendAction("new_hand")}
                  disabled={game?.status === "waiting"}
                  className="px-2.5 py-1 rounded-[4px] bg-cyan-500/15 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 font-mono text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw className="w-3 h-3" /> New Hand
                </button>
              </div>
            </div>

            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d flex flex-col h-[390px]">
              <div className="grid grid-cols-2 gap-1.5 bg-surface-subtle p-1 rounded-[4px] border border-border mb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("log")}
                  className={`py-1.5 rounded-[3px] font-mono text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "log" ? "bg-card text-accent shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Log ({moveLogs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("chat")}
                  className={`py-1.5 rounded-[3px] font-mono text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === "chat" ? "bg-card text-accent shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Chat ({chatOnly.length})
                </button>
              </div>

              <div
                ref={feedRef}
                className="flex-1 overflow-y-auto space-y-2 rounded-[4px] border border-border bg-surface-subtle p-3 text-xs"
              >
                {(activeTab === "log" ? moveLogs : chatOnly).map((m, idx) => (
                  <div key={idx} className="border-b border-border/40 pb-1 last:border-0">
                    {activeTab === "chat" && m.username ? (
                      <span>
                        <strong className="text-heading">{m.username}:</strong> {m.message}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-muted-foreground">{m.message}</span>
                    )}
                  </div>
                ))}
              </div>

              {activeTab === "chat" && (
                <form onSubmit={handleSendChat} className="flex gap-2 mt-2.5">
                  <input
                    type="text"
                    placeholder="Type message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 bg-surface-subtle border border-border rounded-[4px] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-[4px] bg-cyan-600 text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
