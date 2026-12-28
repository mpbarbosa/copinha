import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

import pacote from "./package.json" with { type: "json" };

export default defineConfig({
  // Só o `scripts/build.sh` informa commit e horário; em desenvolvimento não há o que carimbar.
  define: {
    __VERSAO__: JSON.stringify(pacote.version),
    __BUILD_SHA__: JSON.stringify(process.env.BUILD_SHA ?? "dev"),
    __BUILD_TIME__: JSON.stringify(process.env.BUILD_TIME ?? null),
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, ".") },
  },
});
