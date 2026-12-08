"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { JengaTowerBoard, JENGA_COLOR_META } from "../_components/JengaTowerBoard";
import { JENGA_COLORS, JengaBoardState, JengaColor } from "../_lib/jengaEngine";
import { ArrowLeft, Bot, Copy, Check, Layers, Play, Send, Users } from "lucide-react";

interface GamePlayer {
  username: string;
  color: JengaColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: JengaColor | null;
  winner: JengaColor | null;
  board_state: JengaBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function JengaOnline() {
  const { setNavbarConfig } = useTheme();
  const [username, setUsername] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [color, setColor] = useState<JengaColor>("RED");
  const [game, setGame] = useState<GameState | null>(null);
  const [myColor, setMyColor] = useState<JengaColor>("RED");
  const [isJoined, setIsJoined] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const intentionalLeaveRef = useRef(false);

  const handleLeaveGame = useCallback(() => {
    intentionalLeaveRef.current = true;
    wsRef.current?.close();
    setIsJoined(false);
    setGame(null);
    setChatMessages([]);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({ backLabel: "Leave Room", onBackClick: handleLeaveGame, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/jenga", backLabel: "Back to Jenga Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/jenga", backLabel: "Back to Jenga Lobby", onBackClick: null });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
    };
  }, []);

  const connectWs = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    wsRef.current?.close();

    const ws = new WebSocket(getWsUrl(`/jenga/${gId}/ws?username=${encodeURIComponent(uName)}`));
    wsRef.current = ws;
    intentionalLeaveRef.current = false;

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "error") {
        setErrorMsg(typeof data.message === "string" ? data.message : "Error");
        return;
      }
      if (data.game) {
        setGame(data.game);
      }
      if (data.type === "system" || data.type === "chat" || data.type === "move") {
        setChatMessages((prev) => [...prev.slice(-30), data]);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      if (!intentionalLeaveRef.current) setErrorMsg("Disconnected from server.");
    };
  };

  const extractAxiosError = (err: unknown, fallback: string) => {
    if (!axios.isAxiosError(err)) return fallback;
    const d = err.response?.data?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return d.map((item) => item?.msg || JSON.stringify(item)).join("; ");
    return fallback;
  };

  const handleCreateLobby = async () => {
    const clean = username.trim() || "Builder";
    setErrorMsg("");
    try {
      const res = await api.post("/jenga/createLobby", {
        username: clean,
        color,
        difficulty: "medium",
      });
      setGame(res.data);
      setMyColor(color);
      setIsJoined(true);
      connectWs(res.data.id, clean);
    } catch (err) {
      setErrorMsg(extractAxiosError(err, "Could not create room."));
    }
  };

  const handleJoinLobby = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = username.trim() || `Guest_${Math.floor(Math.random() * 900 + 100)}`;
    const room = joinRoomId.trim().toLowerCase();
    if (!room) {
      setErrorMsg("Enter a room code to join.");
      return;
    }
    setErrorMsg("");
    try {
      const res = await api.post(`/jenga/${room}/joinLobby`, {
        username: clean,
        color: "AUTO",
      });
      const joinedPlayer = res.data.players.find(
        (p: GamePlayer) => p.username.toLowerCase() === clean.toLowerCase()
      );
      setGame(res.data);
      setMyColor(joinedPlayer?.color || "BLUE");
      setIsJoined(true);
      connectWs(res.data.id, clean);
    } catch (err) {
      setErrorMsg(extractAxiosError(err, "Could not join room."));
    }
  };

  const handleAddBot = async () => {
    if (!game) return;
    try {
      const res = await api.post(`/jenga/${game.id}/add_bot`, { color: "AUTO", difficulty: "medium" });
      setGame(res.data);
    } catch (err) {
      setErrorMsg(extractAxiosError(err, "Could not add bot."));
    }
  };

  const handleStart = async () => {
    if (!game) return;
    try {
      const res = await api.post(`/jenga/${game.id}/start`);
      setGame(res.data);
    } catch (err) {
      setErrorMsg(extractAxiosError(err, "Could not start game."));
    }
  };

  const sendAction = (actionType: "extract" | "place", payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ action: "jenga_action", action_type: actionType, payload }));
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ action: "chat", message: chatInput.trim() }));
    setChatInput("");
  };

  const playerNames: Partial<Record<JengaColor, string>> = {};
  game?.players.forEach((p) => {
    playerNames[p.color] = p.username;
  });

  const canAct = Boolean(
    game &&
      game.status === "playing" &&
      game.current_turn === myColor &&
      game.board_state?.phase !== "collapsed"
  );

  return (
    <div className="min-h-screen relative overflow-hidden py-8 px-4">
      <BackgroundBlur />
      <div className="max-w-6xl mx-auto relative z-10">
        {!isJoined ? (
          <div className="max-w-md mx-auto rounded-2xl bg-card/95 border border-border p-6 surface-3d mt-6 flex flex-col gap-5">
            <div className="text-center">
              <div className="inline-flex p-3 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-sky-300 mb-3">
                <Layers className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-black text-heading">Jenga — Online Room</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Host or join a live 2–6 player physics room.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-200 font-semibold">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Nickname
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Builder"
                className="w-full rounded-xl bg-input-bg border border-input-border px-3.5 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Host Color
              </label>
              <div className="grid grid-cols-3 gap-2">
                {JENGA_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      color === c
                        ? `${JENGA_COLOR_META[c].badge} border-white`
                        : "bg-pill-bg text-muted-foreground border-pill-border"
                    }`}
                  >
                    {JENGA_COLOR_META[c].label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreateLobby}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm cursor-pointer"
            >
              Create Online Room
            </button>

            <form onSubmit={handleJoinLobby} className="pt-4 border-t border-border-subtle flex flex-col gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Or Join Existing Room
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value)}
                  placeholder="Room ID..."
                  className="flex-1 rounded-xl bg-input-bg border border-input-border px-3 py-2 text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>

            <div className="text-center">
              <Link href="/jenga" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Jenga Modes
              </Link>
            </div>
          </div>
        ) : game && game.status === "waiting" ? (
          <div className="max-w-lg mx-auto rounded-2xl bg-card/95 border border-border p-6 surface-3d mt-8 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-heading">Room Waiting Lobby</h2>
                <p className="text-xs text-muted-foreground">Share the room code below (2–6 builders).</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(game.id);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-xs font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {game.id}
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-200 font-semibold">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Players ({game.players.length}/6)
              </span>
              {game.players.map((p) => (
                <div
                  key={p.color}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle"
                >
                  <span className="text-sm font-semibold text-foreground">{p.username}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${JENGA_COLOR_META[p.color].badge}`}>
                    {JENGA_COLOR_META[p.color].label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAddBot}
                disabled={game.players.length >= 6}
                className="flex-1 py-2.5 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-xs font-bold text-foreground flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Bot className="w-4 h-4" /> Add Bot
              </button>
              <button
                type="button"
                onClick={handleStart}
                disabled={game.players.length < 2}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Play className="w-4 h-4" /> Start Match
              </button>
            </div>
          </div>
        ) : game ? (
          <div className="flex flex-col gap-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-200 font-semibold">
                {errorMsg}
              </div>
            )}

            <JengaTowerBoard
              boardState={game.board_state}
              playerNames={playerNames}
              myColor={myColor}
              canAct={canAct}
              onExtract={(blockId, precision) => sendAction("extract", { blockId, precision })}
              onPlace={(slot) => sendAction("place", { slot })}
              onRestart={handleLeaveGame}
            />

            {/* Room Chat */}
            <div className="rounded-2xl bg-card/90 border border-border p-4 surface-3d">
              <div className="max-h-28 overflow-y-auto flex flex-col gap-1 text-xs mb-2">
                {chatMessages.map((m, idx) => (
                  <div key={idx} className="text-muted-foreground">
                    {m.username ? <strong className="text-amber-600 dark:text-amber-300">{m.username}: </strong> : null}
                    {m.message}
                  </div>
                ))}
              </div>
              <form onSubmit={sendChat} className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Chat with builders..."
                  className="flex-1 rounded-xl bg-input-bg border border-input-border px-3 py-1.5 text-xs text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
