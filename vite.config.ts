import { defineConfig } from "vite";
export default defineConfig({
  base: "/kurts-wrapped/",
  build: { chunkSizeWarningLimit: 800 },
});
