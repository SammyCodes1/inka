import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  serverExternalPackages: [
    "@neondatabase/serverless",
    "@react-pdf/renderer",
    "openai",
  ],
};

export default nextConfig;
