"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { CascadiaBoard, CASC_COLOR_META } from "../_components/CascadiaBoard";
import { CASC_COLORS, CascadiaBoardState, CascColor } from "../_lib/cascadiaEngine";
import { User, Play, Award, Globe, Users, Copy, Send, Check, Bot, Shield, Trees } from "lucide-react";

interface GamePlayer {
  username: string;
  color: CascColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: CascColor | null;
  winner: CascColor | null;
  board_state: CascadiaBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ detail?: unknown }>(err)) {
    const d = err.response?.data?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return d.map((x: { msg?: string }) => x?.msg || JSON.stringify(x)).join(", ");
    if (d) return JSON.stringify(d);
    return err.message || fallback;
  }
  return fallback;
}

export default function CascadiaOnline() {
  const { setNavbarConfig } = useTheme();
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<CascColor>("RED");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [isLobbyCreator, setIsLobbyCreator] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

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
    setIsLobbyCreator(false);
    setOnlineGame(null);
    setGameId("");
    setChatMessages([]);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({ backLabel: "Leave Room", onBackClick: handleLeaveGame, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/cascadia", backLabel: "Back to Cascadia Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/cascadia", backLabel: "Back to Cascadia Lobby", onBackClick: null });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

  useEffect(() => {
    if (feedContainerRef.current) feedContainerRef.current.scrollTop = feedContainerRef.current.scrollHeight;
  }, [chatMessages]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
    };
  }, []);

  // Poll lobby membership while waiting to start
  useEffect(() => {
    if (!isJoined || !gameId || onlineGame?.status !== "waiting") return;
    const timer = setInterval(async () => {
      try {
        const res = await api.get<GameState>(`/games/${gameId}`);
        setOnlineGame(res.data);
      } catch {
        // Ignore transient polling errors while WS updates arrive
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [isJoined, gameId, onlineGame?.status]);

  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];

    const wsUrl = getWsUrl(`/cascadia/${gId}/ws?username=${encodeURIComponent(uName)}`);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    intentionalLeaveRef.current = false;

    ws.onopen = () => {
      if (wsRef.current !== ws) return;
      setErrorMsg("");
      const queued = pendingWsMessagesRef.current;
      pendingWsMessagesRef.current = [];
      queued.forEach((raw) => ws.send(raw));
    };

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "error") {
        setErrorMsg(data.message);
        return;
      }
      if (data.game) setOnlineGame(data.game);
      if (data.type === "system" || data.type === "move" || data.type === "chat") {
        setChatMessages((prev) => [
          ...prev.slice(-45),
          { type: data.type, username: data.username, color: data.color, message: data.message },
        ]);
      }
    };

    ws.onclose = () => {
      if (wsRef.current === ws && !intentionalLeaveRef.current) {
        setErrorMsg("WebSocket disconnected.");
      }
    };
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const uName = username.trim() || "HostRanger";
    setUsername(uName);
    setIsSubmitting(true);
    try {
      const res = await api.post<GameState>("/cascadia/createLobby", {
        username: uName,
        color,
        difficulty: "medium",
      });
      setOnlineGame(res.data);
      setGameId(res.data.id);
      setIsLobbyCreator(true);
      setIsJoined(true);
      connectWebSocket(res.data.id, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to create Cascadia room."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const uName = username.trim() || `Guest_${Math.floor(Math.random() * 900 + 100)}`;
    const code = roomCodeInput.trim();
    if (!code) {
      setErrorMsg("Enter a Room ID to join.");
      return;
    }
    setUsername(uName);
    setIsSubmitting(true);
    try {
      const res = await api.post<GameState>(`/cascadia/${code}/joinLobby`, {
        username: uName,
        color: "AUTO",
      });
      const me = res.data.players.find((p) => p.username === uName);
      if (me) setColor(me.color);
      setOnlineGame(res.data);
      setGameId(res.data.id);
      setIsLobbyCreator(false);
      setIsJoined(true);
      connectWebSocket(res.data.id, uName);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to join room."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddBot = async () => {
    if (!gameId) return;
    try {
      const res = await api.post<GameState>(`/cascadia/${gameId}/add_bot`, {
        difficulty: "medium",
      });
      setOnlineGame(res.data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Could not add AI Bot."));
    }
  };

  const handleStartMatch = async () => {
    if (!gameId) return;
    setIsStartingMatch(true);
    try {
      const res = await api.post<GameState>(`/cascadia/${gameId}/start`, {
        username,
      });
      setOnlineGame(res.data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Need at least 2 players to start."));
    } finally {
      setIsStartingMatch(false);
    }
  };

  const sendCascadiaAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    const raw = JSON.stringify({ action: "cascadia_action", action_type: actionType, payload });
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(raw);
    } else {
      pendingWsMessagesRef.current.push(raw);
    }
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = chatInput.trim();
    if (!txt || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ action: "chat", message: txt }));
    setChatInput("");
  };

  const copyRoomCode = () => {
    if (!gameId) return;
    navigator.clipboard.writeText(gameId);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 1800);
  };

  if (!isJoined || !onlineGame) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <BackgroundBlur />

        <div className="relative z-10 w-full max-w-2xl bg-card border border-emerald-500/30 rounded-3xl p-7 shadow-2xl space-y-6 surface-3d">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto">
              <Globe className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-heading">Cascadia Online Multiplayer</h1>
            <p className="text-xs text-muted-foreground">Host a 2–4 player ecosystem room or join with a Room ID.</p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your ranger name"
              className="w-full px-4 py-2.5 rounded-xl bg-card/90 border border-border text-heading text-sm focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={handleCreateRoom} className="rounded-2xl bg-card/70 border border-border p-4 space-y-3">
              <h2 className="text-sm font-extrabold text-heading flex items-center gap-1.5">
                <Trees className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Create New Room
              </h2>
              <div className="grid grid-cols-4 gap-1.5">
                {CASC_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                      color === c
                        ? `${CASC_COLOR_META[c].pill} text-white border-white/50`
                        : "bg-pill-bg border-pill-border text-muted-foreground hover:border-border-strong"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 btn-3d"
              >
                <Play className="w-3.5 h-3.5" /> Host Cascadia Lobby
              </button>
            </form>

            <form onSubmit={handleJoinRoom} className="rounded-2xl bg-card/70 border border-border p-4 space-y-3">
              <h2 className="text-sm font-extrabold text-heading flex items-center gap-1.5">
                <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" /> Join Existing Room
              </h2>
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value)}
                placeholder="Paste Room ID"
                className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border text-heading text-xs"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 btn-3d"
              >
                Join Room
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const playerNames: Partial<Record<CascColor, string>> = {};
  onlineGame.players.forEach((p) => {
    playerNames[p.color] = p.username;
  });

  const me = onlineGame.players.find((p) => p.username === username);
  const myColor = me?.color ?? color;
  const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === myColor;

  return (
    <main className="flex-1 w-full bg-background text-foreground p-3 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        {/* Room Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-card/95 border border-border rounded-2xl px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
            <span className={`px-2.5 py-1 rounded-full font-bold text-heading ${CASC_COLOR_META[myColor].pill}`}>
              {username} ({myColor})
            </span>
            <button
              type="button"
              onClick={copyRoomCode}
              className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-surface-hover border border-border text-foreground flex items-center gap-1.5 font-mono"
            >
              Room: {gameId}
              {copiedText ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>

          {onlineGame.winner && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 font-extrabold">
              <Award className="w-3.5 h-3.5" /> Winner: {playerNames[onlineGame.winner] ?? onlineGame.winner}
            </span>
          )}
        </div>

        {/* Waiting Room */}
        {onlineGame.status === "waiting" ? (
          <div className="rounded-2xl bg-card/95 border border-emerald-500/30 p-6 max-w-xl mx-auto space-y-4">
            <h2 className="text-lg font-extrabold text-heading flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Cascadia Waiting Lobby ({onlineGame.players.length}/4)
            </h2>
            <div className="space-y-2">
              {onlineGame.players.map((p) => (
                <div
                  key={p.color}
                  className="flex items-center justify-between rounded-xl bg-card/90 border border-border px-3 py-2 text-sm"
                >
                  <span className="font-bold text-heading">{p.username}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs text-white ${CASC_COLOR_META[p.color].pill}`}>
                    {p.color}
                  </span>
                </div>
              ))}
            </div>

            {isLobbyCreator && (
              <div className="flex flex-wrap gap-2 pt-2">
                {onlineGame.players.length < 4 && (
                  <button
                    type="button"
                    onClick={handleAddBot}
                    className="flex-1 py-2.5 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-foreground text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Add AI Bot
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStartMatch}
                  disabled={isStartingMatch || onlineGame.players.length < 2}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 btn-3d"
                >
                  <Play className="w-4 h-4" /> Start Match
                </button>
              </div>
            )}
          </div>
        ) : (
          <CascadiaBoard
            boardState={onlineGame.board_state}
            currentTurn={onlineGame.current_turn}
            myColor={myColor}
            isMyTurn={isMyTurn}
            playerNames={playerNames}
            onAction={sendCascadiaAction}
          />
        )}

        {/* Room Chat & Log */}
        <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Room Chat &amp; Moves
          </div>
          <div ref={feedContainerRef} className="max-h-32 overflow-y-auto space-y-1 text-xs text-muted-foreground">
            {chatMessages.map((m, idx) => (
              <div key={idx}>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{m.username ? `${m.username}: ` : ""}</span>
                <span>{m.message}</span>
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Send a chat message..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-card border border-border text-heading text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
