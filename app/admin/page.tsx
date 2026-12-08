"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import axios from "axios";
import api from "@/lib/axios";
import { Button } from "../_components/button";
import { clearGameConfigCache } from "@/lib/use-game-config";
import { Input } from "../_components/input";
import { Table } from "../_components/table";
import { 
  Shield, Key, Lock, ArrowLeft, Sparkles, Check, AlertCircle, LayoutGrid, List, LogOut 
} from "lucide-react";

interface GameConfig {
  id: string;
  is_public: boolean;
  modes_enabled: string[];
}

const GAME_NAMES: Record<string, string> = {
  "ludo": "Classic Ludo",
  "snake-ladder": "Snakes & Ladders",
  "go": "Go (Weiqi)",
  "chess": "Royal Chess",
  "tic-tac-toe": "Tic-Tac-Toe",
  "bingo": "Royal Bingo",
  "monopoly": "Monopoly Royale",
  "checkers": "Classic Checkers",
  "shogi": "Royal Shogi",
  "chaturanga": "Chaturanga (Old Rules)",
  "catan": "Settlers of Catan",
  "risk": "Risk (World Domination)",
  "clue": "Clue (Manor Mystery)",
  "backgammon": "Royal Backgammon",
  "carcassonne": "Carcassonne",
  "ticket-to-ride": "Ticket to Ride",
  "azul": "Azul (Royal Mosaic)",
  "cascadia": "Cascadia",
  "gloomhaven": "Gloomhaven (Black Barrow)",
  "brass-birmingham": "Brass: Birmingham",
  "pachisi": "Pachisi",
  "scrabble": "Scrabble",
  "cluedo": "Cluedo (Tudor Close)",
  "jenga": "Jenga Tower"
};

const ADMIN_AUTH_EVENT = "admin-auth-change";

const subscribeAdminAuth = (onStoreChange: () => void) => {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(ADMIN_AUTH_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(ADMIN_AUTH_EVENT, onStoreChange);
  };
};

const getAdminAuthSnapshot = (): boolean =>
  localStorage.getItem("admin_auth") === "true" && Boolean(localStorage.getItem("admin_token"));

const getAdminAuthServerSnapshot = (): boolean => false;

export default function AdminPanel() {
  const [passcode, setPasscode] = useState("");
  const isAuthorized = useSyncExternalStore(
    subscribeAdminAuth,
    getAdminAuthSnapshot,
    getAdminAuthServerSnapshot
  );
  const [authError, setAuthError] = useState("");
  const [configs, setConfigs] = useState<GameConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [confirmAction, setConfirmAction] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post("/admin/login", { passcode });
      setLoading(true);
      localStorage.setItem("admin_token", res.data.token);
      localStorage.setItem("admin_auth", "true");
      window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
      setAuthError("");
    } catch (err) {
      const detail = axios.isAxiosError<{ detail?: string }>(err) ? err.response?.data?.detail : undefined;
      setAuthError(detail || "Incorrect Admin Passcode. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/admin/logout");
    } catch (e) {
      console.error(e);
    }
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_auth");
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
    setPasscode("");
  };

  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;

    const loadConfigs = async () => {
      try {
        const res = await api.get("/admin/configs");
        if (!cancelled) {
          setConfigs(res.data);
        }
      } catch (err) {
        console.error("Failed to fetch game configs:", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadConfigs();
    return () => {
      cancelled = true;
    };
  }, [isAuthorized]);
  const handleSaveConfigs = async (configsToSave = configs) => {
    try {
      setSaveStatus("saving");
      for (const cfg of configsToSave) {
        await api.put(`/admin/configs/${cfg.id}`, {
          is_public: cfg.is_public,
          modes_enabled: cfg.modes_enabled
        });
      }
      clearGameConfigCache();
      setSaveStatus("success");
      setTimeout(() => setSaveStatus(""), 3000);
    } catch (err) {
      console.error("Failed to save configs:", err);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus(""), 3000);
    }
  };

  const handleTogglePublic = (id: string) => {
    const cfg = configs.find(c => c.id === id);
    if (!cfg) return;

    const newConfigs = configs.map(c => c.id === id ? { ...c, is_public: !c.is_public } : c);

    const changedConfig = newConfigs.find(c => c.id === id);

    if (cfg.is_public) {
      // Disabling public -> show modal
      setConfirmAction({
        isOpen: true,
        title: "Disable Game",
        message: `Are you sure you want to disable ${GAME_NAMES[id] || id}? It will be hidden from all users.`,
        onConfirm: () => {
          setConfigs(newConfigs);
          if (changedConfig) handleSaveConfigs([changedConfig]);
          setConfirmAction(null);
        }
      });
    } else {
      setConfigs(newConfigs);
      // Auto-save on enable as well for smooth experience
      if (changedConfig) handleSaveConfigs([changedConfig]);
    }
  };

  const handleToggleMode = (id: string, mode: string) => {
    const cfg = configs.find(c => c.id === id);
    if (!cfg) return;

    const isDisabling = cfg.modes_enabled.includes(mode);
    const newModes = isDisabling 
      ? cfg.modes_enabled.filter(m => m !== mode)
      : [...cfg.modes_enabled, mode];

    const newConfigs = configs.map(c => c.id === id ? { ...c, modes_enabled: newModes } : c);

    const changedConfig = newConfigs.find(c => c.id === id);

    if (isDisabling) {
      // Disabling mode -> show modal
      setConfirmAction({
        isOpen: true,
        title: "Disable Game Mode",
        message: `Are you sure you want to disable ${mode} mode for ${GAME_NAMES[id] || id}?`,
        onConfirm: () => {
          setConfigs(newConfigs);
          if (changedConfig) handleSaveConfigs([changedConfig]);
          setConfirmAction(null);
        }
      });
    } else {
      setConfigs(newConfigs);
      if (changedConfig) handleSaveConfigs([changedConfig]);
    }
  };

  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 relative overflow-hidden select-none">
        {/* 3D Grid Backdrop */}
        <div className="absolute inset-0 arcade-3d-grid pointer-events-none" />
        <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-60" />
        {/* Glow Orbs */}
        <div className="absolute top-[-20%] left-[-10%] w-[60%] aspect-square rounded-full bg-cyan-500/12 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] aspect-square rounded-full bg-indigo-500/12 blur-[120px] pointer-events-none" />

        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-8 surface-3d relative z-10 backdrop-blur-xl">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[5px] bg-gradient-to-b from-cyan-500 to-indigo-700 text-white border border-cyan-300/50 shadow-[0_4px_0_#1e3a8a,0_0_24px_rgba(6,182,212,0.45)] mb-4">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-cyan-600 to-indigo-600 dark:from-cyan-300 dark:to-indigo-400 bg-clip-text text-transparent">
              Admin Settings Locked
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-mono text-[11px] uppercase tracking-wider mt-1.5">System Auth // Enter Admin Passcode</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <Input
              type="password"
              required
              label="Admin Passcode"
              placeholder="Enter passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              leftIcon={<Key className="w-4 h-4 text-zinc-550" />}
              error={authError}
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full"
            >
              Unlock Dashboard
            </Button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground p-4 md:p-8 relative overflow-x-hidden">
      {/* 3D Grid Backdrop */}
      <div className="absolute inset-0 arcade-3d-grid pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-60" />
      {/* Glow Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] aspect-square rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] aspect-square rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-6xl mx-auto z-10 space-y-8 relative">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-cyan-500/20 pb-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-600 dark:from-cyan-300 dark:via-sky-300 dark:to-indigo-400 bg-clip-text text-transparent flex items-center gap-2.5">
              <Shield className="w-7 h-7 text-cyan-500 fill-none" /> Arcade Admin Console
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-mono text-[11px] uppercase tracking-wider">Nexus Control // Dynamic Module &amp; Mode Matrix</p>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <Button
              onClick={handleLogout}
              variant="secondary"
              size="sm"
              leftIcon={<LogOut className="w-4 h-4" />}
              className="flex-1 md:flex-initial text-red-400 hover:text-red-300 border-red-500/20 hover:bg-red-500/10"
            >
              Logout
            </Button>
            <Link href="/" className="flex-1 md:flex-initial">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                className="w-full md:w-auto"
              >
                Exit Console
              </Button>
            </Link>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex justify-between items-center bg-slate-200/75 dark:bg-[#060d1c] p-1.5 border border-slate-300 dark:border-cyan-500/25 rounded-[5px] surface-3d-inset max-w-xs select-none">
          <button
            onClick={() => setViewMode("card")}
            className={`flex-1 py-2 font-mono text-[11px] uppercase tracking-wider font-extrabold rounded-[4px] flex items-center justify-center gap-1.5 transition-all cursor-pointer
              ${viewMode === "card" ? "bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40 surface-3d" : "text-slate-500 hover:text-slate-700 dark:hover:text-cyan-200"}
            `}
          >
            <LayoutGrid className="w-4 h-4" /> Grid Cards
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`flex-1 py-2 font-mono text-[11px] uppercase tracking-wider font-extrabold rounded-[4px] flex items-center justify-center gap-1.5 transition-all cursor-pointer
              ${viewMode === "table" ? "bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-300 border border-slate-300 dark:border-cyan-500/40 surface-3d" : "text-slate-500 hover:text-slate-700 dark:hover:text-cyan-200"}
            `}
          >
            <List className="w-4 h-4" /> Detailed Table
          </button>
        </div>

        {saveStatus === "success" && (
          <div className="text-emerald-400 text-xs font-semibold flex items-center gap-1.5 bg-emerald-500/5 border border-emerald-500/10 p-3.5 rounded-xl max-w-md mx-auto animate-pulse">
            <Check className="w-4 h-4" /> Configurations updated and saved successfully!
          </div>
        )}

        {saveStatus === "error" && (
          <div className="text-red-400 text-xs font-semibold flex items-center gap-1.5 bg-red-500/5 border border-red-500/10 p-3.5 rounded-xl max-w-md mx-auto">
            <AlertCircle className="w-4 h-4" /> Error saving configurations. Check backend connection.
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-zinc-550 text-sm">Loading configurations...</div>
        ) : viewMode === "card" ? (
          /* Cards Grid View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {configs.map((config) => {
              const name = GAME_NAMES[config.id] || config.id;
              const hasAI = config.id !== "monopoly";

              return (
                <div 
                  key={config.id}
                  className={`bg-white/95 dark:bg-[#081122]/90 border rounded-[6px] p-6 flex flex-col justify-between transition-all duration-200 surface-3d
                    ${config.is_public ? "border-slate-300 dark:border-cyan-500/30 hover:border-cyan-500/70 hover:-translate-y-0.5" : "border-slate-200 dark:border-slate-800 opacity-65"}
                  `}
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-center pb-3 border-b border-zinc-200 dark:border-zinc-850">
                      <div>
                        <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white">{name}</h2>
                        <span className="text-[10px] text-zinc-500 font-mono select-all">{config.id}</span>
                      </div>
                      
                      {/* Public Toggle Switch */}
                      <button
                        onClick={() => handleTogglePublic(config.id)}
                        className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-205 cursor-pointer outline-none border border-transparent
                          ${config.is_public ? "bg-emerald-500 dark:bg-emerald-600" : "bg-zinc-300 dark:bg-zinc-800"}
                        `}
                      >
                        <div className={`bg-white w-4 h-4 rounded-full transition-transform duration-205 shadow-sm
                          ${config.is_public ? "translate-x-5.5" : "translate-x-0"}
                        `} />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-[10px] font-bold tracking-wider text-zinc-500 uppercase">Enabled Game Modes</div>
                      
                      <div className="space-y-2">
                        {/* Local Pass & Play Mode */}
                        <label className="flex items-center gap-2.5 cursor-pointer text-xs select-none">
                          <input
                            type="checkbox"
                            checked={config.modes_enabled.includes("local")}
                            onChange={() => handleToggleMode(config.id, "local")}
                            className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-650 bg-zinc-50 dark:bg-zinc-950 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-zinc-900 focus:ring-1"
                          />
                          <span className={config.modes_enabled.includes("local") ? "text-zinc-800 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-500"}>
                            Local Pass & Play
                          </span>
                        </label>

                        {/* Online WebSocket Mode */}
                        <label className="flex items-center gap-2.5 cursor-pointer text-xs select-none">
                          <input
                            type="checkbox"
                            checked={config.modes_enabled.includes("online")}
                            onChange={() => handleToggleMode(config.id, "online")}
                            className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-650 bg-zinc-50 dark:bg-zinc-950 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-zinc-900 focus:ring-1"
                          />
                          <span className={config.modes_enabled.includes("online") ? "text-zinc-800 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-500"}>
                            Online Multiplayer
                          </span>
                        </label>

                        {/* VS Computer / AI Mode */}
                        {hasAI ? (
                          <label className="flex items-center gap-2.5 cursor-pointer text-xs select-none">
                            <input
                              type="checkbox"
                              checked={config.modes_enabled.includes("ai")}
                              onChange={() => handleToggleMode(config.id, "ai")}
                              className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-650 bg-zinc-50 dark:bg-zinc-950 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-zinc-900 focus:ring-1"
                            />
                            <span className={config.modes_enabled.includes("ai") ? "text-zinc-800 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-500"}>
                              VS Computer (AI)
                            </span>
                          </label>
                        ) : (
                          <div className="flex items-center gap-2.5 text-zinc-650 text-xs select-none">
                            <input
                              type="checkbox"
                              disabled
                              checked={false}
                              className="w-4 h-4 rounded border-zinc-200 dark:border-zinc-850 bg-zinc-100 dark:bg-zinc-950 opacity-40"
                            />
                            <span className="italic opacity-50">VS Computer (Not Supported)</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-850 flex justify-between items-center text-[10px]">
                    <span className="text-zinc-500 font-medium">Status:</span>
                    {config.is_public ? (
                      <span className="text-emerald-450 font-bold uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3 h-3 fill-current" /> Public
                      </span>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-650 font-bold uppercase tracking-wider">Hidden / Disabled</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View using Reusable Table Component */
          <Table
            headers={["Game Name", "Identifier Key", "Public Status", "Enabled Modes Config", "Visibility Status"]}
            data={configs}
            renderRow={(config: GameConfig) => {
              const name = GAME_NAMES[config.id] || config.id;
              const hasAI = config.id !== "monopoly";

              return (
                <tr key={config.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/30 transition-colors">
                  <td className="px-5 py-4 font-bold text-zinc-900 dark:text-white text-xs md:text-sm">{name}</td>
                  <td className="px-5 py-4 text-[10px] text-zinc-500 font-mono">{config.id}</td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleTogglePublic(config.id)}
                      className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-205 cursor-pointer outline-none border border-transparent
                        ${config.is_public ? "bg-emerald-500 dark:bg-emerald-600" : "bg-zinc-300 dark:bg-zinc-800"}
                      `}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full transition-transform duration-205 shadow-sm
                        ${config.is_public ? "translate-x-5.5" : "translate-x-0"}
                      `} />
                    </button>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <div className="flex flex-wrap gap-4 items-center">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={config.modes_enabled.includes("local")}
                          onChange={() => handleToggleMode(config.id, "local")}
                          className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-650 bg-zinc-50 dark:bg-zinc-950 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-zinc-900"
                        />
                        <span className={config.modes_enabled.includes("local") ? "text-zinc-800 dark:text-zinc-200 font-semibold" : "text-zinc-400 dark:text-zinc-550"}>Local</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={config.modes_enabled.includes("online")}
                          onChange={() => handleToggleMode(config.id, "online")}
                          className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-650 bg-zinc-50 dark:bg-zinc-950 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-zinc-900"
                        />
                        <span className={config.modes_enabled.includes("online") ? "text-zinc-800 dark:text-zinc-200 font-semibold" : "text-zinc-400 dark:text-zinc-550"}>Online</span>
                      </label>
                      {hasAI ? (
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={config.modes_enabled.includes("ai")}
                            onChange={() => handleToggleMode(config.id, "ai")}
                            className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-650 bg-zinc-50 dark:bg-zinc-950 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-zinc-900"
                          />
                          <span className={config.modes_enabled.includes("ai") ? "text-zinc-800 dark:text-zinc-200 font-semibold" : "text-zinc-400 dark:text-zinc-550"}>AI</span>
                        </label>
                      ) : (
                        <span className="text-[10px] italic text-zinc-400 dark:text-zinc-650">AI Not Supported</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[10px]">
                    {config.is_public ? (
                      <span className="text-emerald-450 font-bold uppercase tracking-wider">Public</span>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-650 font-bold uppercase tracking-wider">Hidden</span>
                    )}
                  </td>
                </tr>
              );
            }}
          />
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmAction?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/35 rounded-[6px] p-6 max-w-md w-full surface-3d space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">{confirmAction.title}</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{confirmAction.message}</p>
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                variant="secondary"
                onClick={() => setConfirmAction(null)}
                className="px-4"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={confirmAction.onConfirm}
                className="px-4 bg-red-600 hover:bg-red-500 hover:border-red-400 text-white border-red-500/50"
              >
                Confirm & Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}