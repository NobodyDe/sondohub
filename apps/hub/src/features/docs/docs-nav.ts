import {
  BookOpen,
  Blocks,
  Bot,
  Cpu,
  KeyRound,
  Layers,
  PlugZap,
  TableProperties,
  type LucideIcon,
} from "lucide-react";

export type DocPageMeta = {
  slug: string;
  title: string;
  shortTitle?: string;
  description: string;
  section: string;
  badge?: string;
  icon: LucideIcon;
  keywords: string[];
};

export type DocNavGroup = {
  id: string;
  label: string;
  defaultOpen?: boolean;
  items: DocPageMeta[];
};

export const DOC_GROUPS: DocNavGroup[] = [
  {
    id: "intro",
    label: "Começando",
    defaultOpen: true,
    items: [
      {
        slug: "visao-geral",
        title: "Visão Geral do SondoHub",
        shortTitle: "Visão Geral",
        description:
          "Como o portal central conecta usuários, SSO, aplicativos internos e o assistente federado.",
        section: "Começando",
        icon: BookOpen,
        keywords: ["arquitetura", "ecossistema", "hub", "gemeo", "experience", "sondoview"],
      },
    ],
  },
  {
    id: "integracao",
    label: "Integrar um Novo App",
    defaultOpen: true,
    items: [
      {
        slug: "integracao-sondohub",
        title: "1. Modificações no SondoHub",
        shortTitle: "No SondoHub",
        description:
          "O que cadastrar e alterar dentro do SondoHub: catálogo, origens/CORS, níveis e sync server-to-server.",
        section: "Integrar um Novo App",
        badge: "Parte 1",
        icon: Layers,
        keywords: [
          "migration",
          "applications",
          "catalogo",
          "cors",
          "origin",
          "levels",
          "client",
          "admin-users",
          "api-key",
        ],
      },
      {
        slug: "integracao-app",
        title: "2. Modificações no App Integrado",
        shortTitle: "No App Integrado",
        description:
          "Passo a passo no repositório do app filho: SDK client/server, troca de token ou middleware direto, botão Entrar com SondoHub e sync de usuários.",
        section: "Integrar um Novo App",
        badge: "Parte 2",
        icon: PlugZap,
        keywords: [
          "entrar com sondohub",
          "sondoAuth",
          "createTokenVerifier",
          "createSondoAuth",
          "AppLauncher",
          "hub_user_id",
          "sondohubApiKeyMiddleware",
          "github packages",
        ],
      },
    ],
  },
  {
    id: "mcp",
    label: "MCP HTTP Federado",
    defaultOpen: true,
    items: [
      {
        slug: "mcp-federado",
        title: "Integração MCP HTTP Federado",
        shortTitle: "Protocolo & App Filho",
        description:
          "Como conectar o backend do app ao Assistente de IA do SondoHub usando a rota Zero-AI POST /sondohub/assistant/query.",
        section: "MCP HTTP Federado",
        badge: "Zero-AI",
        icon: Bot,
        keywords: [
          "mcp",
          "federacao",
          "assistente",
          "POST /sondohub/assistant/query",
          "X-Api-Key",
          "X-Hub-User-Id",
          "PayloadFederado",
          "timeout",
          "fallback",
        ],
      },
    ],
  },
  {
    id: "fundamentos",
    label: "Conceitos e Referência",
    defaultOpen: true,
    items: [
      {
        slug: "autenticacao-sso",
        title: "Autenticação e SSO (RS256 + JWKS)",
        shortTitle: "Autenticação & SSO",
        description:
          "Como funciona o cookie de sessão opaco, emissão de JWT RS256 por Origin, verificação offline via JWKS e renovação silenciosa.",
        section: "Conceitos e Referência",
        icon: KeyRound,
        keywords: [
          "sso",
          "jwt",
          "rs256",
          "jwks",
          "cookie",
          "session",
          "argon2",
          "origin",
          "audience",
          "issuer",
        ],
      },
      {
        slug: "pacotes",
        title: "Como os Pacotes SDK Funcionam",
        shortTitle: "Pacotes SDK",
        description:
          "Anatomia de @sondohub/contracts, @sondohub/client e @sondohub/server, publicação no GitHub Packages e uso em dev.",
        section: "Conceitos e Referência",
        icon: Blocks,
        keywords: [
          "contracts",
          "client",
          "server",
          "npmrc",
          "github packages",
          "SondoAuthProvider",
          "useSondoAuth",
          "AppLauncher",
          "jose",
        ],
      },
      {
        slug: "referencia-rotas",
        title: "Referência de Rotas, Envs e Erros",
        shortTitle: "Rotas, Envs & Erros",
        description:
          "Guia rápido de endpoints HTTP, headers de segurança, variáveis de ambiente e soluções para erros comuns.",
        section: "Conceitos e Referência",
        icon: TableProperties,
        keywords: [
          "rotas",
          "endpoints",
          "env",
          "variaveis",
          "troubleshooting",
          "erros",
          "401",
          "403",
          "502",
          "cors",
        ],
      },
    ],
  },
];

export const ALL_DOCS: DocPageMeta[] = DOC_GROUPS.flatMap((group) => group.items);

export function findDocBySlug(slug: string | undefined): DocPageMeta | undefined {
  if (!slug) return undefined;
  return ALL_DOCS.find((doc) => doc.slug === slug);
}

export function getAdjacentDocs(slug: string): {
  prev: DocPageMeta | null;
  next: DocPageMeta | null;
} {
  const index = ALL_DOCS.findIndex((doc) => doc.slug === slug);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? ALL_DOCS[index - 1] : null,
    next: index < ALL_DOCS.length - 1 ? ALL_DOCS[index + 1] : null,
  };
}

export { Cpu };
