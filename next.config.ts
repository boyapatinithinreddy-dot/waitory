import type { NextConfig } from "next";

const tunnelOrigins = ["*.trycloudflare.com", "*.loca.lt"];

const nextConfig: NextConfig = {
  // Two separate protections both need the tunnel host allow-listed when
  // developing behind ngrok/cloudflared/localtunnel with a different public
  // hostname than the local dev server:
  //   1. allowedDevOrigins guards dev-only resources (HMR websocket, etc).
  //   2. experimental.serverActions.allowedOrigins guards the Server Action
  //      CSRF check specifically.
  // Missing either one causes POSTs to return 200 while silently never
  // invoking the action -- no thrown error, just a page that does nothing.
  // Neither applies to a real deployment, which is reached directly.
  allowedDevOrigins: tunnelOrigins,
  experimental: {
    serverActions: {
      allowedOrigins: tunnelOrigins,
    },
  },
  // The dashboard sidebar's log-out button sits bottom-left; move the dev
  // indicator out of the way so it doesn't overlap it during development.
  devIndicators: {
    position: "bottom-right",
  },
};

export default nextConfig;
