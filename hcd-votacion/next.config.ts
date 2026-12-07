import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Servidor autónomo para la imagen Docker (ver Dockerfile).
  output: "standalone",
  // Casi todo es dinámico (sesión del usuario y datos en vivo): se usa el
  // modelo de renderizado clásico, sin Cache Components.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  devIndicators: false,
  serverExternalPackages: ["@react-pdf/renderer", "exceljs"],
};

export default nextConfig;
