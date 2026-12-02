import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "path";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { defineConfig, loadEnv } from "vite";

const envDir = resolve(import.meta.dirname, "../..");

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // '' = lê todas as variáveis aqui no Node. Só as VITE_* vão para o navegador.
  const env = loadEnv(mode, envDir, "");

  return {
    envDir,
    plugins: [
      {
        enforce: "pre",
        ...mdx({
          providerImportSource: "@mdx-js/react",
          remarkPlugins: [remarkGfm],
          rehypePlugins: [
            rehypeSlug,
            [
              rehypeShiki,
              {
                themes: {
                  light: "github-light",
                  dark: "github-dark-default",
                },
                defaultColor: false,
              },
            ],
          ],
        }),
      },
      react(),
      tailwindcss(),
    ],
    resolve: { alias: { "@": resolve(import.meta.dirname, "src") } },
    server: {
      port: Number(env.HUB_PORT),
      strictPort: true,
      // Front e API no mesmo origin, como vai ser em produção (hub.sondotecnica.com.br/api).
      // ws: true deixa o WebSocket do assistente (/api/assistente/voz) passar pelo proxy.
      proxy: { "/api": { target: `http://localhost:${env.API_PORT}`, ws: true } },
    },
  };
});
