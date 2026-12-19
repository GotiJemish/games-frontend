import { NextResponse } from "next/server";
import { getAdSensePublisherId } from "@/lib/ads";

export const dynamic = "force-dynamic";

/**
 * Serves Google AdSense `ads.txt` dynamically using `NEXT_PUBLIC_ADSENSE_CLIENT_ID`.
 */
export function GET() {
  const pubId = getAdSensePublisherId();

  if (!pubId) {
    return new NextResponse(
      "# Google AdSense publisher ID not configured.\n# Set NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX in games-frontend/.env\n",
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  return new NextResponse(
    `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    }
  );
}
