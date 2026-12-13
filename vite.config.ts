import { defineConfig } from "vite";
import edition from "./wrapped.config.json" with { type: "json" };
export default defineConfig({
  base: "/kurts-wrapped/",
  build: { chunkSizeWarningLimit: 800 },
  plugins: [
    {
      name: "edition-metadata",
      transformIndexHtml(html) {
        return html.replaceAll(
          "__WRAPPED_TAGLINE__",
          `${edition.totalTests} tests. ${edition.weeks} weeks. Questionable sanity.`,
        );
      },
    },
  ],
});
