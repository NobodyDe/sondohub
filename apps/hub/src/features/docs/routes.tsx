import { lazy, Suspense, type ComponentType } from "react";
import { Navigate, type RouteObject } from "react-router";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { DocsLayout } from "./components/DocsLayout.tsx";

const VisaoGeralPage = lazy(() => import("./content/visao-geral.mdx"));
const IntegracaoSondoHubPage = lazy(() => import("./content/integracao-sondohub.mdx"));
const IntegracaoAppPage = lazy(() => import("./content/integracao-app.mdx"));
const McpFederadoPage = lazy(() => import("./content/mcp-federado.mdx"));
const AutenticacaoSsoPage = lazy(() => import("./content/autenticacao-sso.mdx"));
const PacotesPage = lazy(() => import("./content/pacotes.mdx"));
const ReferenciaRotasPage = lazy(() => import("./content/referencia-rotas.mdx"));

function DocPageFallback() {
  return (
    <div className="space-y-4 py-4">
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}

function withSuspense(Page: ComponentType) {
  return (
    <Suspense fallback={<DocPageFallback />}>
      <Page />
    </Suspense>
  );
}

export const docsRoutes: RouteObject[] = [
  {
    path: "/docs",
    element: <DocsLayout />,
    children: [
      { index: true, element: <Navigate to="/docs/visao-geral" replace /> },
      { path: "visao-geral", element: withSuspense(VisaoGeralPage) },
      { path: "integracao-sondohub", element: withSuspense(IntegracaoSondoHubPage) },
      { path: "integracao-app", element: withSuspense(IntegracaoAppPage) },
      { path: "mcp-federado", element: withSuspense(McpFederadoPage) },
      { path: "autenticacao-sso", element: withSuspense(AutenticacaoSsoPage) },
      { path: "pacotes", element: withSuspense(PacotesPage) },
      { path: "referencia-rotas", element: withSuspense(ReferenciaRotasPage) },
      { path: "*", element: <Navigate to="/docs/visao-geral" replace /> },
    ],
  },
];
