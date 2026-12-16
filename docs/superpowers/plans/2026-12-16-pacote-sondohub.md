# Pacote `@techlab-sp/sondohub` — plano de implementação (repo sondohub)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar, testar e deixar pronto para publicar o pacote `@techlab-sp/sondohub` dentro do monorepo do hub. O hub também passa a mandar o corpo completo no cadastro dos apps.

**Architecture:**
- O pacote novo fica em `packages/sondohub`, só ESM, com cinco entradas: `.`, `/server`, `/client`, `/react` e `/testing`.
- O Vite 8 (já no workspace) gera o JS com o `jose` embutido, e o `tsc` gera os `.d.ts`.
- O código do front sai de `packages/client` e é movido, não reescrito.
- O hub ganha um workflow de publicação por tag. Os três clients do hub passam a mandar `{ name, email, picture, level }`.

**Tech Stack:** TypeScript ~6.0.3, Node ≥ 22, Vite ^8.3.0 (modo library), Vitest ^4.1.11, jose ^6.2.12 (só no build), Express 5 (só os tipos), NestJS (hub), pnpm 12.

**Spec:** `docs/superpowers/specs/2026-12-16-pacote-sondohub-design.md`. Leia antes de começar: este plano decide o "como" e o spec decide o "o quê".

**Branch:** o checkout atual está em `feat/mail-graph`, com alterações de outra pessoa. Trabalhe num worktree novo, a partir de `origin/main`, na branch `feat/pacote-sondohub`.

**Fora deste plano:** a migração de cada app. Cada uma vira um plano próprio, escrito depois da primeira publicação (seção "Próximos planos").

## Global Constraints

- Nome `@techlab-sp/sondohub`, versão `0.1.0`, `publishConfig.registry` igual a `https://npm.pkg.github.com`. **Sem** o campo `repository` (o repo está em outra conta).
- `"type": "module"`, só ESM, `"engines": { "node": ">=22" }`, `"sideEffects": false`, `"files": ["dist"]`.
- **Zero `dependencies`.** O `jose` fica em `devDependencies` e vai embutido no JS. React é `peerDependency` `^19.0.0`, opcional (`peerDependenciesMeta`).
- **Nenhum `.d.ts` publicado pode citar `jose`.** Para chave, use o tipo `JsonWebKey` de `node:crypto`.
- Os middlewares não importam o Express em runtime. Use só `import type { RequestHandler } from "express"`.
- Imports relativos com `.js` (`module: nodenext`, como em `tsconfig.base.json`).
- Mensagens ao usuário e comentários em português.
- Formato dos erros: `{ message }`. No assistente, `{ ok, texto }`.
- Versões das ferramentas iguais às do workspace: `typescript ~6.0.3`, `vite ^8.3.0`, `vitest ^4.1.11`, `@types/node ^24.13.3`, `@types/express ^5.0.6`, `react ^19.3.1`, `@types/react ^19.3.0`, `jose ^6.2.12`.

## Review Focus

Cinco entradas que o spec implica e que vão acontecer de verdade. Cada uma tem um teste na tarefa dona:

1. **Hub fora do ar ao buscar o JWKS.** O `requireUser` responde 401, sem travar nem dar 500 (Task 3, `"hub inacessível: 401, sem 500"`).
2. **Pedido do hub sem corpo** (`req.body` `undefined`, por exemplo sem `express.json()`). Os handlers respondem 400, sem lançar (Task 4).
3. **`SONDOHUB_API_KEY` com espaço ou quebra de linha no `.env`.** A chave certa no header continua passando (Task 3).
4. **`bearer` em minúsculas ou com espaços a mais.** É aceito (Task 3).
5. **`fn` do app lança algo que não é `Error`, ou um `SondohubError` 5xx.** Vira 500 com `{ message }`, sem vazar detalhe (Task 4).

---

## Estrutura de arquivos

```
packages/sondohub/
  package.json, tsconfig.json (typecheck), tsconfig.build.json (só .d.ts), vite.config.ts (build + test)
  scripts/smoke.mjs                  prova de consumo (dist + tarball em projetos ESM e CJS)
  src/
    index.ts                         só tipos
    types.ts                         SondoUser, TokenResponse, LauncherApp, HubUserSync, AssistantQuery
    hub-url.ts                       normalizeHubUrl (server e client)
    server/
      index.ts                       exporta createSondohub, SondohubError e os tipos
      errors.ts                      SondohubError
      normalize.ts                   isUuid, readHubUser
      verify-token.ts                createTokenVerifier (interno)
      api-key.ts                     isValidApiKey (interno)
      create-sondohub.ts             createSondohub: verifyToken, requireUser, requireApiKey, handle*
      test-utils.ts                  fakeReq, fakeRes (só testes; fora do build)
    client/
      index.ts, create-sondo-auth.ts (movido), exchange-hub-token.ts
    react/
      index.ts, react.tsx (movido), app-launcher.tsx (movido), app-launcher.styles.ts (movido)
    testing/
      index.ts                       createTestHub
apps/api/src/modules/users/app-user-body.ts   corpo comum dos clients do hub
.github/workflows/sdk-publish.yml             publicação por tag
```

---

### Task 1: Esqueleto do pacote, tipos e normalização

**Files:**
- Create: `packages/sondohub/package.json`, `tsconfig.json`, `vite.config.ts` (por enquanto só o bloco `test`)
- Create: `packages/sondohub/src/types.ts`, `src/index.ts`, `src/hub-url.ts`, `src/server/errors.ts`, `src/server/normalize.ts`
- Test: `packages/sondohub/src/server/normalize.test.ts`, `src/hub-url.test.ts`

**Interfaces:**
- Produces:
  - `src/types.ts`:
    - `SondoUser = { id: string; name: string; email: string; picture: string | null; level: number }`
    - `TokenResponse = { accessToken: string; expiresIn: number; user: SondoUser }`
    - `LauncherApp = { slug: string; name: string; description: string; iconUrl: string; url: string }`
    - `HubUserSync = Omit<SondoUser, "level"> & { level: number | null }`
    - `AssistantQuery = { hubUserId: string; email: string | null; name: string | null; level: number | null; levelLabel: string | null; query: string }`
  - `src/index.ts`: `export type * from "./types.js"`.
  - `normalizeHubUrl(url: string): string`: tira espaços das pontas e todas as `/` do fim.
  - `class SondohubError extends Error { readonly status: number; constructor(status: number, message: string) }`, com `name = "SondohubError"`.
  - `isUuid(value: unknown): value is string`.
  - `readHubUser(id: unknown, data: unknown): HubUserSync | null`. Devolve `null` quando:
    - o `id` não é UUID;
    - o `name`, sem espaços nas pontas, fica vazio;
    - o `email`, sem espaços e em minúsculas, não tem `@`;
    - o `level` foi enviado mas não é inteiro ≥ 1.
    
    Quando aceita: `id` em minúsculas, `picture` vazio ou ausente vira `null`, `level` ausente (ou `null`) vira `null`.

- [ ] **Step 1: Esqueleto.** `package.json` com o nome, a versão, `type`, `engines`, `sideEffects`, `files`, `publishConfig`, `peerDependencies` e `peerDependenciesMeta` das Global Constraints, as `devDependencies` listadas lá, e os scripts `"test": "vitest run"` e `"typecheck": "tsc --noEmit"`.
  - `tsconfig.json`: estende `../../tsconfig.base.json`, com `noEmit`, `jsx: "react-jsx"`, `lib: ["ES2023", "DOM"]`, `types: ["node"]` e `include: ["src", "scripts"]`.
  - `vite.config.ts`: `test: { environment: "node", include: ["src/**/*.test.ts"] }`.
  - Rode `pnpm install` na raiz.
- [ ] **Step 2: Testes que falham**

```ts
// src/hub-url.test.ts
expect(normalizeHubUrl(" https://hub.sondotecnica.com// ")).toBe("https://hub.sondotecnica.com");

// src/server/normalize.test.ts
const ID = "11111111-1111-4111-8111-111111111111";
it("normaliza: id e e-mail em minúsculas, nome sem espaços, foto vazia vira null", () =>
  expect(readHubUser(ID.toUpperCase(), { name: " Ana ", email: " Ana@X.com ", picture: "", level: 2 }))
    .toEqual({ id: ID, name: "Ana", email: "ana@x.com", picture: null, level: 2 }));
it("level ausente vira null", () => expect(readHubUser(ID, { name: "Ana", email: "a@x.com" })?.level).toBeNull());
it.each([
  ["id não UUID", "abc", { name: "Ana", email: "a@x.com" }],
  ["nome vazio", ID, { name: "  ", email: "a@x.com" }],
  ["e-mail sem @", ID, { name: "Ana", email: "ana" }],
  ["level 0", ID, { name: "Ana", email: "a@x.com", level: 0 }],
  ["level 1.5", ID, { name: "Ana", email: "a@x.com", level: 1.5 }],
  ["corpo ausente", ID, undefined],
])("recusa: %s", (_, id, data) => expect(readHubUser(id, data)).toBeNull());
```

- [ ] **Step 3: Confira que falham.** Run: `pnpm --filter @techlab-sp/sondohub test`. Expected: FAIL, módulos inexistentes.
- [ ] **Step 4: Implemente** os arquivos listados em Produces.
- [ ] **Step 5: Confira que passam.** Run: `pnpm --filter @techlab-sp/sondohub test && pnpm --filter @techlab-sp/sondohub typecheck`. Expected: PASS, sem erro de tipo.
- [ ] **Step 6: Commit.** `git add packages/sondohub pnpm-lock.yaml && git commit -m "feat(sdk): esqueleto do @techlab-sp/sondohub com tipos e normalização"`

---

### Task 2: `createTestHub` e o verificador do token

**Files:**
- Create: `packages/sondohub/src/testing/index.ts`, `src/server/verify-token.ts`
- Test: `packages/sondohub/src/server/verify-token.test.ts`

**Interfaces:**
- Consumes: `readHubUser`, `normalizeHubUrl`, `SondohubError`, `SondoUser` (Task 1).
- Produces:
  - `createTestHub(options: { hubUrl: string; audience: string }): Promise<TestHub>`
  - `TestHub = { jwks: { keys: JsonWebKey[] }; signToken(claims?: Record<string, unknown>, options?: TestTokenOptions): Promise<string> }`
  - `TestTokenOptions = { aud?: string; iss?: string; exp?: number | null; alg?: "RS256" | "HS256" }`. `exp` é em segundos epoch; `null` omite o `exp`.
  - Valores padrão do token: `sub` (um `randomUUID()`), `name: "Pessoa Teste"`, `email: "pessoa@teste.com"`, `picture: null`, `level: 1`, `iat` agora, `exp` agora + 600, `kid: "test-key"`, `iss: options.hubUrl`, `aud: options.audience`.
    - `claims` sobrescreve os padrões, e um claim `undefined` some do token.
    - `alg: "HS256"` assina com um segredo fixo. Serve para o teste de recusa.
  - `createTokenVerifier(options: { audience: string; hubUrl: string; jwks?: { keys: JsonWebKey[] } }): (token: string) => Promise<SondoUser>`. É interno: não sai no `/server`.
    - Sem `jwks`, usa `createRemoteJWKSet(new URL("/api/.well-known/jwks.json", hubUrl))`, criado uma vez.
    - Com `jwks`, usa `createLocalJWKSet`.
    - Regras: seção 6.3 do spec, itens 1 a 4.
    - Claim inválida: `SondohubError(401, "Token do hub com dados inválidos.")`. Erros do `jose` passam como estão.

- [ ] **Step 1: Testes que falham** (`hubUrl = "http://hub.test"`, `audience = "app"`; o verificador recebe `jwks: hub.jwks`):

```ts
it("token válido devolve o SondoUser normalizado", async () => {
  const token = await hub.signToken({ sub: ID.toUpperCase(), email: "Ana@X.com", name: "Ana", level: 2 });
  expect(await verify(token)).toEqual({ id: ID, name: "Ana", email: "ana@x.com", picture: null, level: 2 });
});
it("hubUrl com / no fim continua batendo com o iss", async () => {
  const v = createTokenVerifier({ audience: "app", hubUrl: "http://hub.test/", jwks: hub.jwks });
  await expect(v(await hub.signToken())).resolves.toMatchObject({ level: 1 });
});
it.each([
  ["aud de outro app", {}, { aud: "outro" }],
  ["iss errado", {}, { iss: "http://outro.test" }],
  ["expirado", {}, { exp: Math.floor(Date.now() / 1000) - 60 }],
  ["sem exp", {}, { exp: null }],
  ["HS256", {}, { alg: "HS256" }],
  ["sub não UUID", { sub: "abc" }, {}],
  ["sem name", { name: undefined }, {}],
  ["level 0", { level: 0 }, {}],
  ["sem level", { level: undefined }, {}],
])("recusa: %s", async (_, claims, options) => {
  await expect(verify(await hub.signToken(claims, options))).rejects.toThrow();
});
it("recusa alg none", async () => {
  const none = new UnsecuredJWT({ sub: ID, name: "Ana", email: "a@x.com", level: 1 })
    .setIssuer("http://hub.test").setAudience("app").setExpirationTime("10m").encode(); // jose, só no teste
  await expect(verify(none)).rejects.toThrow();
});
```

- [ ] **Step 2: Confira que falham.** Run: `pnpm --filter @techlab-sp/sondohub test verify-token`. Expected: FAIL.
- [ ] **Step 3: Implemente** `createTestHub` com `generateKeyPair("RS256", { extractable: true })`, `exportJWK` e `SignJWT` do `jose`. Depois implemente o `createTokenVerifier`.
- [ ] **Step 4: Confira que passam.** Run: `pnpm --filter @techlab-sp/sondohub test && pnpm --filter @techlab-sp/sondohub typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(sdk): verificador do token do hub e createTestHub"` (com `git add` dos arquivos da tarefa).

---

### Task 3: `createSondohub`: `verifyToken`, `requireUser`, `requireApiKey`

**Files:**
- Create: `packages/sondohub/src/server/api-key.ts`, `src/server/create-sondohub.ts`, `src/server/index.ts`, `src/server/test-utils.ts`
- Test: `packages/sondohub/src/server/create-sondohub.test.ts`

**Interfaces:**
- Consumes: `createTokenVerifier`, `createTestHub` (Task 2), `SondohubError`, `readHubUser` (Task 1).
- Produces:
  - `SondohubOptions = { audience: string; hubUrl?: string; apiKey?: string; jwks?: { keys: JsonWebKey[] } }`.
  - `createSondohub(options: SondohubOptions): Sondohub`, onde `Sondohub` é:
    - `verifyToken(token: string): Promise<SondoUser>`;
    - `requireUser: RequestHandler`;
    - `requireApiKey: RequestHandler`;
    - `handleUpsertUser(fn: (user: HubUserSync) => Promise<void>): RequestHandler`;
    - `handleDeactivateUser(fn: (id: string) => Promise<void>): RequestHandler`;
    - `handleAssistantQuery(fn: (query: AssistantQuery) => Promise<string>): RequestHandler`.
    
    Os `handle*` são declarados aqui e implementados na Task 4. Até lá, lançam `"não implementado"`.
  - `declare global { namespace Express { interface Request { sondoUser?: SondoUser } } }` em `create-sondohub.ts`.
  - `isValidApiKey(received: string | undefined, expected: string | undefined): boolean`:
    - tira os espaços das pontas do `expected`, e `expected` vazio dá `false`;
    - compara o SHA-256 dos dois lados com `timingSafeEqual`.
  - `src/server/index.ts` exporta `createSondohub`, `SondohubError` e os tipos `Sondohub`, `SondohubOptions`, `SondoUser`, `HubUserSync`, `AssistantQuery`.
  - `test-utils.ts`:
    - `fakeReq({ headers?, params?, body? })`: o `get(name)` não diferencia maiúsculas.
    - `fakeRes()`: tem `status()` encadeável, `json()` e `end()`, e guarda `statusCode` e `body`.
- Regras:
  - `hubUrl` = `options.hubUrl ?? process.env.HUB_URL`, lido na **primeira** chamada do `verifyToken`. Se estiver vazio, lança `SondohubError(503, "Login pelo SondoHub não configurado.")`. Esse caso não fica em cache: a próxima chamada tenta de novo.
  - A chave esperada é `options.apiKey ?? process.env.SONDOHUB_API_KEY`, lida a cada pedido.
  - `requireUser`:
    - Bearer pela regex `/^Bearer\s+(.+)$/i`, com o token sem espaços nas pontas.
    - Sucesso: `req.sondoUser = user` e `next()`.
    - `SondohubError(503)`: `503 { message }`.
    - Qualquer outro erro: `401 { message: "Não autenticado." }`, mais `console.warn("[sondohub] token recusado:", { code, claim, message })` do erro. Nunca registra nome nem e-mail.
  - `requireApiKey`: chave inválida dá `401 { message: "Chave de API inválida." }`. Chave válida chama `next()`.

- [ ] **Step 1: Testes que falham**

```ts
it("Bearer válido: põe req.sondoUser e chama next", ...)          // req.sondoUser.level === 1, next chamado 1x
it("bearer minúsculo e espaços a mais funcionam", ...)             // header "bearer    <token>  "
it("sem header, ou outro esquema: 401 { message: 'Não autenticado.' }", ...)
it("token de outro app: 401 e o log sem nome nem e-mail", ...)     // console.warn espionado; JSON.stringify(args) sem "pessoa@teste.com"
it("sem HUB_URL: 503 { message: 'Login pelo SondoHub não configurado.' }", ...)  // sem hubUrl e com process.env.HUB_URL apagado
it("hubUrl lido na 1ª chamada, não na criação", ...)               // cria sem hubUrl; depois define process.env.HUB_URL; verifyToken passa (com jwks)
it("hub inacessível: 401, sem 500", ...)                           // hubUrl "http://127.0.0.1:9", sem jwks; timeout do teste 10_000
it.each([["sem chave configurada", undefined, "k"], ["chave errada", "k", "x"], ["sem header", "k", undefined]])
  ("requireApiKey recusa: %s", ...)                               // 401 { message: "Chave de API inválida." }
it("chave do .env com espaço e quebra de linha ainda bate", ...)   // apiKey " k\n", header "k": next chamado
```

- [ ] **Step 2: Confira que falham.** Run: `pnpm --filter @techlab-sp/sondohub test create-sondohub`. Expected: FAIL.
- [ ] **Step 3: Implemente** `api-key.ts`, `create-sondohub.ts`, `index.ts` e `test-utils.ts`.
- [ ] **Step 4: Confira que passam.** Run: `pnpm --filter @techlab-sp/sondohub test && pnpm --filter @techlab-sp/sondohub typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(sdk): createSondohub com requireUser e requireApiKey"`

---

### Task 4: Handlers do cadastro e do assistente

**Files:**
- Modify: `packages/sondohub/src/server/create-sondohub.ts`
- Test: `packages/sondohub/src/server/handlers.test.ts`

**Interfaces:**
- Consumes: `isValidApiKey` (Task 3), `readHubUser`, `isUuid`, `SondohubError` (Task 1), `fakeReq` e `fakeRes` (Task 3).
- Produces: os três `handle*` de verdade. Todos conferem a chave primeiro, como o `requireApiKey`.
  - **`handleUpsertUser(fn)`**:
    - `readHubUser(req.params.id, req.body)`.
    - `null`: `400 { message: "Envie name e email válidos; o id precisa ser um UUID." }`.
    - Senão chama `fn(user)` e responde `204` (`status(204).end()`).
  - **`handleDeactivateUser(fn)`**:
    - `:id` que não é UUID: `400 { message: "O id precisa ser um UUID." }`.
    - Senão chama `fn(id em minúsculas)` e responde `204`.
  - **`handleAssistantQuery(fn)`**: monta o `AssistantQuery`.
    - `hubUserId`: `body.hubUserId ?? header x-hub-user-id`. Precisa ser UUID; vai em minúsculas.
    - `email`: `body.email ?? header x-hub-user-email`, em minúsculas, ou `null`.
    - `name`, `levelLabel`: string sem espaços nas pontas, ou `null`.
    - `level`: inteiro ≥ 1, ou `null`.
    - `query`: string sem espaços nas pontas, cortada em 500 caracteres. Vazia é inválida.
    - Inválido: `400 { ok: false, texto: "Envie hubUserId (UUID) e query." }`.
    - Ok: `200 { ok: true, texto: await fn(q) }`.
  - **Erro do `fn`**:
    - `SondohubError` com status 400–499: esse status e `{ message }` (no assistente, `{ ok: false, texto: message }`).
    - Qualquer outro erro: `console.error("[sondohub] handler falhou:", erro)` e `500 { message: "Erro ao processar o pedido do SondoHub." }` (no assistente, `500 { ok: false, texto: "Não consegui consultar este app agora." }`).

- [ ] **Step 1: Testes que falham**

```ts
it("upsert: chama fn com o usuário normalizado e responde 204", ...)
  // params.id maiúsculo, body { name: " Ana ", email: "ANA@X.COM", level: 2 } → fn({ id, name: "Ana", email: "ana@x.com", picture: null, level: 2 })
it("upsert sem chave: 401 e fn não é chamado", ...)
it.each([["id inválido", "abc", { name: "Ana", email: "a@x.com" }], ["sem corpo", ID, undefined]])
  ("upsert recusa: %s → 400", ...)
it("fn lança SondohubError(409): responde 409 com a mensagem", ...)
it.each([["string", "boom"], ["SondohubError 503", new SondohubError(503, "x")], ["Error", new Error("sql")]])
  ("fn lança %s: 500 genérico, sem vazar a mensagem", ...)         // body.message === "Erro ao processar o pedido do SondoHub."
it("deactivate: 204 com o id em minúsculas; id inválido 400", ...)
it("assistente: hubUserId e e-mail vindos dos headers", ...)       // body { query: " oi " }; headers x-hub-user-id / x-hub-user-email
it("assistente: query cortada em 500 caracteres", ...)             // fn recebe query.length === 500
it("assistente: sem query → 400 { ok: false, texto }", ...)
it("assistente: fn lança → 500 { ok: false, texto: 'Não consegui consultar este app agora.' }", ...)
```

- [ ] **Step 2: Confira que falham.** Run: `pnpm --filter @techlab-sp/sondohub test handlers`. Expected: FAIL ("não implementado").
- [ ] **Step 3: Implemente** os três handlers em `create-sondohub.ts`.
- [ ] **Step 4: Confira que passam.** Run: `pnpm --filter @techlab-sp/sondohub test && pnpm --filter @techlab-sp/sondohub typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(sdk): handlers de cadastro e do assistente"`

---

### Task 5: Front: `/client` e `/react`

**Files:**
- Create (movidos de `packages/client/src`, com os imports trocados para `../types.js` e `../client/create-sondo-auth.js`):
  - `packages/sondohub/src/client/create-sondo-auth.ts`;
  - `src/react/react.tsx`, `src/react/app-launcher.tsx`, `src/react/app-launcher.styles.ts`.
  
  O `packages/client` **continua existindo**: o demo e o front do Gêmeo ainda usam. Ele sai no plano de limpeza.
- Create: `src/client/exchange-hub-token.ts`, `src/client/index.ts`, `src/react/index.ts`
- Test: `packages/sondohub/src/client/exchange-hub-token.test.ts`

**Interfaces:**
- Consumes: `normalizeHubUrl`, `TokenResponse`, `LauncherApp`, `SondoUser` (Task 1).
- Produces:
  - `createSondoAuth({ hubUrl })`: igual ao atual, mas guarda e usa `normalizeHubUrl(hubUrl)`.
  - `class HubExchangeError extends Error { readonly status: number }`.
  - `exchangeHubToken<T>(auth: Pick<SondoAuth, "getAccessToken">, url: string): Promise<T>`:
    - faz `fetch(url, { method: "POST", headers: { Authorization: "Bearer <token>" } })`, sem corpo;
    - 2xx: devolve o JSON;
    - fora do 2xx: `HubExchangeError(status, body.message ?? body.error ?? "A API do app respondeu <status>.")`;
    - falha de rede: `HubExchangeError(0, "Não foi possível falar com a API do app.")`.
  - `/client` exporta: `createSondoAuth`, `NoAccessError`, `SondoAuth`, `exchangeHubToken`, `HubExchangeError` e os tipos `SondoUser`, `TokenResponse`, `LauncherApp`.
  - `/react` exporta: `SondoAuthProvider`, `useSondoAuth`, `useSondoContext`, `AppLauncher`.

- [ ] **Step 1: Testes que falham** (stub de `fetch` com `vi.stubGlobal`, como em `apps/api/src/modules/sondoapp/sondoapp-client.spec.ts`):

```ts
it("manda o token do hub no Bearer e devolve o JSON", ...)        // auth = { getAccessToken: async () => "tk" }; Authorization === "Bearer tk"
it("403 com { message }: HubExchangeError(403, message)", ...)
it("409 com { auth: false, error }: usa o error", ...)
it("sem corpo JSON: mensagem padrão com o status", ...)           // "A API do app respondeu 500."
it("falha de rede: status 0", ...)
it("createSondoAuth tira a / do fim do hubUrl", () =>
  expect(createSondoAuth({ hubUrl: "http://hub.test/" }).hubUrl).toBe("http://hub.test"));
```

- [ ] **Step 2: Confira que falham.** Run: `pnpm --filter @techlab-sp/sondohub test exchange`. Expected: FAIL.
- [ ] **Step 3: Mova** os arquivos e **implemente** o `exchange-hub-token.ts` e os `index.ts`.
- [ ] **Step 4: Confira que passam.** Run: `pnpm --filter @techlab-sp/sondohub test && pnpm --filter @techlab-sp/sondohub typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(sdk): entradas client e react do pacote novo"`

---

### Task 6: Build e prova de consumo

**Files:**
- Modify: `packages/sondohub/vite.config.ts`, `package.json`
- Create: `packages/sondohub/tsconfig.build.json`, `scripts/smoke.mjs`

**Interfaces:**
- Consumes: todas as entradas (Tasks 1–5).
- Produces:
  - `pnpm --filter @techlab-sp/sondohub build` gera `dist/{index,server,client,react,testing}.js` e os `.d.ts` em `dist/**`.
  - `package.json`:
    - `"exports"`, com `types` apontando para `./dist/<entrada>/index.d.ts` (e `./dist/index.d.ts` na raiz) e `default` para `./dist/<entrada>.js`;
    - scripts `"build": "vite build && tsc -p tsconfig.build.json && node -e \"require('node:fs').cpSync('node_modules/jose/LICENSE.md', 'dist/jose.LICENSE.md')\""`, `"dev": "vite build --watch"` e `"smoke": "node scripts/smoke.mjs"`.
    - A cópia do `LICENSE.md` do `jose` cumpre o MIT do código embutido (seção 6.6 do spec). Confira o nome real do arquivo em `node_modules/jose`.
- `vite.config.ts`:
  - `build.lib`: `entry` com as cinco entradas (`index: "src/index.ts"`, `server: "src/server/index.ts"` e assim por diante) e `formats: ["es"]`;
  - `build.rolldownOptions.external: [/^node:/, "react", "react/jsx-runtime", "react-dom"]`;
  - `build.minify: false` e `build.target: "es2023"`.
  
  Tudo o que não é externo, inclusive o `jose`, vai embutido.
- `tsconfig.build.json`:
  - estende `../../tsconfig.base.json`;
  - `rootDir: "src"`, `outDir: "dist"`, `emitDeclarationOnly: true`, `jsx: "react-jsx"`, `lib: ["ES2023", "DOM"]`, `types: ["node"]`;
  - exclui `src/**/*.test.ts` e `src/server/test-utils.ts`.
- `scripts/smoke.mjs` sai com código ≠ 0 no primeiro erro, nesta ordem:
  1. **Confere a `dist`:**
     - nenhum `.js` tem `from "jose"` nem `import("jose")`;
     - nenhum `.d.ts` contém `jose`;
     - `dist/react.js` importa `react/jsx-runtime`;
     - `dist/jose.LICENSE.md` existe;
     - nenhum arquivo de teste foi parar na `dist`.
  2. **Empacota:** `pnpm pack --pack-destination <tmp>`.
  3. **Cria um projeto descartável para cada modo**, `esm` (`"type": "module"`) e `cjs` (sem `type`):
     - `tsconfig` com `module` e `moduleResolution` `nodenext`, `strict` e **`skipLibCheck: false`**, para validar os `.d.ts`;
     - `npm install --no-audit --no-fund` do tarball, mais `typescript@~6.0.3`, `@types/node@^24` e `@types/express@^5`; no `cjs`, também `ts-node@^10.9.2`.
  4. **Escreve o `index.ts`** com uma `async function main()`, sem top-level await, para servir aos dois modos:
     - `createTestHub({ hubUrl: "http://hub.test", audience: "smoke" })`;
     - `createSondohub({ audience: "smoke", hubUrl: "http://hub.test", jwks: hub.jwks })`;
     - `verifyToken(await hub.signToken())`, que precisa devolver `level === 1`;
     - imprime `smoke ok`.
  5. **Roda:** `npx tsc -p .` e depois `node dist/index.js`, que precisa imprimir `smoke ok`. No `cjs`, roda também `npx ts-node index.ts`, com a mesma saída.

- [ ] **Step 1: Configure o build e rode.** Run: `pnpm --filter @techlab-sp/sondohub build`. Expected: os 5 `.js` e os `.d.ts` em `packages/sondohub/dist`.
- [ ] **Step 2: Escreva o `smoke.mjs` e rode.** Run: `pnpm --filter @techlab-sp/sondohub smoke`. Expected: `smoke ok` duas vezes no ESM (tsc + node) e três no CJS (tsc + node + ts-node).
  - Se o CJS falhar no `require(esm)`, **pare**: o spec manda rever a decisão "só ESM" antes de publicar. Leve o erro ao Henrique.
- [ ] **Step 3: Confira que nada quebrou.** Run: `pnpm --filter @techlab-sp/sondohub test && pnpm build`. Expected: PASS. O `pnpm build` da raiz builda o pacote junto.
- [ ] **Step 4: Commit.** `git commit -m "build(sdk): dist ESM com jose embutido e prova de consumo ESM/CJS"`

---

### Task 7: O `@sondohub/contracts` reexporta os tipos do pacote

**Files:**
- Modify:
  - `packages/contracts/src/index.ts`: apaga as definições de `SondoUser`, `LauncherApp` e `TokenResponse` e põe `export type { SondoUser, LauncherApp, TokenResponse } from "@techlab-sp/sondohub";`.
  - `packages/contracts/package.json`: `dependencies` ganha `"@techlab-sp/sondohub": "workspace:*"`.
  - `package.json` da raiz: o script `dev` troca `--filter "@sondohub/*" build` por `--filter "@sondohub/*..." build`. O `...` inclui as dependências, então o pacote builda antes do contracts.
  - `deploy/Dockerfile`: `pnpm --filter @sondohub/contracts build` vira `pnpm --filter "@sondohub/contracts..." build`. Atualize o comentário acima dessa linha.

- [ ] **Step 1: Aplique** as quatro mudanças e rode `pnpm install`.
- [ ] **Step 2: Confira.** Run: `pnpm --filter api exec prisma generate && pnpm build && pnpm test && pnpm lint`. Expected: tudo PASS. É o mesmo portão do `deploy.yml`.
- [ ] **Step 3: Confira a imagem.** Se o Docker estiver disponível, rode `docker build -f deploy/Dockerfile --target api .`. Expected: build termina. Sem Docker, rode `pnpm --filter "@sondohub/contracts..." build` numa cópia limpa (`git clean -xdf` num worktree descartável, depois `pnpm install`). Expected: sem erro.
- [ ] **Step 4: Commit.** `git commit -m "refactor(contracts): tipos do app vêm do @techlab-sp/sondohub"`

---

### Task 8: Workflow de publicação

**Files:**
- Create: `.github/workflows/sdk-publish.yml`

**Interfaces:**
- Consumes: os scripts `build`, `test` e `smoke` do pacote (Task 6).
- Produces:
  - Disparo: `on: push: tags: ["sondohub-v*"]`. O `deploy.yml` só roda em `push` na `main`, então tag não dispara deploy.
  - **Job `smoke`:**
    - `matrix.node: [22, 24]`, `runs-on: ubuntu-latest`, `permissions: { contents: read }`;
    - passos: `actions/checkout@v6`, `pnpm/action-setup@v6`, `actions/setup-node@v6` (com `node-version: ${{ matrix.node }}` e `cache: pnpm`), `pnpm install --frozen-lockfile`, depois `pnpm --filter @techlab-sp/sondohub build`, `test` e `smoke`.
  - **Job `publish`:**
    - `needs: smoke`, Node 24;
    - os mesmos passos de setup e build;
    - um passo que confere a tag:
      ```bash
      VERSION=$(node -p "require('./packages/sondohub/package.json').version")
      [ "$GITHUB_REF_NAME" = "sondohub-v$VERSION" ] || { echo "::error::A tag $GITHUB_REF_NAME não bate com a versão $VERSION do package.json."; exit 1; }
      ```
    - um passo `pnpm config set "//npm.pkg.github.com/:_authToken" "$NODE_AUTH_TOKEN"`, com `env: NODE_AUTH_TOKEN: ${{ secrets.TECHLAB_PACKAGES_TOKEN }}` (pelo `env`, nunca `${{ }}` direto no script, como no `deploy.yml`);
    - `pnpm --filter @techlab-sp/sondohub publish --no-git-checks`. Na tag o HEAD fica destacado, por isso o `--no-git-checks`.
  - Comentários em português explicando cada escolha, no estilo do `deploy.yml`.

- [ ] **Step 1: Escreva** o workflow.
- [ ] **Step 2: Valide o YAML.** Run: `npx --yes yaml@2 valid < .github/workflows/sdk-publish.yml`. Expected: sai com 0, sem saída.
- [ ] **Step 3: Simule o publish.** Run: `pnpm --filter @techlab-sp/sondohub publish --dry-run --no-git-checks`. Expected: o destino é `npm.pkg.github.com`, e o tarball tem só `dist/**` e `package.json`.
- [ ] **Step 4: Commit.** `git commit -m "ci(sdk): publicar @techlab-sp/sondohub no GitHub Packages por tag"`

---

### Task 9: O hub manda o corpo completo no cadastro

**Files:**
- Create: `apps/api/src/modules/users/app-user-body.ts`
- Modify:
  - `apps/api/src/modules/gemeo/gemeo-client.ts`;
  - `apps/api/src/modules/experience/experience-client.ts`;
  - `apps/api/src/modules/sondoapp/sondoapp-client.ts`;
  - `apps/api/src/modules/users/admin-users.service.ts`.
- Test:
  - `apps/api/src/modules/gemeo/gemeo-client.spec.ts` (novo, no padrão do `sondoapp-client.spec.ts`);
  - `apps/api/src/modules/experience/experience-client.spec.ts`;
  - `apps/api/src/modules/sondoapp/sondoapp-client.spec.ts`;
  - `apps/api/src/modules/users/admin-users.service.spec.ts`.

**Interfaces:**
- Produces:
  - `type AppUser = { name: string; email: string; avatarUrl?: string | null }`.
  - `appUserBody(user: AppUser, level: number): { name: string; email: string; picture: string | null; level: number }`, com `picture = user.avatarUrl ?? null`. É uma função pura, sem import do Nest.
  - Novas assinaturas:
    - `GemeoClient.upsertUser(id: string, user: AppUser, level: number)`;
    - `ExperienceClient.upsertUser(id: string, user: AppUser, level: number)`;
    - `SondoAppClient.upsertUser(id: string, user: AppUser, level: number)`.
  - Corpo do PUT de cada um (o campo antigo continua, seção 6.5 do spec):
    - Gêmeo: `{ role, ...appUserBody(user, level) }`;
    - Experience: `{ adm, ...appUserBody(user, level) }`;
    - SondoApp: `appUserBody(user, level)`.
  - A validação de nível de cada client fica como está: `400` antes de chamar o app.
- Chamadas no `admin-users.service.ts`:
  - **`create`:**
    - Gêmeo e Experience recebem `data` e o nível do próprio grant.
    - O SondoApp recebe `data` e o nível do primeiro grant cujo slug esteja em `SHARED_ROW_SLUGS`.
  - **`setAppLevel`:** os três recebem `user` e o `level` do pedido.
  - **`removeApp`**, na reativação depois de tirar o SondoApp: `user` e o nível do SondoView, `user.apps.find((a) => a.slug === SONDOVIEW_SLUG)!.level`. O `hasAccess` logo acima garante que ele existe.

- [ ] **Step 1: Testes que falham**

```ts
// gemeo-client.spec.ts (env mockado: GDS_APY_KEY)
it("PUT com role e o corpo completo", ...)   // upsertUser(ID, { name: "Ana", email: "a@x.com", avatarUrl: "https://x/a.png" }, 2)
  // body === { role: "ADMIN", name: "Ana", email: "a@x.com", picture: "https://x/a.png", level: 2 }
it("nível 4 não existe no Gêmeo: 400 e não chama o fetch", ...)
// experience-client.spec.ts: o teste do PUT passa a esperar { name, email, adm: 1, picture: null, level: 1 }
// sondoapp-client.spec.ts: "PUT com a chave e o corpo completo" espera { name, email, picture: null, level: 1 }
// admin-users.service.spec.ts:
//   toHaveBeenCalledWith(ID, expect.anything()) vira toHaveBeenCalledWith(ID, expect.anything(), <nível do caso>);
//   novo: "tirar o SondoApp de quem tem SondoView reativa com o nível do SondoView"
```

- [ ] **Step 2: Confira que falham.** Run: `pnpm --filter api test -- gemeo-client experience-client sondoapp-client admin-users`. Expected: FAIL.
- [ ] **Step 3: Implemente** o `app-user-body.ts`, as três assinaturas e as chamadas no service.
- [ ] **Step 4: Confira que passam.** Run: `pnpm --filter api test && pnpm --filter api build && pnpm lint`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(users): hub manda name, email, picture e level no cadastro dos apps"`

---

## Depois do merge: passos manuais (Henrique)

Envolvem tokens e configurações da org. Ninguém além do Henrique faz estes passos.

1. **Confira** se a TechLab-sp deixa membros criarem pacote privado (*Organization settings → Packages*). Se não deixar, um owner da org precisa liberar.
2. **Crie um PAT classic** `write:packages` e grave no secret `TECHLAB_PACKAGES_TOKEN` do repo `NobodyDe/sondohub`.
3. **Merge do PR na `main`.** O `deploy.yml` sobe o hub com o corpo novo (Task 9), e isso **precisa estar em produção antes** de qualquer app migrar.
4. **Publique a primeira versão:** `git tag sondohub-v0.1.0 && git push origin sondohub-v0.1.0`. Confira a execução no Actions.
5. **Libere os repos dos apps:** em *github.com/orgs/TechLab-sp/packages → sondohub → Package settings → Manage Actions access*, adicione com papel **Read** os repos sondoview, sondoapp-v3, api-sondoapp-v3, admin-experience, api-admin-experience, gemeo-digital-hotel-fairmont e app-gemeo-digital-hotel-fairmont.
6. **Crie um PAT classic** `read:packages` e grave no secret `TECHLAB_PACKAGES_READ_TOKEN` (de org, se o plano Free deixar chegar a repo privado; senão, nos quatro repos que instalam na VM).
7. **No seu PC:** `pnpm config set "//npm.pkg.github.com/:_authToken" <token read>`. Para npm e yarn, `npm config set` com a mesma chave.

## Próximos planos (um por repo, escritos depois do passo 4)

1. **Experience** (api-admin-experience + admin-experience). É o piloto: CommonJS e pnpm.
2. **SondoApp** (api-sondoapp-v3 + sondoapp-v3). Parte de `origin/sandbox`, PR contra `sandbox`.
3. **SondoView** (backend + frontend). Inclui o `.npmrc` na VM.
4. **Gêmeo** (gemeo-digital + app-gemeo-digital-hotel-fairmont).
5. **Limpeza no sondohub:**
   - o `apps/demo` passa a usar o pacote novo;
   - saem o `packages/client` e o `packages/server`;
   - as docs 14 e 19 e os diagramas de `apps/hub/src/features/docs` são atualizados.
