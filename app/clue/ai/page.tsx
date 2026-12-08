"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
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
import { User, Play, Award, ArrowLeft, Shield, Search } from "lucide-react";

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

export default function ClueAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [totalPlayers, setTotalPlayers] = useState(4);
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<ClueColor>("SCARLET");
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
      setNavbarConfig({ backLabel: "Leave Case", onBackClick: handleLeaveGame, backHref: null });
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
        setErrorMsg("Connection lost. Exit and start a new investigation.");
      }
    };
  };

  const handlePlayVsComputer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStartingMatch) return;
    setIsStartingMatch(true);

    const uName = username.trim() || "Detective";
    setUsername(uName);
    const botColors = CLUE_COLORS.filter((c) => c !== color).slice(0, totalPlayers - 1);

    try {
      const createRes = await api.post("clue/createLobby", {
        username: uName,
        color,
        difficulty,
      });
      const gId = createRes.data.id;

      for (const botCol of botColors) {
        await api.post(`clue/${gId}/add_bot`, {
          username: `Computer (Bot) ${botCol}`,
          color: botCol,
        });
      }

      const startRes = await api.post(`clue/${gId}/start`);
      setOnlineGame(startRes.data);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(gId, uName);
    } catch (err: unknown) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(detail || "Failed to start Clue AI match");
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    const ws = wsRef.current;
    if (!ws || !onlineGame) return;
    const serialized = JSON.stringify({
      action: "clue_action",
      action_type: actionType,
      payload,
    });
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    } else if (ws.readyState === WebSocket.CONNECTING) {
      pendingWsMessagesRef.current.push(serialized);
    }
  };

  if (!isJoined || !onlineGame) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
        <BackgroundBlur />

        <div className="w-full max-w-md z-10 space-y-6">
          <div className="bg-card border border-cyan-500/30 rounded-[6px] p-6 md:p-8 shadow-2xl space-y-6 surface-3d">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-[6px] bg-gradient-to-b from-violet-500 to-rose-700 text-white border border-violet-300/40 flex items-center justify-center mx-auto shadow-[0_4px_0_#6d28d9]">
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-heading tracking-tight">Play vs. Computer</h1>
              <p className="text-xs text-muted-foreground">Choose total detectives, your suspect token, and AI deduction skill.</p>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-[4px] text-rose-400 text-xs font-medium text-center">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handlePlayVsComputer} className="space-y-4">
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
                    placeholder="Enter detective name"
                    className="w-full bg-card/90 border border-border rounded-[4px] pl-10 pr-4 py-2.5 text-sm text-heading placeholder:text-slate-400 outline-none focus:border-violet-500"
                    maxLength={15}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                  Total Detectives
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[2, 3, 4, 5, 6].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setTotalPlayers(cnt)}
                      className={`py-2 rounded-[4px] font-bold text-xs border transition-all ${
                        totalPlayers === cnt
                          ? "bg-gradient-to-r from-violet-600 to-rose-600 border-violet-300/40 text-white shadow-md btn-3d"
                          : "bg-card/90 border-border text-muted-foreground hover:border-slate-500"
                      }`}
                    >
                      {cnt}P
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                  Your Suspect
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {CLUE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`py-2 rounded-[4px] font-bold text-[11px] border flex items-center justify-center gap-1.5 transition-all ${
                        color === c
                          ? "bg-gradient-to-r from-violet-600 to-rose-600 border-violet-300/40 text-white shadow-md btn-3d"
                          : "bg-card/90 border-border text-muted-foreground hover:border-slate-500"
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full border border-white/50 ${SUSPECT_META[c].dot}`} />
                      {SUSPECT_META[c].short}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                  Difficulty
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["easy", "medium", "hard"] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`py-2 rounded-[4px] text-xs font-bold uppercase tracking-wider border transition-all ${
                        difficulty === level
                          ? "bg-gradient-to-r from-violet-600 to-rose-600 text-white border-violet-300/40 shadow-md btn-3d"
                          : "bg-card/90 border-border text-muted-foreground hover:border-slate-500"
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isStartingMatch}
                className="w-full py-3 bg-gradient-to-r from-violet-600 to-rose-600 hover:from-violet-500 hover:to-rose-500 text-white rounded-[4px] font-bold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 btn-3d disabled:opacity-60"
              >
                <Play className="w-4 h-4 fill-white" />
                {isStartingMatch ? "Sealing Case File..." : "Enter Tudor Mansion"}
              </button>
            </form>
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

        {onlineGame.status === "finished" && (
          <div className="bg-amber-500/15 border border-amber-500/40 rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-4 surface-3d">
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h2 className="text-lg font-black text-heading">
                  {onlineGame.winner
                    ? `${winnerPlayer?.username || SUSPECT_META[onlineGame.winner].name} Solved the Mystery!`
                    : "Case Closed"}
                </h2>
                <p className="text-xs text-muted-foreground">Review the Case File solution in the evidence panel.</p>
              </div>
            </div>
            <Link
              href="/clue"
              onClick={handleLeaveGame}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-[4px] text-xs font-bold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Clue
            </Link>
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
                <span className="text-[11px] font-bold uppercase text-violet-600 dark:text-violet-400">{difficulty} AI</span>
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
                <Search className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Investigation Log</h3>
              </div>
              <div ref={feedContainerRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {chatMessages.length === 0 ? (
                  <p className="text-muted-foreground text-[11px] italic">Roll 2d6 and search the rooms...</p>
                ) : (
                  chatMessages.map((msg, i) => (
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
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
