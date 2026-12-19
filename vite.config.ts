import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

const rootDir = __dirname;

export default defineConfig({
  root: path.resolve(rootDir, "src"),
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "src"),
      "@styles": path.resolve(rootDir, "src/styles"),
      "@services": path.resolve(rootDir, "src/services"),
      "@store": path.resolve(rootDir, "src/store"),
      "@features": path.resolve(rootDir, "src/features"),
      "@components": path.resolve(rootDir, "src/components"),
      "@tracks": path.resolve(rootDir, "src/tracks"),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: "modern-compiler",
        loadPaths: [path.resolve(rootDir, "src/styles")],
      },
    },
  },
  build: {
    outDir: path.resolve(rootDir, "dist"),
    emptyOutDir: true,
  },
});
