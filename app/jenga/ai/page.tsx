"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { JengaTowerBoard, JENGA_COLOR_META } from "../_components/JengaTowerBoard";
import { JENGA_COLORS, JengaBoardState, JengaColor } from "../_lib/jengaEngine";
import { ArrowLeft, Play, Shield, User, Layers } from "lucide-react";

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

export default function JengaAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [totalPlayers, setTotalPlayers] = useState(2);
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<JengaColor>("RED");
  const [isJoined, setIsJoined] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [onlineGame, setOnlineGame] = useState<GameState | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const pendingRef = useRef<string[]>([]);
  const intentionalLeaveRef = useRef(false);

  const handleLeaveGame = useCallback(() => {
    intentionalLeaveRef.current = true;
    pendingRef.current = [];
    wsRef.current?.close();
    setIsJoined(false);
    setOnlineGame(null);
  }, []);

  useEffect(() => {
    if (isJoined) {
      setNavbarConfig({ backLabel: "Leave Game", onBackClick: handleLeaveGame, backHref: null });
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

  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    wsRef.current?.close();
    pendingRef.current = [];

    const ws = new WebSocket(getWsUrl(`/jenga/${gId}/ws?username=${encodeURIComponent(uName)}`));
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
        return;
      }
      if (data.game) {
        setOnlineGame(data.game);
      }
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      if (!intentionalLeaveRef.current) setErrorMsg("Connection lost.");
    };
  };

  const handleStartAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStarting) return;
    setErrorMsg("");
    setIsStarting(true);

    const playerName = username.trim() || "Builder";
    try {
      const createRes = await api.post("/jenga/createLobby", {
        username: playerName,
        color,
        difficulty,
      });
      const gId = createRes.data.id;

      for (let i = 1; i < totalPlayers; i++) {
        await api.post(`/jenga/${gId}/add_bot`, { color: "AUTO", difficulty });
      }

      const startRes = await api.post(`/jenga/${gId}/start`);
      setOnlineGame(startRes.data);
      setIsJoined(true);
      connectWebSocket(gId, playerName);
    } catch (err) {
      let msg = "Failed to start AI Jenga match.";
      if (axios.isAxiosError(err)) {
        const d = err.response?.data?.detail;
        if (typeof d === "string") msg = d;
        else if (Array.isArray(d)) msg = d.map((item) => item?.msg || JSON.stringify(item)).join("; ");
      }
      setErrorMsg(msg);
    } finally {
      setIsStarting(false);
    }
  };

  const sendAction = (actionType: "extract" | "place", payload: Record<string, unknown>) => {
    const raw = JSON.stringify({ action: "jenga_action", action_type: actionType, payload });
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    } else if (ws && ws.readyState === WebSocket.CONNECTING) {
      pendingRef.current.push(raw);
    } else {
      setErrorMsg("Not connected to server.");
    }
  };

  const playerNames: Partial<Record<JengaColor, string>> = {};
  onlineGame?.players.forEach((p) => {
    playerNames[p.color] = p.username;
  });

  const canAct = Boolean(
    onlineGame &&
      onlineGame.status === "playing" &&
      onlineGame.current_turn === color &&
      onlineGame.board_state?.phase !== "collapsed"
  );

  return (
    <div className="min-h-screen relative overflow-hidden py-8 px-4">
      <BackgroundBlur />
      <div className="max-w-6xl mx-auto relative z-10">
        {!isJoined ? (
          <form
            onSubmit={handleStartAI}
            className="max-w-md mx-auto rounded-2xl bg-card/95 border border-border p-6 surface-3d mt-6 flex flex-col gap-4"
          >
            <div className="flex flex-col items-center text-center mb-1">
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 mb-3">
                <Layers className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-black text-heading">Jenga vs. Computer</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Outsteady Computer Builders until they topple the tower.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-200 font-semibold">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
                <User className="w-3.5 h-3.5" /> Your Name
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Builder"
                className="w-full rounded-xl bg-input-bg border border-input-border px-3.5 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Total Players ({totalPlayers})
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setTotalPlayers(cnt)}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      totalPlayers === cnt
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-400"
                        : "bg-pill-bg text-muted-foreground border-pill-border hover:border-border-strong"
                    }`}
                  >
                    {cnt}P
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1.5">
                <Shield className="w-3.5 h-3.5" /> AI Difficulty
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`py-2 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                      difficulty === d
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-400"
                        : "bg-pill-bg text-muted-foreground border-pill-border hover:border-border-strong"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Your Color
              </label>
              <div className="grid grid-cols-3 gap-2">
                {JENGA_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                      color === c
                        ? `${JENGA_COLOR_META[c].badge} border-white shadow-md`
                        : "bg-pill-bg text-muted-foreground border-pill-border hover:border-border-strong"
                    }`}
                  >
                    {JENGA_COLOR_META[c].label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isStarting}
              className="mt-1 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {isStarting ? "Stacking Tower..." : "Start Jenga Match"}
            </button>

            <div className="text-center">
              <Link href="/jenga" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Jenga Modes
              </Link>
            </div>
          </form>
        ) : onlineGame ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-card/90 border border-border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 surface-3d">
              <div className="flex items-center gap-2 text-xs">
                <span className={`px-2.5 py-1 rounded-full font-bold ${JENGA_COLOR_META[color].badge}`}>
                  You: {onlineGame.players.find((p) => p.color === color)?.username} ({JENGA_COLOR_META[color].label})
                </span>
                <span className="text-amber-600 dark:text-amber-300 font-bold uppercase">AI: {difficulty}</span>
              </div>
              <span className="text-xs text-muted-foreground">Room #{onlineGame.id.slice(0, 6)}</span>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-200 font-semibold">
                {errorMsg}
              </div>
            )}

            <JengaTowerBoard
              boardState={onlineGame.board_state}
              playerNames={playerNames}
              myColor={color}
              canAct={canAct}
              onExtract={(blockId, precision) => sendAction("extract", { blockId, precision })}
              onPlace={(slot) => sendAction("place", { slot })}
              onRestart={handleLeaveGame}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

