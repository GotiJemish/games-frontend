export type AdPlacement = "home-inline" | "bottom-banner" | "custom";

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

const rawClientId = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ?? "").trim();

/** Returns normalized Google AdSense publisher ID (`ca-pub-...`) when configured. */
export function getAdSenseClientId(): string | null {
  if (!rawClientId) return null;
  if (/^ca-pub-\d{10,20}$/.test(rawClientId)) {
    return rawClientId;
  }
  if (/^pub-\d{10,20}$/.test(rawClientId)) {
    return `ca-${rawClientId}`;
  }
  return null;
}

/** Extracts bare `pub-...` publisher identifier for `ads.txt`. */
export function getAdSensePublisherId(): string | null {
  const client = getAdSenseClientId();
  if (!client) return null;
  return client.replace(/^ca-/, "");
}

export function isAdsEnabled(): boolean {
  const flag = (process.env.NEXT_PUBLIC_ADS_ENABLED ?? "").trim().toLowerCase();
  if (flag === "false" || flag === "0" || flag === "off") return false;
  return true;
}

export function isAdPreviewEnabled(): boolean {
  const preview = (process.env.NEXT_PUBLIC_ADS_PREVIEW ?? "").trim().toLowerCase();
  if (preview === "false" || preview === "0") return false;
  if (preview === "true" || preview === "1") return true;
  return process.env.NODE_ENV !== "production";
}

export function isAdTestMode(): boolean {
  const testMode = (process.env.NEXT_PUBLIC_ADS_TEST_MODE ?? "").trim().toLowerCase();
  if (testMode === "true" || testMode === "1") return true;
  return process.env.NODE_ENV !== "production";
}

export function getDefaultAdSlot(placement: AdPlacement): string {
  switch (placement) {
    case "home-inline":
      return (process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_INLINE ?? "").trim();
    case "bottom-banner":
      return (process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM_BANNER ?? "").trim();
    default:
      return "";
  }
}