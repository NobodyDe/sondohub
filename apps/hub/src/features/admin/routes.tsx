import { Navigate, type RouteObject } from "react-router";

/**
 * Tudo debaixo de /admin passa pelo AdminLayout (perfil, guarda de Master e sidebar).
 * Cada tela é um chunk próprio: o `lazy` do router baixa o arquivo antes de trocar de tela,
 * então a tela atual fica visível até a próxima estar pronta (sem piscar fallback).
 */
export const adminRoutes: RouteObject[] = [
  {
    path: "/admin",
    lazy: () => import("./layout/AdminLayout.tsx").then((m) => ({ Component: m.default })),
    children: [
      { index: true, element: <Navigate to="painel" replace /> },
      {
        path: "painel",
        lazy: () => import("./dashboard/pages/dashboard-page.tsx").then((m) => ({ Component: m.DashboardPage })),
      },
      {
        path: "usuarios",
        lazy: () => import("./users/pages/users-list-page.tsx").then((m) => ({ Component: m.UsersListPage })),
      },
      {
        path: "usuarios/novo",
        lazy: () => import("./users/pages/new-user-page.tsx").then((m) => ({ Component: m.NewUserPage })),
      },
      {
        path: "usuarios/:id",
        lazy: () => import("./users/pages/user-detail-page.tsx").then((m) => ({ Component: m.UserDetailPage })),
      },
      {
        path: "aplicativos",
        lazy: () => import("./apps/pages/apps-list-page.tsx").then((m) => ({ Component: m.AppsListPage })),
      },
      {
        path: "aplicativos/novo",
        lazy: () => import("./apps/pages/new-app-page.tsx").then((m) => ({ Component: m.NewAppPage })),
      },
      {
        path: "aplicativos/:id",
        lazy: () => import("./apps/pages/app-detail-page.tsx").then((m) => ({ Component: m.AppDetailPage })),
      },
      {
        path: "assistente",
        lazy: () =>
          import("../assistente/pages/AdminAssistentePage.tsx").then((m) => ({ Component: m.AdminAssistentePage })),
      },
      {
        path: "assistente/regras",
        lazy: () =>
          import("../assistente/pages/AssistenteRegrasPage.tsx").then((m) => ({
            Component: () => <m.AssistenteRegrasPage global />,
          })),
      },
      {
        path: "assistente/auditoria",
        lazy: () =>
          import("../assistente/pages/AdminAssistenteAuditoriaPage.tsx").then((m) => ({
            Component: m.AdminAssistenteAuditoriaPage,
          })),
      },
    ],
  },
];
