import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // The console is server-rendered, but browsers may reuse the rendered
        // page for six hours without asking the server again.
        source: "/payment-console",
        headers: [
          { key: "Cache-Control", value: "private, max-age=21600" },
        ],
      },
    ];
  },
};

export default nextConfig;
