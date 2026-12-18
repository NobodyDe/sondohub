import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Outlet, RouterProvider, useNavigation } from "react-router";
import { z } from "zod";
import { adminRoutes } from "./features/admin/routes.tsx";
import { assistenteRoutes } from "./features/assistente/routes.tsx";
import { docsRoutes } from "./features/docs/routes.tsx";
import { NotFoundPage } from "./features/not-found/not-found-page.tsx";
import "./index.css";

z.config(z.locales.pt());

// Deploy troca os chunks com a aba aberta: o import antigo dá 404. Recarrega para pegar o index.html novo;
// o intervalo evita laço de recarga se o chunk faltar de verdade.
window.addEventListener("vite:preloadError", () => {
  const ultimaRecarga = Number(sessionStorage.getItem("recarga-chunk-em") ?? 0);
  if (Date.now() - ultimaRecarga < 10_000) return;
  sessionStorage.setItem("recarga-chunk-em", String(Date.now()));
  location.reload();
});

// Não entra na primeira tela: chega num chunk próprio logo depois.
const AssistenteBolinha = lazy(() =>
  import("./features/assistente/components/AssistenteBolinha.tsx").then((m) => ({ default: m.AssistenteBolinha })),
);

/** Rota-mãe sem caminho: o robô do assistente fica dentro do router e aparece em todas as telas logadas. */
function RootLayout() {
  const carregando = useNavigation().state === "loading";
  return (
    <>
      {carregando && (
        <div
          role="progressbar"
          aria-label="Carregando página"
          className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-primary"
        />
      )}
      <Outlet />
      <Suspense fallback={null}>
        <AssistenteBolinha />
      </Suspense>
    </>
  );
}

const router = createBrowserRouter([
  ...docsRoutes,
  {
    element: <RootLayout />,
    // Primeiro acesso: aparece enquanto o chunk da tela pedida chega.
    hydrateFallbackElement: <p className="p-8 text-muted-foreground">Carregando…</p>,
    children: [
      { path: "/", lazy: () => import("./features/launcher/launcher-page.tsx").then((m) => ({ Component: m.LauncherPage })) },
      { path: "/login", lazy: () => import("./features/auth/login-page.tsx").then((m) => ({ Component: m.LoginPage })) },
      {
        path: "/redefinir-senha",
        lazy: () => import("./features/auth/reset-password-page.tsx").then((m) => ({ Component: m.ResetPasswordPage })),
      },
      { path: "/perfil", lazy: () => import("./features/user/edit-user-page.tsx").then((m) => ({ Component: m.EditUserPage })) },
      {
        path: "/desenvolvedor/chaves",
        lazy: () => import("./features/developer/pages/api-keys-page.tsx").then((m) => ({ Component: m.ApiKeysPage })),
      },
      ...assistenteRoutes,
      ...adminRoutes, // /admin/* passa pelo AdminLayout: sidebar e guarda de Master.
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

// 30 s sem refazer a busca ao trocar de tela; mutações continuam invalidando o cache na hora.
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
