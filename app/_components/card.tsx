"use client";

import React, { memo, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { Sparkles, ArrowUpRight, LucideIcon } from "lucide-react";
import { Button } from "./button";

interface CardProps {
  name: string;
  description: string;
  route: string;
  color: string;
  accentColor: string;
  bgGradient: string;
  borderColor: string;
  shadow: string;
  badge?: string;
  icon?: LucideIcon;
  buttonText?: string;
}

/**
 * 3D interactive arcade card using RAF-throttled direct DOM transform & glare updates
 * so cursor movement runs at native refresh rate with zero React re-renders.
 */
export const Card = memo(function Card({
  name,
  description,
  route,
  color,
  accentColor,
  bgGradient,
  borderColor,
  shadow,
  badge = "Arcade Mode",
  icon: IconComponent,
  buttonText = "Launch Module",
}: CardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pointerPosRef = useRef({ x: 0, y: 0, w: 1, h: 1 });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerPosRef.current = {
      x: (e.clientX - rect.left) / (rect.width || 1),
      y: (e.clientY - rect.top) / (rect.height || 1),
      w: rect.width,
      h: rect.height,
    };

    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const cardEl = cardRef.current;
      const glareEl = glareRef.current;
      if (!cardEl) return;

      const { x, y } = pointerPosRef.current;
      const rx = (0.5 - y) * 8;
      const ry = (x - 0.5) * 9;
      cardEl.style.transitionDuration = "75ms";
      cardEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;

      if (glareEl) {
        glareEl.style.opacity = "1";
        glareEl.style.background = `radial-gradient(300px circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(34, 211, 238, 0.18), transparent 62%)`;
      }
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (cardRef.current) {
      cardRef.current.style.transitionDuration = "220ms";
      cardRef.current.style.transform = "rotateX(0deg) rotateY(0deg) translateY(0px)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }, []);

  return (
    <div style={{ perspective: "1000px" }} className="h-full">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: "rotateX(0deg) rotateY(0deg) translateY(0px)",
          transformStyle: "preserve-3d",
        }}
        className={`relative h-full bg-gradient-to-b from-card to-surface-elevated/95 backdrop-blur-xl border ${borderColor} rounded-[6px] p-7 transition-transform duration-200 ease-out will-change-transform flex flex-col justify-between surface-3d ${shadow} group overflow-hidden`}
      >
        {/* Top Holographic Conduit Bar */}
        <div
          className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${color} opacity-95`}
          aria-hidden
        />

        {/* Subtle HUD Scanline Overlay */}
        <div className="pointer-events-none absolute inset-0 hud-scanlines opacity-70" aria-hidden />

        {/* Dynamic Cyan Holographic Specular Glare */}
        <div
          ref={glareRef}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
          aria-hidden
        />

        {/* 4-Corner HUD Targeting Reticles */}
        <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-cyan-500/50 dark:border-cyan-400/55" aria-hidden />
        <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-cyan-500/50 dark:border-cyan-400/55" aria-hidden />
        <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-cyan-500/40 dark:border-cyan-400/40" aria-hidden />
        <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-cyan-500/40 dark:border-cyan-400/40" aria-hidden />

        <div className="relative z-10" style={{ transform: "translateZ(18px)" }}>
          <div className="flex justify-between items-start gap-3 mb-5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-cyan-500/25 dark:border-cyan-400/25 font-mono text-[10px] font-bold uppercase tracking-widest ${bgGradient} ${accentColor}`}
            >
              <Sparkles className="w-3 h-3" />
              {badge}
            </span>

            {IconComponent && (
              <div
                className={`w-10 h-10 rounded-[5px] bg-gradient-to-br ${color} text-white flex items-center justify-center border border-cyan-200/40 shadow-[0_4px_0_rgba(2,6,23,0.45),0_0_16px_-2px_rgba(6,182,212,0.45)] transition-transform duration-200 group-hover:scale-105`}
              >
                <IconComponent className="w-5 h-5" />
              </div>
            )}
          </div>

          <h2 className="text-xl font-black tracking-tight mb-2.5 text-heading">
            {name}
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed mb-7">
            {description}
          </p>
        </div>

        <Link
          href={route}
          className="relative z-10 block"
          style={{ transform: "translateZ(22px)" }}
        >
          <Button
            variant="primary"
            className={`w-full bg-gradient-to-r ${color} hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-widest rounded-[4px] py-3.5 flex items-center justify-center gap-2 border border-white/25`}
          >
            <span>{buttonText}</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
});
