import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lichess1.org",
        pathname: "/assets/piece/**",
      },
    ],
  },
};

export default nextConfig;
