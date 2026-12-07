"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { CatanBoard } from "../_components/CatanBoard";
import {
  CATAN_COLORS,
  COLOR_STYLES,
  CatanBoardState,
  CatanColor,
  RESOURCES,
} from "../_lib/catanEngine";
import { User, Play, Award, ArrowLeft, Shield, Route } from "lucide-react";

interface GamePlayer {
  username: string;
  color: CatanColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: CatanColor | null;
  winner: CatanColor | null;
  board_state: CatanBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function CatanAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [totalPlayers, setTotalPlayers] = useState(3);
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<CatanColor>("RED");
  const [isJoined, setIsJoined] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);

  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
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
        backLabel: "Leave Game",
        onBackClick: handleLeaveGame,
        backHref: null,
      });
    } else {
      setNavbarConfig({
        backHref: "/catan",
        backLabel: "Back to Catan Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/catan",
        backLabel: "Back to Catan Lobby",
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

  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];

    const wsUrl = getWsUrl(`/catan/${gId}/ws?username=${encodeURIComponent(uName)}`);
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
        setErrorMsg("Connection lost. Exit and start a new match if needed.");
      }
    };
  };

  const handlePlayVsComputer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStartingMatch) return;
    setIsStartingMatch(true);

    const uName = username.trim() || "Player";
    setUsername(uName);
    const botColors = CATAN_COLORS.filter((c) => c !== color).slice(0, totalPlayers - 1);

    try {
      const createRes = await api.post("catan/createLobby", {
        username: uName,
        color,
        difficulty,
      });
      const gId = createRes.data.id;

      for (const botCol of botColors) {
        await api.post(`catan/${gId}/add_bot`, {
          username: `Computer (Bot) ${botCol}`,
          color: botCol,
        });
      }

      const startRes = await api.post(`catan/${gId}/start`);
      setOnlineGame(startRes.data);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(gId, uName);
    } catch (err: unknown) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(detail || "Failed to start Catan bot match");
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    const ws = wsRef.current;
    if (!ws || !onlineGame) return;
    const serialized = JSON.stringify({
      action: "catan_action",
      action_type: actionType,
      payload,
    });
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    } else if (ws.readyState === WebSocket.CONNECTING) {
      pendingWsMessagesRef.current.push(serialized);
    } else {
      setErrorMsg("WebSocket disconnected. Please restart the match.");
    }
  };

  const myPlayer = onlineGame?.players.find((p) => !p.username.startsWith("Computer (Bot)"));
  const playerNames: Record<string, string> = {};
  onlineGame?.players.forEach((p) => {
    playerNames[p.color] = p.username;
  });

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
        <div className="fixed bottom-6 left-6 z-50 bg-red-600 text-white font-semibold py-3 px-5 rounded-[4px] border border-red-400/40 shadow-xl text-sm">
          {errorMsg}
        </div>
      )}

      {!isJoined ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-amber-500 to-orange-700 text-white border border-amber-300/40 shadow-[0_4px_0_#9a3412,0_12px_24px_-4px_rgba(245,158,11,0.4)] mb-2">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Play vs. Computer</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Single Player // AI Catan</p>
          </div>

          <form onSubmit={handlePlayVsComputer} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-amber-500" />
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                Total Players
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTotalPlayers(n)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase cursor-pointer ${
                      totalPlayers === n
                        ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white border-amber-300/40 btn-3d"
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {n} Players
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                Your Color
              </label>
              <div className="grid grid-cols-4 gap-2">
                {CATAN_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase cursor-pointer ${
                      color === c
                        ? "bg-gradient-to-b from-amber-500 to-orange-600 text-white border-amber-300/40 btn-3d"
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                Difficulty
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase cursor-pointer ${
                      difficulty === diff
                        ? "bg-gradient-to-r from-amber-500 to-orange-600 border-white/40 text-white btn-3d"
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/catan" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-slate-300 dark:border-cyan-500/30 btn-3d"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                disabled={isStartingMatch}
                className="flex-[2] bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-amber-300/40 btn-3d transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> {isStartingMatch ? "Starting..." : "Play Game"}
              </button>
            </div>
          </form>
        </div>
      ) : onlineGame ? (
        <div className="w-full max-w-7xl mx-auto z-10 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_330px] gap-5 items-start">
          <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 sm:p-5 surface-3d">
            <CatanBoard
              boardState={onlineGame.board_state}
              currentTurn={onlineGame.current_turn}
              activeColor={myPlayer?.color ?? null}
              playerNames={playerNames}
              canInteract={isMyTurn}
              onAction={handleAction}
            />
          </div>

          <div className="flex flex-col gap-4">
            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/15 border border-amber-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                  CATAN // AI ({difficulty})
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">Target: 10 VP</span>
              </div>

              {onlineGame.status === "finished" && (
                <div className="inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-sm font-black text-amber-700 dark:text-amber-300">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>{onlineGame.winner === myPlayer?.color ? "You Won (10+ VP)!" : `${playerNames[onlineGame.winner!] || onlineGame.winner} Wins!`}</span>
                </div>
              )}

              <div className="space-y-2">
                {onlineGame.board_state.turn_order.map((col) => {
                  const ps = onlineGame.board_state.players[col];
                  const cards = RESOURCES.reduce((acc, r) => acc + (ps?.resources[r] ?? 0), 0);
                  const isTurn = onlineGame.status === "playing" && onlineGame.current_turn === col;
                  return (
                    <div
                      key={col}
                      className={`p-2.5 rounded-[4px] border flex items-center justify-between gap-2 ${
                        isTurn
                          ? "bg-amber-500/10 border-amber-500/45"
                          : "bg-slate-100 dark:bg-[#040914] border-slate-200 dark:border-cyan-500/20"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${COLOR_STYLES[col].dot}`} />
                          <span className="text-xs font-bold truncate text-slate-900 dark:text-cyan-50">
                            {playerNames[col]}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1 font-mono text-[9px] text-slate-500 dark:text-slate-400">
                          <span>Cards: {cards}</span>
                          <span>· Knights: {ps?.knights ?? 0}</span>
                          {onlineGame.board_state.longest_road_holder === col && (
                            <span className="text-amber-600 dark:text-amber-400 font-bold inline-flex items-center gap-0.5">
                              · <Route className="w-2.5 h-2.5" /> LR (+2)
                            </span>
                          )}
                          {onlineGame.board_state.largest_army_holder === col && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold inline-flex items-center gap-0.5">
                              · <Shield className="w-2.5 h-2.5" /> LA (+2)
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-base font-black text-amber-600 dark:text-amber-300 shrink-0">
                        {ps?.vp ?? 0} VP
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d flex flex-col h-72">
              <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest border-b border-slate-200 dark:border-cyan-500/20 pb-2">
                Match Feed
              </h4>
              <div ref={feedContainerRef} className="flex-1 overflow-y-auto mt-2.5 space-y-1.5 text-[11px] font-mono pr-1">
                {chatMessages.length === 0 ? (
                  <p className="text-slate-400 dark:text-slate-500 italic">Island generated. Place initial settlements and roads.</p>
                ) : (
                  chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-2 rounded-[4px] border break-words ${
                        msg.type === "move"
                          ? "bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-500/20"
                          : "bg-slate-100 dark:bg-[#040914] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-cyan-500/20"
                      }`}
                    >
                      {msg.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
