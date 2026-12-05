"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import api, { getWsUrl } from "@/lib/axios";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { User, Play, Award, ArrowLeft, Shield } from "lucide-react";

interface GamePlayer {
  username: string;
  color: string;
}

interface GameState {
  id: string;
  status: string; // waiting, playing, finished
  current_turn: string | null;
  winner: string | null;
  board_state: {
    boards: Record<string, number[]>; // "BLUE" | "RED" -> 25 numbers
    crossed: number[];
    difficulty: string;
    player_lines: Record<string, number>;
  };
  players: GamePlayer[];
}

interface ChatMessage {
  type: "system" | "chat" | "move";
  username?: string;
  color?: string;
  message: string;
}

export default function BingoAI() {
  const { setNavbarConfig } = useTheme();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  // Form input states
  const [username, setUsername] = useState("");
  const [color, setColor] = useState("BLUE"); // BLUE or RED
  // const [gameId, setGameId] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);

  // Match states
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
        backHref: "/bingo",
        backLabel: "Back to Bingo Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/bingo",
        backLabel: "Back to Bingo Lobby",
        onBackClick: null,
      });
    };
  }, [isJoined, setNavbarConfig, handleLeaveGame]);

  // Autoscroll feed container without scrolling the outer page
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

  // WS Connect
  const connectWebSocket = (gId: string, uName: string) => {
    intentionalLeaveRef.current = true;
    if (wsRef.current) wsRef.current.close();
    pendingWsMessagesRef.current = [];

    const wsUrl = getWsUrl(`/games/${gId}/ws?username=${encodeURIComponent(uName)}`);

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
        setChatMessages(prev => [...prev, {
          type: "move",
          username: data.username,
          color: data.color,
          message: data.message
        }]);
      } else if (data.type === "chat") {
        setChatMessages(prev => [...prev, {
          type: "chat",
          username: data.username,
          color: data.color,
          message: data.message
        }]);
      } else if (data.type === "system") {
        setChatMessages(prev => [...prev, {
          type: "system",
          message: data.message
        }]);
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
      }
    };
  };

  const handlePlayVsComputer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStartingMatch) return;
    setIsStartingMatch(true);

    const uName = username.trim() || "Player";
    setUsername(uName);
    const myCol = color === "RED" ? "RED" : "BLUE";
    const botCol = myCol === "BLUE" ? "RED" : "BLUE";
    
    try {
      const createRes = await api.post(`games/create`, {
        username: uName,
        color: myCol,
        game_type: "bingo",
        difficulty: difficulty
      });
      const lobby = createRes.data;
      const gId = lobby.id;
      
      await api.post(`games/${gId}/add_bot`, {
        username: `Computer (Bot) ${botCol}`,
        color: botCol
      });
      
      const startRes = await api.post(`games/${gId}/start`);
      
      setOnlineGame(startRes.data);
      setIsJoined(true);
      setChatMessages([]);
      connectWebSocket(gId, uName);
    } catch (err: unknown) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setErrorMsg(detail || "Failed to start bot match");
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleNumberSelect = (num: number) => {
    const ws = wsRef.current;
    if (!ws || !onlineGame) return;
    const serialized = JSON.stringify({
      action: "choose_number",
      number: num
    });
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    } else if (ws.readyState === WebSocket.CONNECTING) {
      pendingWsMessagesRef.current.push(serialized);
    }
  };

  // const handleSendChat = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   if (!wsRef.current || !chatInput.trim()) return;

  //   wsRef.current.send(JSON.stringify({
  //     action: "chat",
  //     message: chatInput.trim()
  //   }));
  //   setChatInput("");
  // };

  // Player info
  const myPlayer = onlineGame?.players.find(p => !p.username.startsWith("Computer (Bot)"));
  const botPlayer = onlineGame?.players.find(p => p.username.startsWith("Computer (Bot)"));

  const myBoard = myPlayer ? onlineGame?.board_state.boards[myPlayer.color] || [] : [];
  const botBoard = botPlayer ? onlineGame?.board_state.boards[botPlayer.color] || [] : [];
  const crossed = onlineGame?.board_state.crossed || [];
  
  const myLines = myPlayer ? onlineGame?.board_state.player_lines[myPlayer.color] || 0 : 0;
  const botLines = botPlayer ? onlineGame?.board_state.player_lines[botPlayer.color] || 0 : 0;

  const getBingoLetters = (linesCount: number) => {
    const letters = ["B", "I", "N", "G", "O"];
    return (
      <div className="flex gap-1.5 justify-center my-2.5">
        {letters.map((l, i) => {
          const isActive = linesCount > i;
          return (
            <span
              key={i}
              className={`w-8 h-8 rounded-[4px] flex items-center justify-center font-mono text-xs font-black transition-all border duration-300
                ${isActive 
                  ? "bg-amber-500 border-amber-300 text-slate-950 shadow-[0_3px_0_#b45309,0_8px_16px_-4px_rgba(245,158,11,0.45)] scale-105" 
                  : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-400 dark:text-slate-600 surface-3d-inset"
                }
              `}
            >
              {l}
            </span>
          );
        })}
      </div>
    );
  };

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
        /* Lobby Configuration Form */
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-blue-500 to-indigo-700 text-white border border-blue-300/40 shadow-[0_4px_0_#1e3a8a,0_12px_24px_-4px_rgba(59,130,246,0.4)] mb-2">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Play vs. Computer</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Single Player // AI Bingo</p>
          </div>

          <form onSubmit={handlePlayVsComputer} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-blue-500" />
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Your Color</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setColor("BLUE")}
                  className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                    color === "BLUE" 
                      ? "bg-gradient-to-b from-blue-500 to-blue-700 text-white border-blue-300/40 btn-3d" 
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-blue-500/50"
                  }`}
                >
                  Blue (First)
                </button>
                <button
                  type="button"
                  onClick={() => setColor("RED")}
                  className={`py-3 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                    color === "RED" 
                      ? "bg-gradient-to-b from-rose-500 to-red-700 text-white border-rose-300/40 btn-3d" 
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-red-500/50"
                  }`}
                >
                  Red (Bot First)
                </button>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${
                      difficulty === diff 
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 border-white/40 text-white btn-3d" 
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300 hover:border-blue-500/50"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/bingo" className="flex-1">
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
                className="flex-[2] bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 disabled:opacity-60 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-blue-300/40 btn-3d transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> {isStartingMatch ? "Starting..." : "Play Game"}
              </button>
            </div>
          </form>
        </div>
      ) : onlineGame ? (
        /* Main Gameplay Panel */
        <div className="w-full max-w-6xl mx-auto z-10 flex flex-col xl:flex-row gap-6 items-stretch justify-center">
          {/* Left: Player Board */}
          <div className="flex-1 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 sm:p-6 surface-3d flex flex-col justify-between items-center text-center">
            <div>
              <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-1">
                Your Board
              </span>
              <h3 className={`text-xl font-black truncate max-w-64 ${myPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}>
                {myPlayer?.username} (You)
              </h3>
              {getBingoLetters(myLines)}
            </div>

            {/* Grid 5x5 */}
            <div className="w-full max-w-sm aspect-square grid grid-cols-5 gap-2 my-5">
              {myBoard.map((num, idx) => {
                const isCrossed = crossed.includes(num);
                const isMyTurn = onlineGame.status === "playing" && onlineGame.current_turn === myPlayer?.color;
                return (
                  <button
                    key={idx}
                    onClick={() => handleNumberSelect(num)}
                    disabled={isCrossed || onlineGame.status === "finished" || !isMyTurn}
                    className={`w-full aspect-square rounded-[4px] border flex items-center justify-center font-mono text-base font-extrabold transition-all duration-200 active:scale-95
                      ${isCrossed 
                        ? myPlayer?.color === "BLUE" 
                          ? "bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 line-through decoration-blue-500 decoration-2" 
                          : "bg-red-500/15 border-red-500/50 text-red-600 dark:text-red-400 line-through decoration-red-500 decoration-2"
                        : isMyTurn 
                          ? "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/25 hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer surface-3d-inset" 
                          : "bg-slate-100/60 dark:bg-[#040914]/50 border-slate-200 dark:border-cyan-500/15 opacity-70 cursor-not-allowed"
                      }
                    `}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Completed Lines: <strong className={myPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}>{myLines}</strong> / 5
            </div>
          </div>

          {/* Middle Column: Status and Logs */}
          <div className="w-full xl:w-72 flex flex-col gap-5 justify-between items-center">
            <div className="w-full bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d text-center space-y-3">
              <span className="inline-block px-2.5 py-0.5 rounded-[3px] bg-blue-500/15 border border-blue-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-blue-700 dark:text-cyan-300">
                BINGO // AI ({difficulty})
              </span>

              {onlineGame.status === "finished" ? (
                <div className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-sm font-black text-amber-700 dark:text-amber-300">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>
                    {onlineGame.winner === "DRAW" ? "It's a Draw!" : `${onlineGame.winner === myPlayer?.color ? "You Won!" : "Computer Wins!"}`}
                  </span>
                </div>
              ) : (
                <div className="font-mono text-xs font-bold flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] surface-3d-inset">
                  {onlineGame.current_turn === botPlayer?.color ? (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                      </span>
                      <span className="text-purple-600 dark:text-purple-400 uppercase tracking-wider">Bot Thinking...</span>
                    </>
                  ) : (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                      </span>
                      <span className="text-blue-600 dark:text-cyan-300 uppercase tracking-wider">Your Turn! Pick #</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Feed logs */}
            <div className="w-full flex-1 min-h-56 max-h-80 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d flex flex-col justify-between">
              <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest border-b border-slate-200 dark:border-cyan-500/20 pb-2">Match Feed</h4>
              <div ref={feedContainerRef} className="flex-1 overflow-y-auto mt-2.5 space-y-1.5 text-[11px] font-semibold pr-1">
                {chatMessages.length === 0 ? (
                  <p className="text-slate-400 dark:text-slate-500 italic">Game has started.</p>
                ) : (
                  chatMessages.map((msg, i) => (
                    <div 
                      key={i} 
                      className={`p-2 rounded-[4px] border break-words
                        ${msg.type === "move" 
                          ? "bg-blue-500/10 text-blue-700 dark:text-cyan-200 border-blue-500/20" 
                          : "bg-slate-100 dark:bg-[#040914] border-slate-200 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                        }
                      `}
                    >
                      {msg.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right: Computer Board */}
          <div className="flex-1 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 sm:p-6 surface-3d flex flex-col justify-between items-center text-center">
            <div>
              <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-1">
                Bot Board
              </span>
              <h3 className={`text-xl font-black truncate max-w-64 ${botPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}>
                {botPlayer?.username}
              </h3>
              {getBingoLetters(botLines)}
            </div>

            {/* Grid 5x5 */}
            <div className="w-full max-w-sm aspect-square grid grid-cols-5 gap-2 my-5">
              {botBoard.map((num, idx) => {
                const isCrossed = crossed.includes(num);
                return (
                  <div
                    key={idx}
                    className={`w-full aspect-square rounded-[4px] border flex items-center justify-center font-mono text-xs font-bold select-none
                      ${isCrossed 
                        ? botPlayer?.color === "BLUE" 
                          ? "bg-blue-500/15 border-blue-500/35 text-blue-600/80 dark:text-blue-400/80 line-through decoration-blue-500/60" 
                          : "bg-red-500/15 border-red-500/35 text-red-600/80 dark:text-red-400/80 line-through decoration-red-500/60"
                        : "bg-slate-100/70 dark:bg-[#040914]/70 border-slate-200 dark:border-cyan-500/15 text-slate-400 dark:text-slate-600"
                      }
                    `}
                  >
                    {num}
                  </div>
                );
              })}
            </div>

            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Completed Lines: <strong className={botPlayer?.color === "BLUE" ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}>{botLines}</strong> / 5
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
