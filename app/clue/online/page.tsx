"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { ClueBoard } from "../_components/ClueBoard";
import {
  CLUE_COLORS,
  ClueBoardState,
  ClueColor,
  SUSPECT_META,
} from "../_lib/clueEngine";
import { User, Play, Award, Globe, Users, Copy, Send, Check, Bot, Shield, Search } from "lucide-react";

interface GamePlayer {
  username: string;
  color: ClueColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: ClueColor | null;
  winner: ClueColor | null;
  board_state: ClueBoardState;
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

export default function ClueOnline() {
  const { setNavbarConfig } = useTheme();
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<ClueColor>("SCARLET");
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
    setOnlineGame(null);
    setChatMessages([]);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({ backLabel: "Leave Room", onBackClick: handleLeaveGame, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/clue", backLabel: "Back to Clue Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/clue", backLabel: "Back to Clue Lobby", onBackClick: null });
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

    const wsUrl = getWsUrl(`/clue/${gId}/ws?username=${encodeURIComponent(uName)}`);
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

    try {
      const res = await api.post("clue/createLobby", {
        username: uName,
        color,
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
      setErrorMsg(getErrorMessage(err, "Failed to create Clue room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const code = roomCodeInput.trim();
    if (!code) {
      setErrorMsg("Please enter a valid Room ID");
      return;
    }

    setIsSubmitting(true);
    const uName = username.trim() || "Detective";
    setUsername(uName);

    try {
      const res = await api.post(`clue/${code}/joinLobby`, {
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
      setErrorMsg(getErrorMessage(err, "Failed to join Clue room"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddBot = async () => {
    if (!onlineGame) return;
    const taken = new Set(onlineGame.players.map((p) => p.color));
    const nextColor = CLUE_COLORS.find((c) => !taken.has(c));
    if (!nextColor) return;
    try {
      const res = await api.post(`clue/${onlineGame.id}/add_bot`, {
        username: `Computer (Bot) ${nextColor}`,
        color: nextColor,
      });
      setOnlineGame(res.data);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Failed to add bot"));
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const handleStartMatch = async () => {
    if (!onlineGame || isStartingMatch) return;
    setIsStartingMatch(true);
    try {
      const res = await api.post(`clue/${onlineGame.id}/start`);
      setOnlineGame(res.data);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Need at least 2 detectives to start"));
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!onlineGame) return;
    sendWsPayload({ action: "clue_action", action_type: actionType, payload });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    sendWsPayload({ action: "chat", message: trimmed });
    setChatInput("");
  };

  const copyRoomCode = () => {
    if (!gameId) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(gameId).then(() => {
        setCopiedText(true);
        setTimeout(() => setCopiedText(false), 2000);
      }).catch(() => {});
    } else {
      const input = document.createElement("input");
      input.value = gameId;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  if (!isJoined || !onlineGame) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
        <BackgroundBlur />

        <div className="w-full max-w-2xl z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-[6px] bg-gradient-to-b from-cyan-500 to-blue-700 text-white border border-cyan-300/40 flex items-center justify-center mx-auto shadow-[0_4px_0_#1e3a8a]">
              <Globe className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-black text-heading tracking-tight">
              Clue Online Investigation
            </h1>
            <p className="text-xs text-muted-foreground">
              Create a 2–6 detective room or enter a Room Code to join the manor.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-[4px] text-rose-400 text-xs font-medium text-center">
              {errorMsg}
            </div>
          )}

          <div className="bg-card border border-cyan-500/30 rounded-[6px] p-5 md:p-6 shadow-2xl space-y-5 surface-3d">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Detective Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full bg-card/90 border border-border rounded-[4px] pl-10 pr-4 py-2.5 text-sm text-heading placeholder:text-slate-400 outline-none focus:border-cyan-500"
                  maxLength={15}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <form onSubmit={handleCreateRoom} className="p-4 rounded-[6px] border border-border bg-surface-subtle space-y-3">
                <h2 className="text-sm font-extrabold text-heading flex items-center gap-2">
                  <Shield className="w-4 h-4 text-cyan-600 dark:text-cyan-400" /> Host New Room
                </h2>
                <div className="grid grid-cols-3 gap-1.5">
                  {CLUE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`py-1.5 rounded-[4px] font-bold text-[10px] border flex items-center justify-center gap-1 ${
                        color === c
                          ? "bg-gradient-to-r from-cyan-600 to-blue-600 border-cyan-300/40 text-white shadow-sm"
                          : "bg-card/90 border-border text-muted-foreground hover:border-slate-500"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full border border-white/50 ${SUSPECT_META[c].dot}`} />
                      {SUSPECT_META[c].short}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-[4px] font-bold text-xs tracking-wide shadow-md btn-3d disabled:opacity-60"
                >
                  Create Room
                </button>
              </form>

              <form onSubmit={handleJoinRoom} className="p-4 rounded-[6px] border border-border bg-surface-subtle space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <h2 className="text-sm font-extrabold text-heading flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Join Existing Room
                  </h2>
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                    placeholder="Paste Room ID..."
                    className="w-full bg-card border border-border rounded-[4px] px-3 py-2 text-xs text-heading outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-[4px] font-bold text-xs tracking-wide shadow-md btn-3d disabled:opacity-60"
                >
                  Join Room
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const myPlayer = onlineGame.players.find(
    (p) => p.username.toLowerCase() === (username.trim() || "Detective").toLowerCase()
  );
  const myColor = myPlayer?.color ?? color;
  const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === myColor;
  const playerNames: Record<string, string> = {};
  for (const p of onlineGame.players) {
    playerNames[p.color] = p.username;
  }

  const winnerPlayer = onlineGame.winner
    ? onlineGame.players.find((p) => p.color === onlineGame.winner)
    : null;

  return (
    <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center p-3 md:p-5 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      <div className="w-full max-w-[1440px] z-10 flex flex-col gap-3">
        {errorMsg && (
          <div className="p-2.5 bg-rose-500/15 border border-rose-500/40 rounded-[4px] text-rose-400 text-xs font-bold text-center">
            {errorMsg}
          </div>
        )}

        {onlineGame.status === "waiting" ? (
          <div className="max-w-xl w-full mx-auto mt-6 bg-card border border-cyan-500/30 rounded-[6px] p-6 shadow-2xl space-y-5 surface-3d">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-xl font-black text-heading">Manor Waiting Room</h2>
                <p className="text-xs text-muted-foreground">
                  Invite up to 6 detectives or add AI suspects before opening the investigation.
                </p>
              </div>
              <button
                type="button"
                onClick={copyRoomCode}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-card border border-border text-xs font-mono font-bold text-heading hover:border-cyan-500"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedText ? "Copied!" : gameId.slice(0, 12)}
              </button>
            </div>

            <div className="space-y-2">
              {onlineGame.players.map((p) => (
                <div
                  key={p.color}
                  className="flex items-center justify-between p-2.5 rounded-[4px] bg-card border border-border"
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${SUSPECT_META[p.color].dot}`} />
                    <span className="text-sm font-bold text-white">{p.username}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${SUSPECT_META[p.color].pill}`}>
                    {SUSPECT_META[p.color].name}
                  </span>
                </div>
              ))}
            </div>

            {isLobbyCreator ? (
              <div className="flex flex-wrap gap-2.5 pt-2">
                {onlineGame.players.length < 6 && (
                  <button
                    type="button"
                    onClick={handleAddBot}
                    className="px-4 py-2.5 rounded-[4px] bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Bot className="w-4 h-4" /> Add AI Suspect
                  </button>
                )}
                <button
                  type="button"
                  disabled={onlineGame.players.length < 2 || isStartingMatch}
                  onClick={handleStartMatch}
                  className="flex-1 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 btn-3d"
                >
                  <Play className="w-4 h-4 fill-white" />
                  {isStartingMatch ? "Dealing Cards..." : `Start Investigation (${onlineGame.players.length}/6)`}
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-muted-foreground italic">Waiting for host to open the Case File...</p>
            )}
          </div>
        ) : (
          <>
            {onlineGame.status === "finished" && (
              <div className="bg-amber-500/15 border border-amber-500/40 rounded-[6px] p-4 flex items-center gap-3 surface-3d">
                <Award className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <h2 className="text-lg font-black text-heading">
                    {onlineGame.winner
                      ? `${winnerPlayer?.username || SUSPECT_META[onlineGame.winner].name} Solved the Mystery!`
                      : "Case Closed"}
                  </h2>
                  <p className="text-xs text-muted-foreground">Inspect the solution envelope in your Evidence panel.</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-9 min-w-0">
                <ClueBoard
                  boardState={onlineGame.board_state}
                  currentTurn={onlineGame.current_turn}
                  activeColor={myColor}
                  playerNames={playerNames}
                  canInteract={isMyTurn}
                  onAction={handleAction}
                />
              </div>

              <div className="xl:col-span-3 flex flex-col gap-3">
                <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 surface-3d space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Detectives</h3>
                    <button
                      type="button"
                      onClick={copyRoomCode}
                      className="text-[10px] font-mono font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
                    >
                      {copiedText ? "Copied!" : `Room: ${gameId.slice(0, 8)}`}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {onlineGame.players.map((p) => {
                      const isTurn = onlineGame.current_turn === p.color;
                      const eliminated = onlineGame.board_state.eliminated?.includes(p.color);
                      return (
                        <div
                          key={p.color}
                          className={`p-2 rounded-[4px] border transition-all ${
                            eliminated
                              ? "opacity-50 bg-surface-subtle border-border"
                              : isTurn
                                ? "bg-amber-500/15 border-amber-500/60"
                                : "bg-surface-subtle border-border"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${SUSPECT_META[p.color].dot}`} />
                              <span className="text-xs font-bold truncate text-white">
                                {p.username} {p.color === myColor ? "(You)" : ""}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-muted-foreground">{SUSPECT_META[p.color].short}</span>
                          </div>
                          {eliminated && <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">Eliminated</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 surface-3d flex flex-col h-72">
                  <div className="flex items-center gap-1.5 pb-2 border-b border-border mb-2">
                    <Search className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Room Feed &amp; Chat</h3>
                  </div>
                  <div ref={feedContainerRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs mb-2">
                    {chatMessages.map((msg, i) => (
                      <div key={i} className="text-[11px] leading-snug">
                        {msg.type === "system" ? (
                          <span className="text-amber-600 dark:text-amber-400 italic">{msg.message}</span>
                        ) : (
                          <span className="text-muted-foreground">
                            <strong className="text-white">{msg.username}: </strong>
                            {msg.message}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="flex gap-1.5">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Send message..."
                      className="flex-1 bg-card border border-border rounded-[4px] px-2.5 py-1.5 text-xs text-heading outline-none focus:border-cyan-500"
                    />
                    <button type="submit" className="px-2.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-[4px]">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
