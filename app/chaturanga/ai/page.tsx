"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { ChaturangaBoard } from "../_components/ChaturangaBoard";
import { ChaturangaBoardState, ChaturangaColor, ChaturangaMove } from "../_lib/chaturangaEngine";
import { User, Play, Award, ArrowLeft, Shield } from "lucide-react";

interface GamePlayer {
  username: string;
  color: ChaturangaColor;
}

interface GameState {
  id: string;
  status: string;
  current_turn: ChaturangaColor | null;
  winner: ChaturangaColor | "DRAW" | null;
  board_state: ChaturangaBoardState;
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function ChaturangaAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<ChaturangaColor>("WHITE");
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
        backHref: "/chaturanga",
        backLabel: "Back to Chaturanga Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/chaturanga",
        backLabel: "Back to Chaturanga Lobby",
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

    const wsUrl = getWsUrl(`/chaturanga/${gId}/ws?username=${encodeURIComponent(uName)}`);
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
    const myCol: ChaturangaColor = color === "BLACK" ? "BLACK" : "WHITE";
    const botCol: ChaturangaColor = myCol === "WHITE" ? "BLACK" : "WHITE";

    try {
      const createRes = await api.post("chaturanga/createLobby", {
        username: uName,
        color: myCol,
        difficulty,
      });
      const gId = createRes.data.id;

      await api.post(`chaturanga/${gId}/add_bot`, {
        username: `Computer (Bot) ${botCol}`,
        color: botCol,
      });

      const startRes = await api.post(`chaturanga/${gId}/start`);
      setOnlineGame(startRes.data);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(gId, uName);
    } catch (err: unknown) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(detail || "Failed to start Chaturanga bot match");
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleMove = (move: ChaturangaMove) => {
    const ws = wsRef.current;
    if (!ws || !onlineGame) return;
    const payload = JSON.stringify({
      action: "move_chaturanga",
      from_pos: move.from_pos,
      to_pos: move.to_pos,
    });
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    } else if (ws.readyState === WebSocket.CONNECTING) {
      pendingWsMessagesRef.current.push(payload);
    } else {
      setErrorMsg("WebSocket disconnected. Please restart the match.");
    }
  };

  const myPlayer = onlineGame?.players.find((p) => !p.username.startsWith("Computer (Bot)"));
  const botPlayer = onlineGame?.players.find((p) => p.username.startsWith("Computer (Bot)"));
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
        <div className="fixed bottom-6 left-6 z-50 bg-red-600 text-white font-semibold py-3 px-5 rounded-[4px] border border-red-400/40 shadow-xl flex items-center gap-2 text-sm">
          <span>{errorMsg}</span>
        </div>
      )}

      {!isJoined ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-amber-500 to-orange-700 text-white border border-amber-300/40 shadow-[0_4px_0_#9a3412,0_12px_24px_-4px_rgba(245,158,11,0.4)] mb-2">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Play vs. Computer</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Old Rules // AI Chaturanga</p>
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
                Your Side
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setColor("WHITE")}
                  className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                    color === "WHITE"
                      ? "bg-gradient-to-b from-amber-500 to-orange-600 text-white border-amber-300/40 btn-3d"
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-amber-500/50"
                  }`}
                >
                  White (First)
                </button>
                <button
                  type="button"
                  onClick={() => setColor("BLACK")}
                  className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                    color === "BLACK"
                      ? "bg-gradient-to-b from-slate-700 to-slate-900 text-white border-slate-400/40 btn-3d"
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-slate-500/50"
                  }`}
                >
                  Black (Bot First)
                </button>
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
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                      difficulty === diff
                        ? "bg-gradient-to-r from-amber-500 to-orange-600 border-white/40 text-white btn-3d"
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-amber-500/50"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/chaturanga" className="flex-1">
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
        <div className="w-full max-w-6xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-6 items-start">
          <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 sm:p-5 surface-3d">
            <ChaturangaBoard
              boardState={onlineGame.board_state}
              currentTurn={onlineGame.current_turn}
              perspective={myPlayer?.color === "BLACK" ? "BLACK" : "WHITE"}
              canInteract={isMyTurn}
              onMove={handleMove}
            />
          </div>

          <div className="flex flex-col gap-4">
            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/15 border border-amber-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                  CHATURANGA // AI ({difficulty})
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Moves: <strong className="text-slate-800 dark:text-cyan-200">{onlineGame.board_state.move_count ?? 0}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-[4px] bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20">
                  <p className="font-mono text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 truncate">
                    {myPlayer?.username || "You"}
                  </p>
                  <p className="font-mono text-xs font-black text-slate-900 dark:text-cyan-50">{myPlayer?.color}</p>
                </div>
                <div className="p-2.5 rounded-[4px] bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20">
                  <p className="font-mono text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400 truncate">
                    {botPlayer?.username || "Bot"}
                  </p>
                  <p className="font-mono text-xs font-black text-slate-900 dark:text-cyan-50">{botPlayer?.color}</p>
                </div>
              </div>

              {onlineGame.status === "finished" ? (
                <div className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-sm font-black text-amber-700 dark:text-amber-300">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>
                    {onlineGame.winner === "DRAW"
                      ? "It's a Draw!"
                      : onlineGame.winner === myPlayer?.color
                        ? "You Won!"
                        : "Computer Wins!"}
                  </span>
                </div>
              ) : (
                <div className="font-mono text-xs font-bold flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] surface-3d-inset">
                  {onlineGame.current_turn === botPlayer?.color ? (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
                      </span>
                      <span className="text-orange-600 dark:text-orange-400 uppercase tracking-wider">Bot Thinking...</span>
                    </>
                  ) : (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                      </span>
                      <span className="text-amber-600 dark:text-amber-300 uppercase tracking-wider">Your Turn</span>
                    </>
                  )}
                  {onlineGame.board_state.in_check && (
                    <span className="ml-1 px-1.5 py-0.5 rounded bg-red-500/20 text-red-600 dark:text-red-400 text-[10px] font-black">
                      CHECK
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                Old Rules Reminder
              </p>
              <p>• Advisor: 1 diagonal · Elephant: 2-diagonal jump</p>
              <p>• Pawn: 1 step only · Checkmate, Stalemate, or Bare King wins</p>
            </div>

            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d flex flex-col h-56">
              <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest border-b border-slate-200 dark:border-cyan-500/20 pb-2">
                Match Feed
              </h4>
              <div ref={feedContainerRef} className="flex-1 overflow-y-auto mt-2.5 space-y-1.5 text-[11px] font-mono pr-1">
                {chatMessages.length === 0 ? (
                  <p className="text-slate-400 dark:text-slate-500 italic">Match started. Select a piece to view legal squares.</p>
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
