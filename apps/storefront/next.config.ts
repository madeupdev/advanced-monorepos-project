import path from "node:path";
import type { NextConfig } from "next";
import { validateStorefrontConfiguration } from "./lib/config/server.ts";

validateStorefrontConfiguration();

const nextConfig: NextConfig = {
  // Next.js can add an AGENTS.md file when you run it. This project doesn't use one.
  agentRules: false,
  experimental: { agentUpgrade: false },
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  turbopack: { root: path.resolve(process.cwd(), "../..") },
};

export default nextConfig;
