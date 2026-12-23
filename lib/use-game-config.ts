"use client";

import { useState, useEffect } from "react";
import api from "./axios";

export interface GameConfig {
  id: string;
  is_public: boolean;
  modes_enabled: string[];
}

type ConfigValue = GameConfig | GameConfig[];

// In-memory cache shared across all components using this hook.
// Avoids re-fetching config on every page navigation.
const configCache: Record<string, { data: ConfigValue; timestamp: number }> = {};
const inFlightRequests: Partial<Record<string, Promise<ConfigValue>>> = {};
const CACHE_TTL = 60_000; // 1 minute cache

export function clearGameConfigCache() {
  for (const key in configCache) {
    delete configCache[key];
  }
}

export function useGameConfig(gameId: string): { config: GameConfig | null; loading: boolean };
export function useGameConfig(): { config: GameConfig[] | null; loading: boolean };
export function useGameConfig(gameId?: string): { config: ConfigValue | null; loading: boolean } {
  const [config, setConfig] = useState<ConfigValue | null>(() => {
    // Initialize from cache if available
    const key = gameId || "__all__";
    const cached = configCache[key];
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    return null;
  });
  const [loading, setLoading] = useState(() => {
    const key = gameId || "__all__";
    const cached = configCache[key];
    return !(cached && Date.now() - cached.timestamp < CACHE_TTL);
  });

  useEffect(() => {
    const key = gameId || "__all__";
    const cached = configCache[key];
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return;
    }

    let cancelled = false;
    const url = gameId ? `/admin/configs/${gameId}` : "/admin/configs";

    const request =
      inFlightRequests[key] ??
      (inFlightRequests[key] = api
        .get<ConfigValue>(url)
        .then(res => {
          configCache[key] = { data: res.data, timestamp: Date.now() };
          return res.data;
        })
        .finally(() => {
          delete inFlightRequests[key];
        }));

    request
      .then(data => {
        if (!cancelled) {
          setConfig(data);
        }
      })
      .catch(err => {
        if (!cancelled && gameId) {
          setConfig({
            id: gameId,
            is_public: true,
            modes_enabled: ["local", "online", "ai"],
          });
        }
        console.warn(`Using default config for ${key}:`, err?.message ?? err);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [gameId]);

  return { config, loading };
}
