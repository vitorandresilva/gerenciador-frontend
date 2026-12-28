import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "https://gerenciamento-qwez.onrender.com/";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: apiUrl,
  },
};

export default nextConfig;
