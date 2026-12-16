import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  optimizeDeps: { entries: ["index.html"] },
  publicDir: process.env.LENS_PUBLIC || "public",
  server: { host: "127.0.0.1" },
});
