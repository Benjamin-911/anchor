import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep the dev overlay out of screenshots and screen recordings.
  devIndicators: false,
  // Pin the workspace root: this project lives inside a home directory that has
  // its own stray package-lock.json, which Turbopack would otherwise treat as
  // the root.
  turbopack: {
    root: fileURLToPath(new URL(".", import.meta.url)),
  },
};

export default nextConfig;
