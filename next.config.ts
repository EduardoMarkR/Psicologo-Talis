import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Quase todas as telas dependem do usuário logado, então são geradas a cada acesso.
  cacheComponents: false,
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
