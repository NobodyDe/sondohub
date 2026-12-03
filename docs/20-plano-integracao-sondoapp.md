# 20 — Plano: integrar o SondoApp v3 ao SondoHub

> **Status:** implementado nas branches `feat/sondohub-sso` (api-sondoapp-v3, sondoapp-v3) e `feat/sondoapp-sso` (sondohub). Falta: aplicar a `FINAL_153`, gerar a chave, ajustar o Catálogo e testar o fluxo completo.
>
> **Decisões que mudaram na implementação:**
> - API: verificador com `jose` (cópia do `createTokenVerifier`), não o `@sondohub/server`. O deploy faz `npm ci` sem token do GitHub Packages, e um `link:` quebraria.
> - Hub: `SONDOAPP_API_URL` e `SONDOAPP_API_KEY` são **opcionais** (sem elas, liberar o SondoApp dá 503). Assim o hub sobe antes de a chave existir.
> - Front: SSO em dev roda com `pnpm dev:sondohub` (`http://localhost:5185`). No Catálogo, a URL de dev do SondoApp passa a ser `http://localhost:5185/login/sondohub`.
> **Base:** guia do doc 19 (modelo Experience: troca de token + cadastro pelo hub + login antigo intacto).
> **Repositórios:** `sondohub` (hub), `api-sondoapp-v3` (API), `sondoapp-v3` (front).
> **Banco do app:** `sondotecnica_sandbox`, schema `admin_center_v3`, tabela `admin_users` (Postgres 14, Azure).

---

## 0. O que foi levantado no código e no banco

| Fato | Onde | Consequência |
|---|---|---|
| `admin_users.id` é `integer` (serial) | banco | o id do hub (UUID) **não** pode virar a chave |
| ~25 tabelas em `sondoapp_v3` guardam `usuario_id` inteiro **sem FK** (rdo, registro_fotografico, checklists, assistente_*, …) | banco | trocar ou recriar a linha do usuário quebra o histórico em silêncio |
| `admin_user_contratos`, `admin_user_modulos`, `admin_user_modulo_permission_group` têm FK com `ON DELETE CASCADE` | banco | apagar a linha apaga todas as permissões: desativar é **sempre** `ativo = false` |
| `nome` é o **login** (`UNIQUE NOT NULL`); `nome_usuario` é o nome exibido | FINAL_107 | usuário criado pelo hub precisa de um `nome` único |
| `senha` é `NOT NULL`, comparada como md5; login recusa senha vazia | `adminAuthService.ts` | `senha = ''` bloqueia o login por senha de quem só entra pelo hub |
| `email` é opcional e **sem UNIQUE**: 38 usuários, 36 com e-mail, 1 e-mail duplicado (`testedrive@gmail.com`) | banco | o vínculo por e-mail precisa recusar duplicados |
| `cargo` decide acesso ao painel do Admin Center (`ehAdminPainel`) | `authController.ts` | o hub **nunca** escreve `cargo` |
| Permissão é por **(usuário, contrato, módulo) → grupo**; não existe grupo global | `admin_user_modulo_permission_group` | "pôr no grupo" é escolher contrato + módulo + grupo |
| JWT do app: HS256, `{ id, authType: 'admin' }`, 7 dias, `localStorage['sondoview_user']` | `adminAuthService.ts`, `userAuth.tsx` | o login pelo hub devolve **o mesmo** JWT: o resto da API não muda |
| Middleware `auth` não confere `ativo` a cada request; revogação é em memória (`revokeUser`) | `middlewares/auth.ts`, `tokenRevocation.ts` | desativar precisa chamar `revokeUser` + `forceLogoutUser` |
| Interceptor do axios **sempre** sobrescreve `Authorization` | `src/app/api/api.tsx` | quebraria o envio do token do hub (erro `JOSEAlgNotAllowed`, doc 19 §10) |
| Cookie do hub: `sameSite: 'strict'` | `sessions/session-cookie.ts` | ver §5 (risco em dev) |
| O hub só emite token para quem tem acesso liberado ao app | `sso.service.ts` (`findAccessLevel`) | criar o usuário no próprio login é seguro |

---

## 1. Estratégia do usuário (coluna nova em `admin_users`)

### 1.1 Avaliação

A coluna nova é a estratégia certa. Ela mantém o `id` inteiro, que as ~25 tabelas usam, e só acrescenta o vínculo com o hub. Nada do que existe muda de tipo nem de chave.

**Sugestão de nome:** `hub_user_id` em vez de `user_sondohub`. É o nome do Experience (doc 19 §5.1), então o mesmo código e as mesmas queries servem de referência nos dois apps.

```sql
-- migrations/FINAL_153_admin_users_hub_user_id.sql
BEGIN;

ALTER TABLE admin_center_v3.admin_users
  ADD COLUMN IF NOT EXISTS hub_user_id UUID UNIQUE;

COMMENT ON COLUMN admin_center_v3.admin_users.hub_user_id IS
  'Id do usuário no SondoHub. NULL = só usa o login próprio.';

COMMIT;
```

```sql
-- migrations/ROLLBACK_153_admin_users_hub_user_id.sql
ALTER TABLE admin_center_v3.admin_users DROP COLUMN IF EXISTS hub_user_id;
```

- `NULL` em todas as linhas atuais: nenhum login, tela ou query existente percebe a coluna.
- `UNIQUE` aceita vários `NULL` e impede que um usuário do hub vire duas linhas.

### 1.2 Como o usuário entra e se liga

`upsertFromHub({ id, name, email, picture })` é usado pelo login (§3) e pelo `PUT` do hub (§2):

1. Procura por `hub_user_id = id`.
2. Se não achar, procura **uma única** linha com `lower(email) = lower(email do hub)` e `hub_user_id IS NULL`. Isso liga quem já usa o SondoApp e preserva o histórico dele.
3. Se achar mais de uma pelo e-mail: **409**, nada é ligado, e o log diz quais ids. Quem resolve é o admin. Ligar ao usuário errado daria a uma pessoa o histórico e as permissões de outra.
4. Se não achar nenhuma: cria `nome = lower(email)`, `nome_usuario = name`, `email`, `senha = ''`, `ativo = true`, `cargo = NULL`, sem contratos.

### 1.3 Foto, e-mail e nome

Os dados vêm no token do hub (`name`, `email`, `picture`) e são **copiados** para `admin_users` a cada login pelo hub. O SondoApp continua lendo as colunas dele, como hoje. Nenhuma tela precisa chamar o hub.

| Coluna | Regra no login pelo hub |
|---|---|
| `nome` (login) | nunca muda depois de criado |
| `nome_usuario` | atualiza com o `name` do hub (a identidade é do hub) |
| `email` | atualiza com o `email` do hub |
| `url_perfil` | só preenche se estiver vazia, para não apagar a foto enviada no SondoApp. Antes, confirmar se o `avatarUrl` do hub abre sem o cookie do hub |
| `senha`, `cargo`, `ativo`, contratos, grupos | **nunca** mudam pelo login |

### 1.4 Permissões

O hub só decide **se a pessoa entra** (nível único `1 = Usuário`). Na primeira entrada ela não tem contratos e vê o app vazio. O admin dá contrato, módulo e grupo na tela de usuários do Admin Center, que já existe, sem código novo.

Um "grupo padrão automático" não foi incluído: exige escolher contrato e módulo por padrão, e isso é regra de negócio. Se for preciso, é uma etapa separada.

### 1.5 Custo de código (estimado)

| Repositório | O quê | Linhas |
|---|---|---|
| api-sondoapp-v3 | migration + rollback | ~15 |
| api-sondoapp-v3 | model `findHubMatch` / `upsertFromHub` / `deactivateHubUser` | ~70 |
| api-sondoapp-v3 | middleware da chave + rotas `PUT`/`DELETE` | ~70 |
| api-sondoapp-v3 | rota `POST /auth/login/sondohub` | ~35 |
| api-sondoapp-v3 | testes (`tsx --test`) | ~80 |
| sondohub | módulo `sondoapp` (cópia do Experience) + spec + env + 4 linhas no `admin-users.service` | ~160 |
| sondoapp-v3 | `lib/sondo.ts`, página `/login/sondohub`, botão, ▦, interceptor, `userAuth` | ~120 |
| **Total** | | **~550** |

---

## 2. Módulo `sondoapp` no hub (cadastro servidor a servidor)

### 2.1 Chave de API (você gera)

1. Painel do hub → **Desenvolvedor** → nova chave `sondoapp-sync`, **Nunca expira**. O segredo `sk_sondo_...` aparece uma vez.
2. Cole o **mesmo** segredo nos dois lados e reinicie as duas APIs:

| Onde | Variável |
|---|---|
| `sondohub/.env` | `SONDOAPP_API_URL=http://localhost:9393/api` e `SONDOAPP_API_KEY=sk_sondo_...` |
| `api-sondoapp-v3/.env` | `SONDOHUB_API_KEY=sk_sondo_...` e `HUB_URL=<igual ao HUB_URL do hub>` |

Use uma chave por ambiente. Excluir a chave no painel **não** a revoga, porque o hub envia o segredo do `.env` (doc 19 §6.1).

### 2.2 Hub: `apps/api/src/modules/sondoapp/`

Cópia do `experience/`:

- `sondoapp-client.ts`: `SONDOAPP_SLUG = 'sondoapp'`, `upsertUser(id, { name, email }, level)`, `deactivateUser(id)`, timeout de 5 s. Não há mapa de nível: só existe o nível 1.
- `sondoapp.module.ts`, `sondoapp-client.spec.ts`.
- `config/env.ts`: `SONDOAPP_API_URL` e `SONDOAPP_API_KEY` **opcionais** (vazio = ausente). Sem elas, o hub sobe e liberar o SondoApp responde 503.
- `admin-users.service.ts`: mesma ordem do Gêmeo e do Experience.

| Ação no painel | Chamada | Ordem |
|---|---|---|
| criar usuário com o app / trocar nível | `upsertUser` | app **antes** do banco do hub (falhou = 502, nada salvo) |
| tirar o acesso / excluir o usuário | `deactivateUser` | banco **antes**, app depois, sem lançar |

Este é o 3º client igual (Gêmeo, Experience, SondoApp). Juntar os três num client genérico é uma melhoria possível, mas fica para depois para não mexer em integrações que já funcionam.

### 2.3 API do SondoApp: rotas protegidas pela chave

```
PUT    /api/sondohub/users/:hubId   { name, email }  → upsertFromHub + ativo = true      → 204
DELETE /api/sondohub/users/:hubId                    → ativo = false + revokeUser + forceLogoutUser → 204
```

- Guard `sondohubApiKeyMiddleware`: SHA-256 + `timingSafeEqual`. Sem `SONDOHUB_API_KEY` no `.env`, recusa tudo (doc 19 §6.2).
- Valide `:hubId` como UUID antes de ir ao banco (senão vira 500 do Postgres).
- O `DELETE` **nunca** apaga a linha (§0: CASCADE e histórico). Repetir o `DELETE` não dá erro; para um id desconhecido, responde 204.
- Reativar (novo `PUT`) devolve as permissões antigas, porque as linhas de contrato e grupo continuam lá. Isso é o esperado.
- Montar em `server.ts` com `app.use('/api/sondohub', sondohubRoutes)`, fora do middleware `auth`.

---

## 3. Token: login pelo hub

```
front ──► hub /api/sso/token (cookie do hub)        → token RS256, 10 min, aud = 'sondoapp'
front ──► POST /auth/login/sondohub (Bearer <hub>)   → mesmo JWT HS256 de 7 dias do login por senha
```

### 3.1 API (`src/routes/auth.ts`)

```ts
const verifyHubToken = createTokenVerifier({ hubUrl: process.env.HUB_URL!, audience: 'sondoapp' });

router.post('/login/sondohub', async (req, res) => {
  // 1. Bearer → verifyHubToken (falhou = 401 + console.warn com o motivo: iss/aud/alg)
  // 2. upsertFromHub(hubUser)          (409 se o e-mail for ambíguo)
  // 3. !user.ativo → 403 'Usuário inativo'
  // 4. createToken({ id: String(user.id), authType: 'admin' }, '7d')
  // 5. res.json({ auth: true, user: { id, nome, nome_usuario, token, authType: 'admin', imagem_perfil } })
});
```

A resposta tem **o mesmo formato** de `/auth/login/admin`. O `auth`, o `isAdminAuth`, o `/auth/me/admin`, o socket e o Admin Center continuam iguais.

Dependência: `jose` (npm público), com o verificador em `src/services/sondohub.ts`. Trocar pelo `@sondohub/server` quando o deploy tiver token do GitHub Packages.

### 3.2 Front (`sondoapp-v3/src/app`)

| Arquivo | Mudança |
|---|---|
| `lib/sondo.ts` (novo) | `createSondoAuth({ hubUrl: VITE_HUB_URL })`, `hubEnabled` |
| `api/api.tsx` | **não sobrescrever** um `Authorization` explícito: `if (token && !config.headers.has('Authorization'))` |
| `services/auth/users.ts` | `loginSondoHub(hubToken)` → `POST /auth/login/sondohub` com corpo `{}` |
| `hooks/userAuth.tsx` | `loginWithSondoHub()` faz o mesmo fluxo do `login` (salva `sondoview_user`, `meAdmin`, socket) com `metodo: 'sondohub'`; o `logout` chama `sondo.logout()` quando `metodo === 'sondohub'` |
| `pages/LoginSondoHub` (novo) + `router/index.tsx` | rota **pública** `/login/sondohub` |
| `pages/Login` | botão "Entrar com SondoHub" (`type="button"`) |
| header | `<AppLauncher />` só para `metodo === 'sondohub'` |
| `vite.config.ts` | `resolve.dedupe: ['react', 'react-dom']`, `server.strictPort: true` |
| `.env.example` | `VITE_HUB_URL=` |

`authType` continua `'admin'`: o front inteiro e a API checam esse valor. O `metodo` é só um campo a mais.

---

## 4. Não quebrar o que existe

- O login por senha (`/auth/login/admin`) e o login do Admin Center (`/api/auth/login`) **não são editados**.
- A coluna nova é nullable e todas as linhas atuais ficam `NULL`.
- O hub nunca escreve `senha`, `cargo` nem permissões.
- Voltar atrás: subir o front anterior (o botão some) e rodar o `ROLLBACK_153`.

### 4.1 Verificação antes do merge

| # | Teste | Esperado |
|---|---|---|
| 1 | `pnpm tsc --noEmit` e `pnpm test` na API; `pnpm build` no front; `pnpm test` no hub | verde |
| 2 | Login com senha no SondoApp e no Admin Center | igual a antes |
| 3 | `SELECT count(*), count(hub_user_id) FROM admin_center_v3.admin_users` antes e depois da migration | mesmo total, 0 com hub |
| 4 | `PUT /api/sondohub/users/:id` sem chave / chave errada / id não-UUID | 401 / 401 / 400 |
| 5 | Liberar o SondoApp no hub para um e-mail que já existe | liga a linha existente, mesmo `id` |
| 6 | Liberar para um e-mail novo | linha nova, sem contratos, `senha = ''` |
| 7 | Tirar o acesso no hub com o usuário logado | socket desconecta e o próximo request dá 401 |
| 8 | ▦ do hub → SondoApp | entra direto |
| 9 | Checklist do doc 19 §8 | todos ok |

---

## 5. Riscos

1. **Cookie do hub em dev.** O `pnpm dev` roda em `https://localhost:5173` (mkcert), e o cookie do hub (`sameSite: 'strict'`) não vai de `https` para `http://localhost`. Por isso o SSO em dev usa `pnpm dev:sondohub` (`http://localhost:5185`, sem mkcert); a 5173 em `http` já é a origem do Gêmeo. Em produção os dois são `https://*.sondotecnica.com`; falta confirmar o domínio do front.
2. **Desativar não derruba token após restart.** A revogação é em memória: se a API reiniciar, um token de 7 dias de quem foi desativado volta a valer até expirar. Isso já acontece hoje com o Admin Center. A correção é o `auth` conferir `ativo` (uma query por request, ou com cache curto). Fica como tarefa à parte.
3. **E-mail duplicado ou vazio.** Os 2 usuários sem e-mail não serão achados pelo hub; preencha o e-mail antes de liberar. O e-mail duplicado (`testedrive@gmail.com`) dá 409 até ser resolvido.
4. **Porta 5173 compartilhada com o Gêmeo.** Os dois não rodam juntos em dev.

---

## 6. Backup antes de mexer em `admin_center_v3`

Regra: **toda** migration que toca `admin_center_v3` começa com backup. O arquivo de backup contém hashes de senha: guarde **fora** dos repositórios e nunca faça commit dele.

### 6.1 Instalar o cliente do Postgres (uma vez)

O `pg_dump` não está instalado na máquina. O servidor é 14, e o `pg_dump` precisa ser da mesma versão ou mais novo.

```powershell
winget install PostgreSQL.PostgreSQL.17
```

Depois, adicione `C:\Program Files\PostgreSQL\17\bin` ao PATH. Se o instalador perguntar, só as **Command Line Tools** bastam.

### 6.2 Gerar o backup do schema

```powershell
$env:PGSSLMODE = "require"
$env:PGPASSWORD = "<senha do PG_PASSWORD do .env>"
New-Item -ItemType Directory -Force "$HOME\backups\sondoapp"
pg_dump --host <PG_HOST> --port 5432 --username <PG_USER> --dbname sondotecnica_sandbox --schema admin_center_v3 --format custom --file "$HOME\backups\sondoapp\admin_center_v3_$(Get-Date -Format yyyyMMdd_HHmm).dump"
Remove-Item Env:PGPASSWORD
```

- `--schema admin_center_v3`: só o control plane (usuários, contratos, grupos). Ele é pequeno e tem tudo o que a migration toca.
- `--format custom`: compactado, e permite restaurar só uma tabela.

### 6.3 Conferir se o backup presta

```powershell
pg_restore --list "$HOME\backups\sondoapp\<arquivo>.dump" | Select-String admin_users
```

Tem que aparecer `TABLE` e `TABLE DATA` de `admin_users`.

### 6.4 Restaurar (só se der problema)

> ⚠️ O restore **sobrescreve** os dados atuais da tabela. Confira o banco (`--dbname`) antes de apertar Enter.

```powershell
pg_restore --host <PG_HOST> --username <PG_USER> --dbname sondotecnica_sandbox --data-only --table admin_users --disable-triggers "$HOME\backups\sondoapp\<arquivo>.dump"
```

Normalmente, desfazer esta migration é só rodar o `ROLLBACK_153`. O backup é a rede de segurança para o caso de alguma escrita (`PUT` do hub, login) ter estragado dados.

**Alternativa sem `pg_dump`** (cópia dentro do banco; apague depois de validar):

```sql
CREATE TABLE admin_center_v3.admin_users_bkp_20261202 AS TABLE admin_center_v3.admin_users;
-- validou? DROP TABLE admin_center_v3.admin_users_bkp_20261202;
```

---

## 7. Branches e ordem de execução

| Repositório | Base | Branch |
|---|---|---|
| sondohub | `main` | `feat/sondoapp-sso` (já tem a migration do catálogo, não commitada) |
| api-sondoapp-v3 | `sandbox` | `feat/sondohub-sso` |
| sondoapp-v3 | `sandbox` | `feat/sondohub-sso` (o `vite.config.ts` com a porta 9393 está modificado e sem commit: commite antes, em separado) |

Ordem:

1. Backup (§6) → `FINAL_153` no banco de homologação → teste 3 da §4.1.
2. API: model, rotas do hub e login pelo hub, com os testes. O front antigo continua funcionando.
3. Hub: módulo `sondoapp` + env, com a chave gerada (§2.1).
4. Front: página, botão, ▦ e interceptor.
5. Checklist §4.1 completo em homologação → PRs.
