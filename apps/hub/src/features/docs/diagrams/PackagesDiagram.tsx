import { DiagramFrame, type DiagramShape } from "./RoughCanvas.tsx";

const SHAPES: DiagramShape[] = [
  // Topo: contracts
  {
    kind: "box",
    x: 270,
    y: 26,
    w: 300,
    h: 84,
    tone: "violet",
    badge: "Base Compartilhada",
    title: "@sondohub/contracts",
    subtitle: "SondoUser · TokenResponse · LauncherApp\nSchemas Zod compartilhados",
    seed: 61,
  },

  // Esquerda: client
  {
    kind: "group",
    x: 26,
    y: 162,
    w: 365,
    h: 174,
    tone: "teal",
    label: "Frontend do App Integrado (React)",
    seed: 62,
  },
  {
    kind: "box",
    x: 48,
    y: 198,
    w: 320,
    h: 118,
    tone: "teal",
    badge: "Browser · ESM",
    title: "@sondohub/client",
    subtitle: "createSondoAuth({ hubUrl })\nSondoAuthProvider + useSondoAuth()\n<AppLauncher /> (widget ▦ com CSS isolado)",
    seed: 63,
  },

  // Direita: server
  {
    kind: "group",
    x: 448,
    y: 162,
    w: 365,
    h: 174,
    tone: "green",
    label: "Backend do App Integrado (Node / Express)",
    seed: 64,
  },
  {
    kind: "box",
    x: 470,
    y: 198,
    w: 320,
    h: 118,
    tone: "green",
    badge: "Node 24 · jose",
    title: "@sondohub/server",
    subtitle: "createTokenVerifier({ hubUrl, audience })\nsondoAuth() middleware (preenche req.sondoUser)\nCache automático de JWKS RS256",
    seed: 65,
  },

  // Setas contracts -> client e contracts -> server
  {
    kind: "arrow",
    x1: 350,
    y1: 112,
    x2: 230,
    y2: 194,
    tone: "violet",
    label: "tipos TS",
    labelDx: -34,
    labelDy: 0,
    seed: 66,
  },
  {
    kind: "arrow",
    x1: 490,
    y1: 112,
    x2: 610,
    y2: 194,
    tone: "violet",
    label: "tipos TS",
    labelDx: 34,
    labelDy: 0,
    seed: 67,
  },

  // Seta client -> server
  {
    kind: "arrow",
    x1: 370,
    y1: 256,
    x2: 468,
    y2: 256,
    tone: "blue",
    label: "Bearer JWT",
    labelDy: -16,
    seed: 68,
  },
];

export function PackagesDiagram() {
  return (
    <DiagramFrame
      title="Anatomia dos 3 Pacotes Publicados (@sondohub/*)"
      caption="Publicados no GitHub Packages (org @sondohub) e consumidos pelos apps filhos"
      width={840}
      height={356}
      shapes={SHAPES}
      footer="Todos os pacotes têm dependência mínima: @sondohub/client usa apenas fetch nativo; @sondohub/server usa apenas jose."
    />
  );
}
