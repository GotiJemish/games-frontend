"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { CluedoBoard, CLUEDO_COLOR_META } from "../_components/CluedoBoard";
import { CLUEDO_COLORS, CluedoBoardState, CluedoColor } from "../_lib/cluedoEngine";
import { User, Play, Award, ArrowLeft, Shield, Search } from "lucide-react";

interface GamePlayer {
  username: string;
  color: CluedoColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: CluedoColor | null;
  winner: CluedoColor | null;
  board_state: CluedoBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function CluedoAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [totalPlayers, setTotalPlayers] = useState(3);
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<CluedoColor>("SCARLET");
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
      setNavbarConfig({ backLabel: "Leave Game", onBackClick: handleLeaveGame, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/cluedo", backLabel: "Back to Cluedo Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/cluedo", backLabel: "Back to Cluedo Lobby", onBackClick: null });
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

  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];

    const wsUrl = getWsUrl(`/cluedo/${gId}/ws?username=${encodeURIComponent(uName)}`);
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
          ...prev.slice(-40),
          { type: data.type, username: data.username, color: data.color, message: data.message },
        ]);
      }
    };

    ws.onclose = () => {
      if (wsRef.current === ws && !intentionalLeaveRef.current) {
        setErrorMsg("Connection lost.");
      }
    };
  };

  const handleStartAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const playerName = username.trim() || "Detective";
    setUsername(playerName);
    setIsStartingMatch(true);
    try {
      const createRes = await api.post<GameState>("/cluedo/createLobby", {
        username: playerName,
        color,
        difficulty,
      });
      const created = createRes.data;

      const remainingColors = CLUEDO_COLORS.filter((c) => c !== color);
      for (let i = 0; i < totalPlayers - 1; i++) {
        await api.post(`/cluedo/${created.id}/add_bot`, {
          difficulty,
          color: remainingColors[i],
        });
      }

      const startRes = await api.post<GameState>(`/cluedo/${created.id}/start`, {
        username: playerName,
      });
      setOnlineGame(startRes.data);
      setIsJoined(true);
      connectWebSocket(created.id, playerName);
    } catch (err: unknown) {
      if (axios.isAxiosError<{ detail?: unknown }>(err)) {
        const d = err.response?.data?.detail;
        const msg =
          typeof d === "string"
            ? d
            : Array.isArray(d)
            ? d.map((x: { msg?: string }) => x?.msg || JSON.stringify(x)).join(", ")
            : d
            ? JSON.stringify(d)
            : err.message;
        setErrorMsg(msg || "Could not start Cluedo match.");
      } else {
        setErrorMsg("Could not start Cluedo match.");
      }
    } finally {
      setIsStartingMatch(false);
    }
  };

  const sendAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    const raw = JSON.stringify({ action: "cluedo_action", action_type: actionType, payload });
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(raw);
    } else {
      pendingWsMessagesRef.current.push(raw);
    }
  };

  if (!isJoined || !onlineGame) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <BackgroundBlur />

        <div className="relative z-10 w-full max-w-md bg-card border border-violet-500/30 rounded-3xl p-7 shadow-2xl space-y-5 surface-3d">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-500/40 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6 text-violet-600 dark:text-violet-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-heading">Cluedo vs. Computer</h1>
            <p className="text-xs text-muted-foreground">Solve Dr. Black&apos;s murder before the AI suspects do.</p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleStartAI} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" /> Detective Name
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Detective"
                className="w-full px-4 py-2.5 rounded-xl bg-card/90 border border-border text-heading text-sm focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Suspects
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {[2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setTotalPlayers(cnt)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      totalPlayers === cnt
                        ? "bg-gradient-to-r from-violet-600 to-pink-600 text-white border-violet-400 btn-3d"
                        : "bg-card/90 border-border text-muted-foreground"
                    }`}
                  >
                    {cnt}P
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" /> AI Difficulty
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2 rounded-xl text-xs font-bold uppercase border ${
                      difficulty === diff
                        ? "bg-gradient-to-r from-pink-600 to-violet-600 text-white border-pink-400 btn-3d"
                        : "bg-card/90 border-border text-muted-foreground"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Choose Suspect
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {CLUEDO_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold border ${
                      color === c
                        ? `${CLUEDO_COLOR_META[c].pill} text-white border-white/50 btn-3d`
                        : "bg-pill-bg border-pill-border text-muted-foreground hover:border-border-strong"
                    }`}
                  >
                    {CLUEDO_COLOR_META[c].name}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isStartingMatch}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 btn-3d"
            >
              <Play className="w-4 h-4" />
              {isStartingMatch ? "Entering Tudor Close..." : "Start Investigation"}
            </button>
          </form>

          <Link
            href="/cluedo"
            className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Cluedo Modes
          </Link>
        </div>
      </main>
    );
  }

  const playerNames: Partial<Record<CluedoColor, string>> = {};
  onlineGame.players.forEach((p) => {
    playerNames[p.color] = p.username;
  });

  const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === color;

  return (
    <main className="flex-1 w-full bg-background text-foreground p-3 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 bg-card/95 border border-border rounded-2xl px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span className={`px-2.5 py-1 rounded-full font-bold text-white ${CLUEDO_COLOR_META[color].pill}`}>
              You: {username} ({CLUEDO_COLOR_META[color].name})
            </span>
            <span className="uppercase text-[11px] font-bold text-violet-600 dark:text-violet-400">
              AI: {difficulty}
            </span>
          </div>
          {onlineGame.winner && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-700 dark:text-amber-300 font-extrabold">
              <Award className="w-3.5 h-3.5" /> Winner: {playerNames[onlineGame.winner] ?? onlineGame.winner}
            </span>
          )}
        </div>

        <CluedoBoard
          boardState={onlineGame.board_state}
          currentTurn={onlineGame.current_turn}
          myColor={color}
          isMyTurn={isMyTurn}
          playerNames={playerNames}
          onAction={sendAction}
        />

        <div className="rounded-2xl bg-card/95 border border-border p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Investigation Feed
          </div>
          <div ref={feedContainerRef} className="max-h-32 overflow-y-auto space-y-1 text-xs text-muted-foreground">
            {chatMessages.map((m, idx) => (
              <div key={idx}>
                <span className="text-violet-600 dark:text-violet-400 font-semibold">{m.username ? `${m.username}: ` : ""}</span>
                <span>{m.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
