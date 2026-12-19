import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const rootDir = __dirname;

export default defineConfig({
  plugins: [react()],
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
  test: {
    include: [
      "tests/**/*.test.ts",
      "src/tests/unit-tests/**/*.test.{ts,tsx}",
    ],
  },
});
