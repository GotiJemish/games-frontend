"use client";

import React from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import { Button } from "./button";

interface GameGateProps {
  config: { is_public: boolean } | null;
  loading: boolean;
  children: React.ReactNode;
}

export function GameGate({ config, loading, children }: GameGateProps) {
  // Non-blocking: render children immediately while loading.
  // Only block if config has loaded AND game is explicitly disabled.
  if (!loading && config && !config.is_public) {
    return (
      <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-8 text-center surface-3d backdrop-blur-xl">
          <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-black mb-2 text-zinc-900 dark:text-white">Game Closed</h1>
          <p className="text-zinc-505 dark:text-zinc-400 text-sm mb-6">
            This game has been temporarily disabled by the administrator.
          </p>
          <Link href="/">
            <Button variant="secondary" size="md">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
