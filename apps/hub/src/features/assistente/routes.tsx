import type { RouteObject } from "react-router";

/** Telas pessoais do assistente (/assistente/*). As de administração entram em features/admin/routes.tsx. */
export const assistenteRoutes: RouteObject[] = [
  {
    path: "/assistente",
    lazy: () => import("./pages/AssistenteSettingsPage.tsx").then((m) => ({ Component: m.AssistenteSettingsPage })),
  },
  {
    path: "/assistente/regras",
    lazy: () => import("./pages/AssistenteRegrasPage.tsx").then((m) => ({ Component: m.AssistenteRegrasPage })),
  },
  {
    path: "/assistente/memorias",
    lazy: () => import("./pages/AssistenteMemoriasPage.tsx").then((m) => ({ Component: m.AssistenteMemoriasPage })),
  },
  {
    path: "/assistente/perguntas",
    lazy: () => import("./pages/AssistentePerguntasPage.tsx").then((m) => ({ Component: m.AssistentePerguntasPage })),
  },
];
