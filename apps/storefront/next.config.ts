import type { NextConfig } from "next";
import { validateStorefrontConfiguration } from "./lib/config/server.ts";

validateStorefrontConfiguration();

const nextConfig: NextConfig = {
  // Next.js can add an AGENTS.md file when you run it. This project doesn't use one.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
