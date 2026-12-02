import { DiagramFrame, type DiagramShape } from "./RoughCanvas.tsx";

const SHAPES: DiagramShape[] = [
  {
    kind: "box",
    x: 24,
    y: 44,
    w: 185,
    h: 82,
    tone: "teal",
    badge: "Navegador",
    title: "Front do App",
    subtitle: "@sondohub/client\ncreateSondoAuth()",
    seed: 41,
  },
  {
    kind: "box",
    x: 330,
    y: 44,
    w: 205,
    h: 82,
    tone: "blue",
    badge: "SondoHub API",
    title: "SsoService + TokenService",
    subtitle: "Valida cookie + Origin\nAssina RS256 (10 min)",
    seed: 42,
  },
  {
    kind: "box",
    x: 648,
    y: 44,
    w: 192,
    h: 82,
    tone: "green",
    badge: "Backend do App",
    title: "API do App Filho",
    subtitle: "@sondohub/server\ncreateTokenVerifier()",
    seed: 43,
  },

  // Passo 1: Front pede token ao Hub
  {
    kind: "arrow",
    x1: 210,
    y1: 72,
    x2: 328,
    y2: 72,
    tone: "blue",
    label: "1. POST /api/sso/token\n(cookie + Origin)",
    labelDy: -24,
    seed: 44,
  },

  // Passo 2: Hub devolve JWT RS256
  {
    kind: "arrow",
    x1: 328,
    y1: 112,
    x2: 210,
    y2: 112,
    tone: "teal",
    dashed: true,
    label: "2. JWT RS256 (aud = slug)",
    labelDy: 18,
    seed: 45,
  },

  // Caixa de decisão 401/403
  {
    kind: "box",
    x: 24,
    y: 222,
    w: 185,
    h: 72,
    tone: "amber",
    badge: "Se 401 ou 403",
    title: "Redireciona / Bloqueia",
    subtitle: "401 → /login?returnTo\n403 → NoAccessError",
    seed: 46,
  },
  {
    kind: "arrow",
    x1: 116,
    y1: 128,
    x2: 116,
    y2: 218,
    tone: "amber",
    dashed: true,
    label: "sem sessão/acesso",
    labelDx: 58,
    labelDy: 0,
    seed: 47,
  },

  // Passo 3: Front chama API do App com Bearer
  {
    kind: "arrow",
    x1: 210,
    y1: 205,
    x2: 646,
    y2: 130,
    tone: "green",
    label: "3. Authorization: Bearer <token do Hub>",
    labelDx: 0,
    labelDy: -16,
    seed: 48,
  },

  // Caixa JWKS
  {
    kind: "box",
    x: 330,
    y: 222,
    w: 205,
    h: 72,
    tone: "violet",
    badge: "Chave Pública",
    title: "/api/.well-known/jwks.json",
    subtitle: "Baixada 1x e mantida\nem cache na memória",
    seed: 49,
  },

  // Passo 4: API do App confere assinatura via JWKS
  {
    kind: "arrow",
    x1: 742,
    y1: 128,
    x2: 538,
    y2: 256,
    tone: "violet",
    dashed: true,
    label: "4. Confere iss, aud, RS256",
    labelDx: 42,
    labelDy: 24,
    seed: 50,
  },
];

export function SsoFlowDiagram() {
  return (
    <DiagramFrame
      title="Fluxo Completo de Autenticação SSO (Cookie Opaco → JWT RS256 → JWKS)"
      caption="O backend do app filho valida o token localmente sem consultar o SondoHub a cada requisição"
      width={864}
      height={322}
      shapes={SHAPES}
      footer="O JWT expira em 10 min; @sondohub/client renova silenciosamente 1 min antes de vencer (RENEW_MARGIN_MS = 60s)."
    />
  );
}
