import { DiagramFrame, type DiagramShape } from "./RoughCanvas.tsx";

const SHAPES: DiagramShape[] = [
  // Grupo: SondoHub Host (com IA)
  {
    kind: "group",
    x: 20,
    y: 22,
    w: 446,
    h: 320,
    tone: "violet",
    label: "SondoHub (Host Federado — concentra 100% da IA)",
    seed: 71,
  },
  {
    kind: "box",
    x: 40,
    y: 64,
    w: 175,
    h: 74,
    tone: "blue",
    badge: "Voz / Chat",
    title: "Usuário no Hub",
    subtitle: "\"Quantos sensores estão\nonline no Gêmeo?\"",
    seed: 72,
  },
  {
    kind: "box",
    x: 266,
    y: 64,
    w: 180,
    h: 74,
    tone: "violet",
    badge: "Gemini Live",
    title: "AssistenteExecutor",
    subtitle: "Chama tool:\nconsultar_app_filho",
    seed: 73,
  },
  {
    kind: "box",
    x: 266,
    y: 204,
    w: 180,
    h: 112,
    tone: "blue",
    badge: "Timeout 6s",
    title: "FederacaoService",
    subtitle: "1. Checa acesso no DB\n2. Lê <SLUG>_API_URL\n3. Envia X-Api-Key +\n   X-Hub-User-Id",
    seed: 74,
  },
  {
    kind: "box",
    x: 40,
    y: 218,
    w: 175,
    h: 84,
    tone: "amber",
    badge: "Governança",
    title: "Regras + Auditoria",
    subtitle: "Tabela assistente_audit\nFallback se 404/timeout",
    seed: 75,
  },

  // Setas internas no Host
  {
    kind: "arrow",
    x1: 216,
    y1: 100,
    x2: 264,
    y2: 100,
    tone: "violet",
    seed: 76,
  },
  {
    kind: "arrow",
    x1: 356,
    y1: 140,
    x2: 356,
    y2: 200,
    tone: "blue",
    label: "valida acesso",
    labelDx: 50,
    labelDy: 0,
    seed: 77,
  },
  {
    kind: "arrow",
    x1: 264,
    y1: 260,
    x2: 218,
    y2: 260,
    tone: "amber",
    dashed: true,
    seed: 78,
  },

  // Grupo: App Filho (Zero-AI)
  {
    kind: "group",
    x: 590,
    y: 22,
    w: 256,
    h: 320,
    tone: "green",
    label: "App Filho (Zero-AI · R$ 0)",
    seed: 81,
  },
  {
    kind: "box",
    x: 612,
    y: 68,
    w: 212,
    h: 96,
    tone: "green",
    badge: "1 Rota HTTP",
    title: "POST /sondohub/\nassistant/query",
    subtitle: "Valida X-Api-Key (SHA-256)\nEscopa por hubUserId",
    seed: 82,
  },
  {
    kind: "database",
    x: 644,
    y: 220,
    w: 148,
    h: 96,
    tone: "neutral",
    title: "Banco do App",
    subtitle: "SQL direto no domínio\n(contratos, sensores...)",
    seed: 83,
  },
  {
    kind: "arrow",
    x1: 718,
    y1: 166,
    x2: 718,
    y2: 218,
    tone: "green",
    label: "SQL",
    labelDx: 24,
    labelDy: 0,
    seed: 84,
  },

  // Setas HTTP federadas Hub <-> App Filho
  {
    kind: "arrow",
    x1: 448,
    y1: 236,
    x2: 608,
    y2: 102,
    tone: "blue",
    label: "POST + PayloadFederado",
    labelDx: -10,
    labelDy: -16,
    seed: 85,
  },
  {
    kind: "arrow",
    x1: 608,
    y1: 138,
    x2: 448,
    y2: 274,
    tone: "green",
    dashed: true,
    label: "{ ok: true, texto }",
    labelDx: 20,
    labelDy: 18,
    seed: 86,
  },
];

export function McpFederationDiagram() {
  return (
    <DiagramFrame
      title="Protocolo MCP HTTP Federado (SondoHub Host ↔ App Filho Zero-AI)"
      caption="O app filho não precisa de Gemini, nem WebSocket — apenas 1 rota HTTP autenticada por X-Api-Key"
      width={866}
      height={362}
      shapes={SHAPES}
      footer="Para novos apps, basta configurar <SLUG>_API_URL e <SLUG>_API_KEY no .env do Hub — nenhuma alteração de código no SondoHub é necessária."
    />
  );
}
