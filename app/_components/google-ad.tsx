"use client";

import React, { memo, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Megaphone } from "lucide-react";
import {
  AdPlacement,
  getAdSenseClientId,
  getDefaultAdSlot,
  isAdPreviewEnabled,
  isAdsEnabled,
  isAdTestMode,
} from "@/lib/ads";

interface GoogleAdSlotProps {
  /** AdSense ad unit slot ID (`data-ad-slot`). Falls back to env var for `placement`. */
  slotId?: string;
  placement?: AdPlacement;
  format?: "auto" | "horizontal" | "rectangle" | "vertical";
  fullWidthResponsive?: boolean;
  className?: string;
}

/**
 * Policy-compliant, theme-aware Google AdSense display unit for Next.js App Router.
 *
 * - Renders live `<ins class="adsbygoogle">` when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` and a slot ID exist.
 * - Falls back to a sleek HUD-styled setup preview in development (or when `NEXT_PUBLIC_ADS_PREVIEW=true`).
 * - Returns `null` in production if unconfigured so no empty boxes appear.
 */
export const GoogleAdSlot = memo(function GoogleAdSlot({
  slotId,
  placement = "custom",
  format = "auto",
  fullWidthResponsive = true,
  className = "",
}: GoogleAdSlotProps) {
  const clientId = getAdSenseClientId();
  const resolvedSlot = (slotId ?? getDefaultAdSlot(placement)).trim();
  const enabled = isAdsEnabled();
  const showPreview = isAdPreviewEnabled();
  const testMode = isAdTestMode();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  const canRenderLive = enabled && Boolean(clientId) && Boolean(resolvedSlot);

  useEffect(() => {
    if (!canRenderLive) return;
    pushedRef.current = false;

    let rafId = 0;
    const tryPush = () => {
      const container = containerRef.current;
      const ins = insRef.current;
      if (!container || !ins || pushedRef.current) return;

      // AdSense throws if the container has zero width or was already initialized.
      if (container.offsetWidth <= 0) {
        rafId = window.requestAnimationFrame(tryPush);
        return;
      }
      if (ins.getAttribute("data-adsbygoogle-status")) {
        pushedRef.current = true;
        return;
      }

      try {
        pushedRef.current = true;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore transient script-blocked errors (e.g. ad blockers in browser).
      }
    };

    tryPush();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [canRenderLive, clientId, resolvedSlot]);

  if (!enabled) return null;

  if (!canRenderLive) {
    if (!showPreview) return null;

    return (
      <aside
        aria-label="Advertisement slot preview"
        data-ad-placement={placement}
        className={`w-full rounded-[6px] border border-border bg-card/85 surface-3d px-4 py-3 text-xs text-muted-foreground ${className}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-accent-border bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
              <Megaphone className="h-3 w-3" />
              Ad Slot
            </span>
            <span className="font-semibold text-foreground">
              Google AdSense ({placement})
            </span>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            {clientId
              ? `Set NEXT_PUBLIC_ADSENSE_SLOT_${placement === "home-inline" ? "HOME_INLINE" : "BOTTOM_BANNER"}`
              : "Set NEXT_PUBLIC_ADSENSE_CLIENT_ID in .env"}
          </span>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-placement={placement}
      className={`w-full rounded-[6px] border border-border bg-card/80 surface-3d px-3 py-2.5 overflow-hidden ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Advertisement
        </span>
      </div>
      <div ref={containerRef} className="w-full min-w-[280px] min-h-[90px] overflow-hidden">
        <ins
          ref={insRef}
          className="adsbygoogle block w-full"
          style={{ display: "block" }}
          data-ad-client={clientId ?? undefined}
          data-ad-slot={resolvedSlot}
          data-ad-format={format}
          data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
          {...(testMode ? { "data-adtest": "on" } : {})}
        />
      </div>
    </aside>
  );
});

/**
 * Global non-intrusive bottom leaderboard banner shared across public & game routes.
 * Automatically hidden on `/admin` and keyed by route pathname for clean SPA ad refreshes.
 */
export const RouteAdBanner = memo(function RouteAdBanner() {
  const pathname = usePathname() || "/";

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="w-full border-t border-border/60 bg-background/80 backdrop-blur-sm">
      <div className="mx-auto w-full max-w-7xl px-4 py-3 md:px-6">
        <GoogleAdSlot
          key={`route-ad-${pathname}`}
          placement="bottom-banner"
          format="horizontal"
        />
      </div>
    </div>
  );
});
