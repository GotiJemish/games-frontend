import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  allowedDevOrigins: ["192.168.1.11", "localhost", "127.0.0.1", "192.168.1.*"],
  experimental: {
    optimizePackageImports: ["lucide-react", "chess.js"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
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
