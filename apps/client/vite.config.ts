import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * Link-preview tags for the public demo build on GitHub Pages. DEMO_URL is the demo's absolute
 * address, ending in a slash; social.png sits next to index.html there.
 */
function demoMeta(url: string | undefined): Plugin {
  const title = "Orbital Foundry: live demo";
  const description =
    "Nine AI agents run a faceless video channel from a pixel-art space station. This demo runs the crew on a local simulation: no keys, no server.";
  return {
    name: "orbital-demo-meta",
    transformIndexHtml() {
      if (!url) return [];
      const meta = (attrs: Record<string, string>) => ({
        tag: "meta",
        attrs,
        injectTo: "head" as const,
      });
      return [
        meta({ name: "description", content: description }),
        meta({ property: "og:type", content: "website" }),
        meta({ property: "og:title", content: title }),
        meta({ property: "og:description", content: description }),
        meta({ property: "og:url", content: url }),
        meta({ property: "og:image", content: `${url}social.png` }),
        meta({ name: "twitter:card", content: "summary_large_image" }),
      ];
    },
  };
}

// The client is a static Vite app. It makes no model or API calls; it talks to the station server
// over WebSocket. Keep provider keys and server code out of it.
export default defineConfig({
  plugins: [react(), tailwindcss(), demoMeta(process.env.DEMO_URL)],
  server: {
    port: 5173,
    strictPort: true,
    // The station server (npm run server) serves the API and the event stream.
    proxy: {
      "/api": "http://127.0.0.1:8787",
      "/ws": { target: "ws://127.0.0.1:8787", ws: true },
    },
  },
  preview: { port: 4173, strictPort: true },
  build: {
    target: "es2023",
    // Phaser alone is about 1.2 MB minified; one chunk is fine for a local app.
    chunkSizeWarningLimit: 2500,
  },
});
