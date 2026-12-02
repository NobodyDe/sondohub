import { DiagramFrame, type DiagramShape } from "./RoughCanvas.tsx";

const SHAPES: DiagramShape[] = [
  // Grupo: SondoHub
  {
    kind: "group",
    x: 24,
    y: 22,
    w: 390,
    h: 325,
    tone: "blue",
    label: "SondoHub (Portal Central)",
    seed: 11,
  },
  {
    kind: "box",
    x: 48,
    y: 62,
    w: 160,
    h: 72,
    tone: "blue",
    badge: "React + Vite",
    title: "Hub Frontend",
    subtitle: "Launcher ▦ · Admin · Voz",
    seed: 12,
  },
  {
    kind: "box",
    x: 234,
    y: 62,
    w: 160,
    h: 72,
    tone: "blue",
    badge: "NestJS",
    title: "SondoHub API",
    subtitle: "SSO · JWKS · Assistente",
    seed: 13,
  },
  {
    kind: "database",
    x: 244,
    y: 232,
    w: 140,
    h: 92,
    tone: "neutral",
    title: "PostgreSQL",
    subtitle: "users · apps · sessions",
    seed: 14,
  },
  {
    kind: "box",
    x: 48,
    y: 238,
    w: 160,
    h: 76,
    tone: "violet",
    badge: "IA Central",
    title: "Assistente Host",
    subtitle: "Gemini Live + Federação",
    seed: 15,
  },

  // Setas internas no Hub
  {
    kind: "arrow",
    x1: 208,
    y1: 98,
    x2: 234,
    y2: 98,
    tone: "blue",
    seed: 16,
  },
  {
    kind: "arrow",
    x1: 314,
    y1: 134,
    x2: 314,
    y2: 230,
    tone: "neutral",
    label: "Prisma",
    labelDx: 32,
    labelDy: 0,
    seed: 17,
  },
  {
    kind: "arrow",
    x1: 128,
    y1: 134,
    x2: 128,
    y2: 236,
    tone: "violet",
    label: "WS /voz",
    labelDx: -36,
    labelDy: 0,
    seed: 18,
  },

  // Grupo: Apps Filhos
  {
    kind: "group",
    x: 560,
    y: 22,
    w: 276,
    h: 325,
    tone: "teal",
    label: "Apps Integrados (*.sondotecnica.com)",
    seed: 21,
  },
  {
    kind: "box",
    x: 584,
    y: 62,
    w: 228,
    h: 74,
    tone: "teal",
    badge: "Gêmeo Digital",
    title: "Frontend + API Express",
    subtitle: "sondoAuth() + /sondohub/*",
    seed: 22,
  },
  {
    kind: "box",
    x: 584,
    y: 160,
    w: 228,
    h: 74,
    tone: "green",
    badge: "Experience",
    title: "Frontend + API Node",
    subtitle: "Troca /auth/sondohub + Sync",
    seed: 23,
  },
  {
    kind: "box",
    x: 584,
    y: 256,
    w: 228,
    h: 70,
    tone: "amber",
    badge: "Seu Novo App",
    title: "Front + Backend + Banco",
    subtitle: "SDK + Rota MCP Zero-AI",
    seed: 24,
  },

  // 3 Canais entre Hub e Apps Filhos
  {
    kind: "arrow",
    x1: 396,
    y1: 86,
    x2: 580,
    y2: 86,
    tone: "blue",
    label: "1. SSO (JWT RS256 + JWKS)",
    labelDy: -14,
    seed: 31,
  },
  {
    kind: "arrow",
    x1: 396,
    y1: 186,
    x2: 580,
    y2: 186,
    tone: "green",
    dashed: true,
    label: "2. Sync Usuários (X-Api-Key)",
    labelDy: -14,
    seed: 32,
  },
  {
    kind: "arrow",
    x1: 210,
    y1: 288,
    x2: 580,
    y2: 288,
    tone: "violet",
    label: "3. MCP HTTP (POST /sondohub/assistant/query)",
    labelDx: 66,
    labelDy: -14,
    seed: 33,
  },
];

export function EcosystemDiagram() {
  return (
    <DiagramFrame
      title="Mapa Geral do Ecossistema SondoHub"
      caption="Os 3 canais que conectam o SondoHub aos aplicativos da Sondotécnica"
      width={860}
      height={370}
      shapes={SHAPES}
      footer="1) SSO autentica pessoas no navegador · 2) Sync mantém papéis/acessos em dia · 3) MCP HTTP consulta dados ao vivo sem IA no app filho."
    />
  );
}
