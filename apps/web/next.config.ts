import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  transpilePackages: ["@tenon/contracts"],
  // The browser talks to one address, so there is no CORS and the cookie has one origin.
  // A production build keeps the address it was built with.
  rewrites: () =>
    Promise.resolve([
      {
        source: "/api/:path*",
        destination: `${process.env.API_URL ?? "http://localhost:4000"}/api/:path*`,
      },
    ]),
};

export default config;
