import { defineConfig } from "vitest/config";

// Só o JS: os .d.ts saem do tsc (tsconfig.build.json).
// Tudo o que não está em "external" vai embutido na dist, inclusive o jose: o app não instala nada além do pacote.
export default defineConfig({
  // Sem isto o JSX sai no modo dev (jsxDEV) e o react/jsx-dev-runtime vai embutido na dist.
  oxc: { jsx: { runtime: "automatic", development: false } },
  build: {
    lib: {
      entry: {
        index: "src/index.ts",
        server: "src/server/index.ts",
        client: "src/client/index.ts",
        react: "src/react/index.ts",
        testing: "src/testing/index.ts",
      },
      formats: ["es"],
    },
    rolldownOptions: {
      // node:* fica como import (o server roda no Node); React é do app (peerDependency).
      external: [/^node:/, "react", "react/jsx-runtime", "react-dom"],
    },
    minify: false,
    target: "es2023",
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
