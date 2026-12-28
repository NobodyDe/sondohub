import type { Page } from "@playwright/test";
import type {
  AdminApp,
  AdminDashboard,
  AdminUser,
  AdminUserDetail,
  ApiKey,
  AssistenteConfigResposta,
  MyProfile,
  MySession,
} from "@sondohub/contracts";

const DATE = "2026-12-01T12:00:00.000Z";
const ICON = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";

const me: MyProfile = {
  id: "0b8f3c9e-0000-4000-8000-000000000001",
  name: "Pessoa de Teste",
  email: "pessoa.de.teste.com.nome.comprido@example.com",
  avatarUrl: null,
  role: "MASTER",
  updatedAt: DATE,
};

const levels = ["Leitura", "Edição", "Admin"].map((label, index) => ({ level: index + 1, label }));

const apps: AdminApp[] = ["Gêmeo Digital", "CCO Techlab", "Demonstração"].map((name, index) => ({
  id: `app-${index}`,
  slug: `app-${index}`,
  name,
  description: "Descrição do aplicativo com o tamanho de uma frase comum do catálogo.",
  iconUrl: ICON,
  url: "https://aplicativo-com-endereco-comprido.example.com",
  origin: "https://aplicativo-com-endereco-comprido.example.com",
  levels,
  isActive: index !== 2,
  userCount: 12,
}));

const user: AdminUser = {
  ...me,
  isActive: true,
  apps: apps.map(({ slug, name }) => ({ slug, name, level: 1 })),
};
const users: AdminUser[] = [
  user,
  { ...user, id: "user-2", name: "Outra Pessoa com Nome Bem Comprido da Silva", role: "USER", isActive: false },
];
const userDetail: AdminUserDetail = {
  ...user,
  apps: apps.map(({ slug, name }) => ({ slug, name, levels, hasAccess: true, level: 1 })),
};

const apiKeys: ApiKey[] = [
  {
    id: "key-1",
    name: "Integração com o sistema de medição de obras",
    hint: "sk_sondo_1Wj...tQAA",
    createdAt: DATE,
    expiresAt: null,
    lastUsedAt: null,
  },
];

const sessions: MySession[] = [
  { id: "session-1", userAgent: "Mozilla/5.0 (iPhone)", ip: "10.0.0.1", createdAt: DATE, isCurrent: true },
];

const series = Array.from({ length: 12 }, (_, month) => ({
  start: `2026-${String(month + 1).padStart(2, "0")}-01`,
  value: month * 3,
}));
const ranked = users.map(({ id, name, avatarUrl, role }) => ({ id, name, avatarUrl, role, value: 1234 }));
const ranking = { top: ranked, bottom: ranked };

const dashboard: AdminDashboard = {
  period: "30d",
  users: { active: 40, total: 50, createdByMonth: series },
  logins: { total: 300, previous: 250, series },
  sessions: { open: 20, people: 15, desktop: 12, mobile: 8 },
  activation: { everLoggedIn: 40, total: 50 },
  newUsers: { series, previous: 3 },
  appUsers: apps.map(({ slug, name }) => ({ slug, name, users: 9 })),
  grants: { series: series.map(({ start }) => ({ start, bySlug: { "app-0": 2, "app-1": 1 } })), previous: 2 },
  loginHeatmap: Array.from({ length: 7 }, () => Array.from({ length: 24 }, (_, hour) => hour % 5)),
  loginRanking: ranking,
  sessionRanking: ranking,
  appUsage: apps.map(({ slug, name }) => ({
    slug,
    name,
    opens: 30,
    previousOpens: 20,
    clicks: 40,
    previousClicks: 30,
  })),
  attention: { inactive30d: 2, withoutApps: 1, deactivated: 1 },
};

const assistente: AssistenteConfigResposta = {
  autorizado: true,
  habilitado: true,
  habilitadoConfig: true,
  chavePropriaConfigurada: false,
  chaveConfigurada: true,
  voz: "Charon",
  vozes: ["Charon", "Kore"],
  internet: false,
  nome: "Assistente",
  apelido: "",
  modoMic: "aberto",
  chatTexto: true,
  preferencia: "texto",
  podeEditar: true,
};

const RESPONSES: Record<string, unknown> = {
  "/me": me,
  "/me/profile": me,
  "/me/apps": apps,
  "/me/sessions": sessions,
  "/me/api-keys": apiKeys,
  "/admin/users": { items: users, nextCursor: null },
  "/admin/users/summary": { total: 50, masters: 2, admins: 5 },
  "/admin/users/user-2": userDetail,
  "/admin/apps": apps,
  "/admin/apps/app-0": apps[0],
  "/admin/dashboard": dashboard,
  "/assistente/config": assistente,
  "/assistente/regras": { regras: [] },
  "/assistente/regras-globais": { regras: [] },
  "/assistente/memorias": { memorias: [] },
  "/assistente/perguntas": { perguntas: [] },
  "/assistente/auditoria": { registros: [] },
  "/assistente/usuarios/user-2/permissao": { autorizado: true },
};

/** Responde a /api sem servidor nem banco. Rota sem resposta aqui vira 404. */
export async function mockApi(page: Page, { loggedIn = true } = {}) {
  await page.route(
    (url) => url.pathname.startsWith("/api/"),
    (route) => {
      if (!loggedIn) return route.fulfill({ status: 401, json: {} });
      const response = RESPONSES[new URL(route.request().url()).pathname.replace("/api", "")];
      return response ? route.fulfill({ json: response }) : route.fulfill({ status: 404, json: {} });
    },
  );
}
