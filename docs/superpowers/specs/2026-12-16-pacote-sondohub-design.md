# Pacote `@techlab-sp/sondohub` — design

> Data: 16/12/2026 · Status: abordagem e org aprovadas na conversa; revisado por um construtor; aguardando aprovação do documento

## 1. Intenção

Cada app integrado ao SondoHub (SondoView, SondoApp v3, Experience, Gêmeo) repete o mesmo código de integração. Hoje isso acontece por cópia:

- **Front:** os fronts do SondoView, do SondoApp v3 e do Experience têm uma cópia idêntica de `packages/client/src` em `src/lib/sondohub/`. O README da cópia explica o motivo: o pacote é privado, nunca foi publicado, e o CI não consegue instalá-lo. O front do Gêmeo usa `link:` para a pasta do monorepo.
- **Back:** as quatro APIs instalaram `jose` e reescreveram o `createTokenVerifier` do `@sondohub/server`. As cópias já divergem (seção 3.3).

O objetivo é **um pacote publicado, instalável por versão**, que concentra tudo o que se repete. O app instala só ele, sem `jose` nem outra biblioteca de JWT, e escreve apenas o que é dele: o SQL do usuário, a sessão própria e o mapa de nível para papel.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Um pacote, `@techlab-sp/sondohub`, publicado no GitHub Packages da org `TechLab-sp`.
- Back: validar o token do hub, proteger as rotas servidor a servidor com a chave de API, e receber o cadastro (`PUT/DELETE /sondohub/users/:id`) e a consulta do assistente (`POST /sondohub/assistant/query`), sempre com o mesmo comportamento em todo app.
- Front: o cliente do hub (`createSondoAuth`), a troca do token do hub pela sessão do app, e os componentes React (`SondoAuthProvider`, `useSondoAuth`, `AppLauncher`).
- Nenhuma dependência de runtime para o app: o `jose` vai embutido na `dist`.
- Migrar os quatro apps, apagar as cópias e os pacotes antigos (`@sondohub/client`, `@sondohub/server`).

**Não-objetivos**
- O SQL de criar, achar ou inativar o usuário. As tabelas são diferentes em cada app (`admin_users`, `usuarios`, `usuarios_sondohub`); o pacote recebe funções do app.
- A sessão própria do app (JWT de 1h, 7d ou 1d, cookie, socket). O pacote entrega o usuário validado; o app decide o que fazer com ele.
- Um client genérico no hub, no lugar dos três copiados (`gemeo-client`, `experience-client`, `sondoapp-client`). Fica para depois (seção 9).
- Corrigir falhas de segurança específicas de cada app (seção 9). Elas viram tarefas próprias.

**Anti-objetivos** (seria um fracasso, mesmo funcionando)
- Um app que **precise** instalar `jose`, `jsonwebtoken` ou outra lib para falar com o hub.
- Um app que volte a copiar código do pacote porque o CI ou a VM não conseguem instalar.
- Login próprio de algum app quebrar durante a migração. Tudo entra **ao lado** do login atual.
- O pacote escrever no banco do app ou no schema `admin_center_v3` (regra do SondoView).

## 3. O que existe hoje (base do design)

### 3.1 Protocolo do hub

| Peça | Como funciona |
|---|---|
| Token | `POST {hub}/api/sso/token`, com o cookie do hub. O app é identificado pelo header `Origin`. Responde `TokenResponse = { accessToken, expiresIn, user: SondoUser }`. |
| JWT | RS256, `kid = JWT_KEY_ID`, `iss = HUB_URL`, `aud = slug do app`, `sub = id do usuário (UUID)`, claims `name`, `email`, `picture`, `level`. Validade de 10 min. |
| JWKS | `GET {hub}/api/.well-known/jwks.json`, com uma chave só. |
| Cadastro | O hub chama `PUT {APP_API_URL}/sondohub/users/:id` e `DELETE .../:id`, com `X-Api-Key`, JSON e timeout de 5 s. Qualquer resposta 2xx é sucesso; o corpo da resposta é ignorado. |
| Assistente | O hub chama `POST {APP_API_URL}/sondohub/assistant/query`, com `X-Api-Key`, `X-Hub-User-Id`, `X-Hub-User-Email` e o corpo `{ hubUserId, email, name, level, levelLabel?, query }`, com timeout de 6 s. Espera `{ ok, texto }`. |
| Logout | `POST {hub}/api/auth/logout`, depois redireciona para `{hub}/login`. |

O corpo do PUT hoje é diferente por app: `{ role }` no Gêmeo, `{ name, email, adm }` no Experience, `{ name, email }` no SondoApp e no SondoView. Os três apps leem o corpo sem modo estrito: campos a mais são ignorados.

### 3.2 Onde cada app instala dependências

| App | Gerenciador | Instala na VM? |
|---|---|---|
| sondoview (back e front, mesmo repo) | yarn no CI, Node 22 | **sim**: `npm install` na VM, sem lockfile e sem `.npmrc` |
| sondoapp-v3 (front) | npm | não: a VM recebe a `dist` |
| api-sondoapp-v3 | npm | **sim** (`npm ci`) |
| admin-experience (front) | pnpm | não |
| api-admin-experience | pnpm | **sim** (`pnpm install --prod`) |
| gemeo-digital | pnpm, Node 22 no CI e na VM | **sim** (`pnpm install --prod`) |
| app-gemeo-digital-hotel-fairmont (front) | pnpm | não |

### 3.3 Diferenças entre as cópias do verificador

| Regra | sondoview | api-sondoapp-v3 | api-admin-experience | gemeo-digital |
|---|---|---|---|---|
| exige `exp` | sim | não | não | não |
| tira a `/` do fim do `HUB_URL` | sim | não | não | não |
| `sub` precisa ser UUID, em minúsculas | sim | sim | não | não |
| valida `name` e `email` | não | sim | não | não |
| monta o verificador na 1ª chamada | sim | sim | **não** (monta no import) | sim |
| `HUB_URL` ausente | 503 | 503 | quebra | 500 |
| chave de API | — | SHA-256 + `timingSafeEqual` | SHA-256 + `timingSafeEqual` | compara `Buffer`, vaza o tamanho |

## 4. Restrições

- **O GitHub Packages exige token até para instalar**, inclusive pacote público, e só aceita PAT *classic* (`read:packages` para instalar, `write:packages` para publicar). Fonte: a doc oficial do npm registry do GitHub.
- **O escopo do pacote precisa ser o dono:** org `TechLab-sp` → escopo `@techlab-sp`.
- **No GitHub Actions, o `GITHUB_TOKEN` só instala o pacote** se o repo do workflow estiver liberado no pacote, em *Manage Actions access*. O tráfego do Actions não conta na cota.
- **A org TechLab-sp está no plano Free:** 500 MB de armazenamento e 1 GB/mês de tráfego para pacotes privados. Pacote `internal` não existe nesse plano, então o pacote é **privado**.
- **O pnpm 11/12 ignora token** que venha de variável num `.npmrc` de projeto (aula 14, conceito 2). O token mora na configuração do usuário, não no repositório.
- **O código do hub está em `NobodyDe/sondohub`** (conta pessoal), fora da org. O workflow desse repo não publica na TechLab-sp com o `GITHUB_TOKEN`.
- **Runtimes:** as APIs rodam Node 24, menos o CI do Gêmeo, que usa Node 22. O Experience é CommonJS (TS 6, `module: nodenext`); os outros três são ESM.

## 5. Abordagens consideradas

**Onde publicar** (escolhida: **A**)

| | Como fica | Troca |
|---|---|---|
| **A. Org TechLab-sp, `@techlab-sp/sondohub`** | O CI dos apps instala com o `GITHUB_TOKEN`. VMs e PCs usam um PAT `read:packages`. | O import muda de nome. Para publicar, o repo do hub precisa de um PAT `write:packages` de um membro da org. |
| B. Org nova `sondohub` (plano da aula 14) | Mantém `@sondohub/*`. | Cada repo de app precisa de um secret com PAT, no CI e na VM: o `GITHUB_TOKEN` de outra org não lê o pacote. |
| C. npm público | Nenhum token em lugar nenhum. | O código fica público. Não era o pedido. |

**Como tirar o `jose` do app** (escolhida: **embutir no build**)

| | Troca |
|---|---|
| **Embutir o `jose` na `dist` do pacote** | O app não instala nada além do pacote, e a validação continua sendo a do `jose`, que é auditado. Exige um bundler no build do pacote. |
| Dependência transitiva normal | Sem bundler, mas o `jose` continua sendo baixado e instalado no app. O pedido foi "tudo dentro da biblioteca". |
| Reescrever com `node:crypto` | Zero dependência, mas é validação de JWT escrita à mão: mais risco que valor. |

**Formato** (escolhido: **um pacote, só ESM, com subpaths**)

Um pacote com três entradas é mais simples de versionar e publicar do que três pacotes andando juntos, que era a regra da aula 14. Ser só ESM evita build duplo: o Experience, em CommonJS no Node 24, importa ESM pelo `require(esm)` do Node, que o TS ≥ 5.8 aceita com `module: nodenext` (a doc 19 já prevê isso). **Isso precisa ser provado no piloto** (seção 8).

## 6. Design

### 6.1 Onde mora

- O código fica em `sondohub/packages/sondohub/`, com `"name": "@techlab-sp/sondohub"` e versão inicial `0.1.0`.
- Ele entra no workspace pnpm que já existe, então o CI atual do hub já builda e testa o pacote.

### 6.2 Entradas (`exports`)

| Subpath | Ambiente | Conteúdo |
|---|---|---|
| `@techlab-sp/sondohub/server` | Node | `createSondohub`, `SondohubError`, tipos |
| `@techlab-sp/sondohub/client` | navegador | `createSondoAuth`, `NoAccessError`, `exchangeHubToken`, `HubExchangeError`, tipos |
| `@techlab-sp/sondohub/react` | navegador + React | `SondoAuthProvider`, `useSondoAuth`, `AppLauncher` |
| `@techlab-sp/sondohub/testing` | Node, só nos testes | `createTestHub` (seção 6.3) |
| `@techlab-sp/sondohub` | qualquer | só os tipos: `SondoUser`, `TokenResponse`, `LauncherApp`, `AssistantQuery` |

- **Dependências de runtime:** nenhuma.
- **React** é `peerDependency` opcional (`^19.0.0`, marcado em `peerDependenciesMeta`): só quem usa `/react` precisa dele.
- **Express** entra só como tipo (`@types/express` em devDependencies). Os middlewares são funções `(req, res, next)` e não importam o Express em runtime.
- **`engines.node`:** `>=22`.

### 6.3 Back: `createSondohub`

```ts
import { createSondohub } from "@techlab-sp/sondohub/server";

// hubUrl e apiKey são opcionais: o padrão é ler process.env.HUB_URL e
// process.env.SONDOHUB_API_KEY na PRIMEIRA chamada, e não no import
// (o dotenv de vários apps carrega depois dos imports).
const sondo = createSondohub({ audience: "sondoapp" });

// Login: valida o Bearer do hub e põe o usuário em req.sondoUser.
router.post("/auth/login/sondohub", sondo.requireUser, loginController);

// Cadastro pelo hub: a chave de API é conferida DENTRO do handler, não dá para esquecer.
router.put("/api/sondohub/users/:id", sondo.handleUpsertUser(async (user) => { /* SQL do app */ }));
router.delete("/api/sondohub/users/:id", sondo.handleDeactivateUser(async (id) => { /* SQL do app */ }));

// Assistente: devolve o texto da resposta.
router.post("/api/sondohub/assistant/query", sondo.handleAssistantQuery(async (q) => "texto"));

// Para rotas próprias do app chamadas pelo hub (ex.: contratos do Gêmeo).
router.put("/sondohub/users/:id/contratos/:contratoId", sondo.requireApiKey, handler);

// Uso direto, sem Express.
const user = await sondo.verifyToken(token);
```

O app continua escolhendo o caminho de cada rota (`/api/...` ou sem prefixo, como no Gêmeo). O pacote entrega handlers, não um router.

**Tipo do usuário** (o mesmo `SondoUser` que o hub já usa):

```ts
type SondoUser = { id: string; name: string; email: string; picture: string | null; level: number };
```

**Regras do `verifyToken`** (uma só, para todos os apps; é a união das cópias mais rígidas):

1. `hubUrl` sem espaços e sem `/` no fim. Ele é o `iss` esperado, e o JWKS fica em `new URL("/api/.well-known/jwks.json", hubUrl)`.
2. `jwtVerify` com `algorithms: ["RS256"]`, `issuer`, `audience` e `requiredClaims: ["sub", "exp"]`.
3. `sub` precisa ser UUID e é devolvido em minúsculas.
4. `name` sem espaços nas pontas e não vazio. `email` em minúsculas, com `@`. `picture` vazio vira `null`. `level` precisa ser inteiro ≥ 1.
5. Qualquer falha vira um erro. O `requireUser` responde **401 `{ message }`** e registra no log só `code`, `claim` e `message` do erro: nada de nome nem e-mail.
6. `HUB_URL` ausente: **503 `{ message: "Login pelo SondoHub não configurado." }`**.

**Bearer:** lido com `/^Bearer\s+(.+)$/i`.

**Chave de API (`requireApiKey` e todos os `handle*`):**
- `X-Api-Key` comparada por SHA-256 dos dois lados + `timingSafeEqual`, com a chave esperada sem espaços nas pontas.
- `SONDOHUB_API_KEY` ausente: recusa tudo com 401.
- Chave errada: **401 `{ message }`**.

**`handleUpsertUser(fn)`:**
- `:id` precisa ser UUID e é passado em minúsculas.
- O corpo precisa ter `name` e `email`; `picture` e `level` são opcionais (seção 6.5). Normaliza como no `verifyToken`.
- Chama `fn({ id, name, email, picture, level })`, onde `level` é `number | null`.
- Responde **204**. Corpo inválido: **400 `{ message }`**. Se `fn` lançar: **500 `{ message }`** + log, e o hub mostra 502 ao Master.

**`handleDeactivateUser(fn)`:** valida o UUID, chama `fn(id)` e responde **204**. Repetir não é erro: isso é responsabilidade do `fn`, que deve ser idempotente.

**Erros com status escolhido pelo app:** o pacote exporta `SondohubError(status, message)`. Se o `fn` de um `handle*` lançar um `SondohubError` com status 4xx, a resposta usa esse status e `{ message }`. Exemplo: o SondoApp responde **409** quando o e-mail bate com mais de um usuário. Qualquer outro erro vira 500.

**Testes dos apps, sem `jose`:**
- `createSondohub` aceita a opção `jwks?: { keys: JWK[] }`. Com ela, valida contra esse conjunto local em vez de buscar o JWKS remoto. É só para teste.
- `@techlab-sp/sondohub/testing` exporta `createTestHub({ hubUrl, audience })`. Ele gera um par de chaves RS256 e devolve `{ jwks, signToken(claims?, options?) }`. O `signToken` aceita sobrescrever claims, `aud`, `iss`, `exp` e `alg`, para os testes de recusa.
- Assim os três apps que hoje assinam tokens com `jose` nos testes (`gemeo-digital/src/test/helpers.ts`, `api-sondoapp-v3/src/services/sondohub.test.ts`, `sondoview/backend/src/auth/sondohub.test.ts`) passam a usar o pacote, e o `jose` sai do app por completo.

**`handleAssistantQuery(fn)`:**
- Monta `AssistantQuery = { hubUserId, email, name, level, levelLabel, query }`.
  - `hubUserId` vem do corpo ou do header `x-hub-user-id`; `email`, do corpo ou de `x-hub-user-email`.
  - `query` é obrigatório, sem espaços nas pontas, com no máximo 500 caracteres.
- Responde **200 `{ ok: true, texto }`**.
  - Pedido inválido: **400 `{ ok: false, texto }`**.
  - Erro no `fn`: **500 `{ ok: false, texto }`** + log.

### 6.4 Front

- **`/client`:** é o `createSondoAuth` de hoje, sem mudança de comportamento, mais duas coisas:
  - O `hubUrl` perde a `/` do fim.
  - `exchangeHubToken<T>(auth, url): Promise<T>` faz `POST url` com `Authorization: Bearer <token do hub>`, sem corpo, e devolve o JSON. Se a resposta não for 2xx, lança `HubExchangeError(status, message)`, com o `message` do corpo, ou o `error` quando não houver `message` (o SondoApp responde `{ auth: false, error }`). É o passo "token do hub → sessão do app" que três fronts escrevem à mão. Onde guardar a sessão continua sendo decisão do app.
- **`/react`:** é o `react.tsx` e o `app-launcher.tsx` de hoje, sem mudança de comportamento. Passa a exportar também o `useSondoContext`.

### 6.5 Protocolo: o hub passa a mandar o corpo completo (mudança pequena no hub)

Para o `handleUpsertUser` funcionar igual em todo app, os três clients do hub passam a mandar, **além** dos campos de hoje, `{ name, email, picture, level }`:
- Gêmeo: `{ role, name, email, picture, level }`.
- Experience: `{ name, email, adm, picture, level }`.
- SondoApp: `{ name, email, picture, level }`.

É compatível com o que está no ar, porque os apps ignoram campos a mais. Esse deploy do hub vai **antes** da migração dos apps. Depois da migração, cada app mapeia o `level` para o papel dele: o Gêmeo, `1 → USER`, `2 → ADMIN`, `3 → MASTER`; o Experience, `adm = level`.

**O que o hub mantém neste projeto:**
- A validação de nível que já faz antes de chamar o app (400 "Esse nível não existe no Gêmeo/Experience"). Assim, um nível desconhecido nunca chega ao app nem vira um 502 enganoso para o Master.
- Os campos antigos (`role`, `adm`). Eles só saem junto com o client genérico (seção 9).

**`level` no client do SondoApp:** o mesmo client atende o SondoApp e o SondoView. Ele manda o nível do app que disparou a chamada. Na reativação depois de tirar o SondoApp, manda o nível do SondoView. O SondoApp ignora o `level`.

### 6.6 Build

- Um bundler gera a `dist` ESM de cada entrada, com o `jose` embutido e `react`, `react/jsx-runtime` e `node:*` como externos. Gera também os `.d.ts`.
- O `jose` (licença MIT) fica em `devDependencies`. O aviso de licença dele vai junto na `dist`.
- `"files": ["dist"]` e `"sideEffects": false`.

### 6.7 Publicação

- Um workflow novo no repo do hub, `.github/workflows/sdk-publish.yml`, disparado por tag `sondohub-v<versão>`:
  1. Confere que a tag é igual ao `version` do `package.json`.
  2. Roda build e testes.
  3. Publica em `https://npm.pkg.github.com`.
- O token vem do secret `TECHLAB_PACKAGES_TOKEN`, gravado com `pnpm config set` (o mesmo jeito testado na aula 14). É um PAT classic `write:packages` do Henrique (conta `NobodyDe`, membro ativo da TechLab-sp, conferido em 16/12/2026), guardado no repo do próprio Henrique.
- Versão publicada nunca é sobrescrita. Segue semver: enquanto for `0.x`, subir o segundo número quebra quem usa.
- Na primeira publicação, o pacote nasce privado e quem publicou vira o admin dele. Portanto, **os passos manuais do lado do GitHub são do Henrique**:
  - em *Package settings → Manage Actions access*, liberar com papel **Read** os 7 repos de app;
  - criar os PATs e os secrets da seção 6.8.
- O publish da org depende da opção da TechLab-sp que deixa membros criarem pacotes. Se ela estiver desligada, um owner da org precisa ligá-la, ou fazer a primeira publicação.

### 6.8 Como cada app instala

1. `.npmrc` commitado na raiz do repo: `@techlab-sp:registry=https://npm.pkg.github.com`. Sem essa linha, o gerenciador procura no npm público (risco de *dependency confusion*, aula 14).
2. **PC do dev:** PAT classic `read:packages` na configuração do usuário:
   - pnpm: `pnpm config set "//npm.pkg.github.com/:_authToken" <token>`.
   - npm e yarn: `npm config set "//npm.pkg.github.com/:_authToken" <token>`.
3. **CI:** `permissions: { contents: read, packages: read }`, com o `GITHUB_TOKEN` gravado na configuração do usuário antes do install.
4. **VM** (sondoview, api-sondoapp-v3, api-admin-experience, gemeo-digital):
   - O workflow repassa o secret `TECHLAB_PACKAGES_READ_TOKEN` (PAT classic `read:packages`) a cada deploy, como no passo 2.8 da aula 14, e manda o `.npmrc` junto para a VM.
   - No plano Free, secret de org pode não chegar a repo privado (conferir ao configurar). Se não chegar, é **um secret por repo**, e trocar o token significa editar os quatro.
   - O SondoView instala na VM com `npm install`, sem lockfile e sem `.npmrc`: o PR dele passa a mandar o `.npmrc`. O lockfile é problema anterior e fica fora deste projeto.

## 7. Migração

Cada app vira um PR no próprio repo. Repos com branch `sandbox` (api-sondoapp-v3, sondoapp-v3) partem de `origin/sandbox` e abrem o PR contra `sandbox`.

| Ordem | Repo(s) | Por que nesta ordem |
|---|---|---|
| 0 | sondohub: pacote + workflow + seção 6.5 | Pré-requisito |
| 1 | api-admin-experience + admin-experience | **Piloto.** É o caso mais arriscado (CommonJS) e já tem `.npmrc` |
| 2 | api-sondoapp-v3 + sondoapp-v3 | npm, com install na VM |
| 3 | sondoview | yarn; login só de leitura |
| 4 | gemeo-digital + app-gemeo-digital-hotel-fairmont | Node 22; corrige a comparação da chave |
| 5 | sondohub: `apps/demo` passa a usar o pacote novo, saem `packages/client` e `packages/server`, docs 14, 19 e diagramas atualizados | Limpeza |

**Em cada app:**
- Apaga a cópia do front e o verificador copiado do back. As cópias do front ficam em:
  - `sondoview/frontend/src/lib/sondohub/`;
  - `sondoapp-v3/src/app/lib/sondohub/`;
  - `admin-experience/src/lib/sondohub/`.
- Troca os imports.
- Liga as funções de banco nos `handle*`.
- Remove o `jose` do `package.json` por completo, inclusive dos testes, que passam a usar `/testing`. Só fica se algum código do app usar o `jose` para outra coisa.
- Adiciona `.npmrc` e os tokens de CI e VM.
- Não cria rota de assistente onde ela não existe hoje (SondoApp e SondoView).

**Mudanças de comportamento por app, que precisam constar no PR:**
- **Todos:** passam a exigir `exp`, `name` e `email` válidos e `level` inteiro no token. O risco é baixo, porque o hub sempre assina essas claims a partir do banco dele. No Gêmeo vale em **toda** chamada, porque ele não tem sessão própria.
- **Experience:**
  - passa a exigir UUID no `sub` (em minúsculas);
  - o `HUB_URL` passa a ser lido na 1ª chamada;
  - o `pnpm dev` (nodemon + ts-node, CommonJS) precisa subir com o pacote ESM.
- **Gêmeo:**
  - o PUT passa a responder 204 em vez de `200 { id, role }`, e o hub ignora o corpo;
  - o papel sai do `level`;
  - a chave passa a ser comparada sem vazar o tamanho;
  - `HUB_URL` ausente dá 503 em vez de 500.
- **SondoApp:** mantém o 409 do e-mail duplicado, lançando um `SondohubError(409, ...)`.
- **SondoView:** só as validações de token do item "Todos".

**O `@sondohub/contracts`** continua sendo do hub. Para não haver duas definições, ele importa `SondoUser`, `TokenResponse` e `LauncherApp` de `@techlab-sp/sondohub` (`workspace:*`) e as reexporta.

## 8. Como provar que funciona

- **Testes unitários no pacote** (vitest, já usado no monorepo):
  - `verifyToken` com um JWKS local: token válido, `aud` errado, `iss` errado, `iss` com `/` no fim, `alg` HS256 e `none`, expirado, sem `exp`, `sub` que não é UUID, `level` inválido.
  - Chave de API: sem env, errada, certa.
  - Cada `handle*`: 204, 400, 401, 500.
  - `exchangeHubToken`: 2xx e erro com `message`.
- **Prova de consumo antes de publicar:**
  - `pnpm pack` e o tarball instalado em dois projetos descartáveis:
    - um ESM (`module: nodenext`), no **Node 22**, como o Gêmeo e o SondoView;
    - um **CommonJS com TS 6 + Node 24 + ts-node**, igual ao Experience.
  - Nos dois: `tsc` sem erro, e o projeto importa `/server` e valida um token gerado pelo `/testing`. No CommonJS, isso vale tanto pelo `node dist` quanto pelo `ts-node`.
  - Se o CommonJS falhar, a decisão "só ESM" volta para a mesa antes de publicar.
- **Por app:** o checklist da seção 8 da doc 19, com o login próprio intacto.

## 9. Fora deste projeto (tarefas próprias depois)

- **Client genérico no hub**, no lugar dos três copiados, com URL e chave por `<SLUG>_API_URL/KEY` (a federação do assistente já resolve assim). A URL do Gêmeo hoje é fixa no código.
- **Experience:** assina a sessão com `'experience-dev-secret'` quando falta o `TOKEN_KEY_HASH`. A correção é falhar no boot.
- **Experience:** não revoga a sessão quando o hub desativa o usuário, então o JWT vale por até 1 dia.
- **Conta de serviço** para os PATs (CI do hub, VMs). Até lá, os tokens são de uma pessoa, e o deploy para se ela sair da org.

## 10. Decisões do Claude (para conferir)

- O nome da pasta é `packages/sondohub`, e o nome do pacote, `@techlab-sp/sondohub`.
- O pacote entrega **handlers**, não um `Router` do Express: assim não depende do Express em runtime, e cada app mantém o seu prefixo de rota.
- A chave de API é conferida **dentro** dos `handle*`.
- O usuário fica em `req.sondoUser`, o mesmo nome do `@sondohub/server` e do Gêmeo.
- O formato das respostas de erro é `{ message }`.
- A versão inicial é `0.1.0`, e a tag de publicação, `sondohub-v*`.
- O hub manda o corpo completo (seção 6.5), em vez de o pacote aceitar três formatos. Ele mantém a validação de nível e os campos antigos até o client genérico.
- A ordem da migração começa pelo Experience.
- Quem publica e administra o pacote é o Henrique, com o PAT dele. A conta de serviço fica para depois (seção 9).
- `SondohubError` deixa o app escolher um status 4xx nos `handle*`, e o `exchangeHubToken` lê `message` ou `error`.
- Um subpath `/testing` e a opção `jwks` substituem o `jose` nos testes dos apps.

## 11. Fica para o construtor

- Qual bundler usar (tsdown, tsup, esbuild + tsc), desde que cumpra a seção 6.6.
- A estrutura interna de arquivos do pacote.
- O texto exato das mensagens de erro (em português).
- Como testar os handlers (req/res falsos ou Express de verdade em devDependency).
- Os passos exatos do CI de cada app, seguindo a seção 6.8 e o gerenciador de cada um.
