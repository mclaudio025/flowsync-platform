import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // Always emit <link rel="manifest"> and metadata synchronously inside <head>
  // so Android Chrome WebAPK installability never misses streamed metadata.
  htmlLimitedBots: /.*/,
  transpilePackages: [
    "@flowsync/design-system",
    "@flowsync/shared-types",
    "@flowsync/tenant-context",
  ],
  headers: async () => [
    {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    },
    {
      source: "/maplibre-gl-worker.mjs",
      headers: [
        { key: "Content-Type", value: "text/javascript; charset=utf-8" },
        { key: "Cache-Control", value: "public, max-age=86400" },
      ],
    },
  ],
};

export default nextConfig;
