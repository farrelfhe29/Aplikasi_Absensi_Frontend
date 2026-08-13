import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow images from backend server
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;
