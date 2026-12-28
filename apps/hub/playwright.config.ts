import { defineConfig, devices } from "@playwright/test";

const PORT = 5183;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts", // .spec/.test são do Vitest
  fullyParallel: true,
  workers: 4,
  expect: { timeout: 15_000 }, // WebKit no Windows demora a abrir a página com a máquina ocupada
  use: { baseURL: `http://localhost:${PORT}`, screenshot: "only-on-failure" },
  projects: [
    { name: "iphone", use: devices["iPhone 15"] },
    { name: "android", use: devices["Galaxy S24"] },
  ],
  webServer: {
    // Hub compilado: no Vite de dev são mais de 100 módulos por página e os testes em paralelo estouram o tempo.
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
  },
});
