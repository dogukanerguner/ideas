import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  // old domain → new brand domain (keeps every deep link, MCP URL and shared /r/… link working)
  async redirects() {
    return [
      { source: "/:path*", has: [{ type: "host", value: "ideas.asveas.com" }], destination: "https://airepo.store/:path*", permanent: true },
      // repos that moved to another owner on GitHub (old /r/ links live in posts and comments)
      { source: "/r/kaomei/:name(stickman-video-director|explainer-video)", destination: "/r/doorlessai/:name", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/mcp", destination: "/api/mcp" },
      { source: "/sse", destination: "/api/mcp" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Headers", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
        ],
      },
    ];
  },
};

export default nextConfig;
