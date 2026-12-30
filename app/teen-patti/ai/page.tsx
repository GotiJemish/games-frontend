"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { TeenPattiBoard } from "../_components/TeenPattiBoard";
import {
  TEEN_PATTI_SEATS,
  TeenPattiBoardState,
  TeenPattiSeat,
} from "../_lib/teenPattiEngine";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  User,
} from "lucide-react";

interface GamePlayer {
  username: string;
  color: TeenPattiSeat;
}

interface GameState {
  id: string;
  status: string;
  current_turn: TeenPattiSeat | null;
  winner: string | null;
  board_state: TeenPattiBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function TeenPattiAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [totalPlayers, setTotalPlayers] = useState<number>(4);
  const [username, setUsername] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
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
    setChatMessages([]);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({ backLabel: "Leave Table", onBackClick: handleLeaveGame, backHref: null });
    } else {
      setNavbarConfig({
        backHref: "/teen-patti",
        backLabel: "Back to Teen Patti Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/teen-patti",
        backLabel: "Back to Teen Patti Lobby",
        onBackClick: null,
      });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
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
    wsRef.current?.close();
    pendingRef.current = [];

    const ws = new WebSocket(getWsUrl(`/teen-patti/${gId}/ws?username=${encodeURIComponent(uName)}`));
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
      if (data.message && (data.type === "move" || data.type === "system")) {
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
        setErrorMsg("Connection lost.");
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

  const handlePlayVsComputer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStartingMatch) return;
    setIsStartingMatch(true);
    setErrorMsg("");

    const uName = username.trim() || "Raja";
    setUsername(uName);

    try {
      const createRes = await api.post("teen-patti/createLobby", {
        username: uName,
        color: "PLAYER_1",
        difficulty,
      });
      const gId = createRes.data.id;

      for (let i = 1; i < totalPlayers; i++) {
        await api.post(`teen-patti/${gId}/add_bot`, {
          color: TEEN_PATTI_SEATS[i],
          difficulty,
        });
      }

      const startRes = await api.post(`teen-patti/${gId}/start`);
      setOnlineGame(startRes.data);
      setIsJoined(true);
      connectWebSocket(gId, uName);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(typeof msg === "string" ? msg : "Failed to start Teen Patti AI match");
    } finally {
      setIsStartingMatch(false);
    }
  };

  const game = onlineGame;
  const myPlayer = game?.players.find((p) => p.username === username);
  const mySeat: TeenPattiSeat = myPlayer?.color ?? "PLAYER_1";
  const canAct =
    game?.status === "playing" &&
    game?.board_state?.phase === "playing" &&
    game?.current_turn === mySeat;

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {!isJoined ? (
        <div className="w-full max-w-md bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-purple-600 to-rose-600 text-white shadow-xl mb-3">
              <Sparkles className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-600 dark:from-purple-300 via-rose-500 to-amber-500 bg-clip-text text-transparent">
              Play vs. Computer
            </h1>
            <p className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mt-1">
              Teen Patti // Single Player Table
            </p>
          </div>

          {errorMsg && (
            <div className="bg-red-500/15 border border-red-500/30 text-red-500 p-3 rounded-[5px] flex items-center gap-2 mb-4 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handlePlayVsComputer} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Your Handle
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-surface-subtle border border-border rounded-[4px] px-4 py-2.5 pl-10 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
                <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Table Size ({totalPlayers} Players)
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTotalPlayers(n)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold cursor-pointer ${
                      totalPlayers === n
                        ? "bg-purple-600 text-white border-transparent shadow"
                        : "bg-surface-subtle border-border text-muted-foreground"
                    }`}
                  >
                    {n}P
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Bot Intelligence
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold capitalize cursor-pointer ${
                      difficulty === d
                        ? "bg-rose-600 text-white border-transparent shadow"
                        : "bg-surface-subtle border-border text-muted-foreground"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <Link href="/teen-patti" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-surface-subtle hover:bg-surface-hover text-foreground font-bold rounded-[4px] py-3 flex items-center justify-center gap-2 border border-border cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                disabled={isStartingMatch}
                className="flex-[2] bg-gradient-to-r from-purple-600 to-rose-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />{" "}
                {isStartingMatch ? "Dealing..." : "Deal Cards"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start relative z-10">
          <div>
            {errorMsg && (
              <div className="mb-3 bg-red-500/15 border border-red-500/30 text-red-500 p-3 rounded-[5px] text-xs font-mono">
                {errorMsg}
              </div>
            )}
            {game?.board_state && (
              <TeenPattiBoard
                boardState={game.board_state}
                players={game.players}
                viewerSeat={mySeat}
                canAct={canAct}
                onAction={(act) => sendAction(act)}
              />
            )}
          </div>

          <div className="space-y-4">
            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-heading flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-500" /> AI Table
                </span>
                <button
                  type="button"
                  onClick={() => sendAction("new_hand")}
                  className="px-2.5 py-1 rounded-[4px] bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-300 font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-purple-500/25 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Next Hand
                </button>
              </div>

              {game?.status === "finished" && game.winner && (
                <div className="p-3 rounded-[5px] bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-2">
                  <Award className="w-4 h-4" />
                  <span>
                    Winner: {game.winner} ({game.board_state?.winning_hand_name})
                  </span>
                </div>
              )}
            </div>

            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d flex flex-col h-[360px]">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-heading mb-2.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-500" /> Betting Feed
              </h2>
              <div
                ref={feedRef}
                className="flex-1 overflow-y-auto space-y-1.5 rounded-[4px] border border-border bg-surface-subtle p-3 font-mono text-[11px] text-muted-foreground"
              >
                {chatMessages.length === 0 ? (
                  <div className="text-center py-8 opacity-70">Cards dealt. Blind or See Cards!</div>
                ) : (
                  chatMessages.map((m, idx) => (
                    <div key={idx} className="border-b border-border/50 pb-1 last:border-0">
                      {m.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
