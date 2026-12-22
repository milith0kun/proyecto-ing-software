import type { NextConfig } from "next";
import { construirCabecerasSeguridad } from "./src/lib/cabeceras-seguridad";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: construirCabecerasSeguridad(process.env),
      },
    ];
  },
};

export default nextConfig;
