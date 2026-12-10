# 21 — Plano: integrar o SondoView ao SondoHub

> **Status:** implementado na branch `feat/sondoview-sso` (sondohub). **Entra desligado em produção:** a API do SondoView fica sem `HUB_URL`, o front fica sem `VITE_HUB_URL` e o app entra inativo no Catálogo. Só liga quando as três condições abaixo estiverem cumpridas.
>
> **Design completo:** `sondoview/docs/superpowers/specs/2026-12-07-integracao-sondohub-design.md` (repositório `sondoview`).
> **Base:** doc 20 (SondoApp). O SondoView não tem usuários próprios: lê `admin_center_v3.admin_users` do SondoApp e nunca escreve nela.

## O que o hub faz

| Peça | Detalhe |
|---|---|
| Catálogo | migration `20261207120000_sondoview_app`: slug `sondoview`, nível único "Usuário", URL de dev `http://localhost:5186/login/sondohub`, **inativo** |
| Cliente | sem client novo e sem variável nova: reusa o `SondoAppClient` (`SONDOAPP_API_URL`, `SONDOAPP_API_KEY`). Sem elas, liberar o SondoView dá 503 |
| Constante | `SONDOVIEW_SLUG` em `sondoapp-client.ts` |

## A regra da linha compartilhada

**Só o SondoApp desativa a linha em `admin_users`. Tirar o SondoView nunca chama o SondoApp**, porque a linha pode ser a senha que a pessoa já tinha lá.

| Ação | Resultado |
|---|---|
| `create` | `upsertUser` **uma vez** se tiver SondoApp ou SondoView |
| `setAppLevel` | `upsertUser` para `sondoapp`, e para `sondoview` só se a pessoa ainda não tiver o SondoApp (quem tem já tem a linha ligada e ativa; liberar não depende do SondoApp estar no ar) |
| `removeApp`, tirou o SondoApp | `deactivateUser` (derruba as sessões do SondoApp). Se a pessoa mantém o SondoView, depois `upsertUser` (reativa a linha); falha do `PUT` só vai para o log |
| `removeApp`, tirou o SondoView | nada no SondoApp. O hub deixa de emitir token do SondoView, então a sessão cai em até 1 h |
| `remove` | `deactivateUser` só se tinha o SondoApp |

App desativado no Catálogo some do `hasAccess`: tirar o SondoApp de quem tem o SondoView (com o SondoView inativo) faz só o `DELETE`, sem o `PUT`.

Testes: `apps/api/src/modules/users/admin-users.service.spec.ts`.

## Condições para ligar em produção

1. O SSO do SondoApp (commit `9cf8988` e seguintes) chegou à `main` do `api-sondoapp-v3` e está no ar.
2. A `FINAL_153` foi aplicada no banco `sondotecnica` (`admin_users.hub_user_id` existe), com o ok do usuário.
3. O hub publicado aponta `SONDOAPP_API_URL` e a chave para a API de **produção** do SondoApp.

Ordem do deploy: API do SondoView com `HUB_URL`; hub (migration, Catálogo com URL e ícone reais, ativar, reiniciar a API); front com `VITE_HUB_URL`. Deploy só com pedido explícito.
