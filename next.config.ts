import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Quase todas as telas dependem do usuário logado, então são geradas a cada acesso.
  cacheComponents: false,
  // Envio da foto do Talis na seção "Sobre" (até 5 MB)
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
