import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Five pages, one HTML file each, so each address works on a static host with no server rule.
// A relative base: the site works under any path of that host.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        loop: resolve(import.meta.dirname, "loop/index.html"),
        postmortem: resolve(import.meta.dirname, "post-mortem/index.html"),
        words: resolve(import.meta.dirname, "words/index.html"),
        writeup: resolve(import.meta.dirname, "write-up/index.html"),
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
