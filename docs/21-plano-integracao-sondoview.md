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

**A linha em `admin_users` fica ativa enquanto a pessoa tiver o SondoApp ou o SondoView no hub.**

| Ação | Resultado |
|---|---|
| `create` | `upsertUser` **uma vez** se tiver SondoApp ou SondoView |
| `setAppLevel` | `upsertUser` para `sondoapp` ou `sondoview` |
| `removeApp`, sem nenhum dos dois | `deactivateUser` |
| `removeApp`, tirou o SondoApp e manteve o SondoView | `deactivateUser` (derruba as sessões do SondoApp) e depois `upsertUser` (reativa a linha). Falha do `PUT` só vai para o log |
| `removeApp`, tirou o SondoView e manteve o SondoApp | nada |
| `remove` | `deactivateUser` se tinha um dos dois |

Testes: `apps/api/src/modules/users/admin-users.service.spec.ts`.

## Condições para ligar em produção

1. O SSO do SondoApp (commit `9cf8988` e seguintes) chegou à `main` do `api-sondoapp-v3` e está no ar.
2. A `FINAL_153` foi aplicada no banco `sondotecnica` (`admin_users.hub_user_id` existe), com o ok do usuário.
3. O hub publicado aponta `SONDOAPP_API_URL` e a chave para a API de **produção** do SondoApp.

Ordem do deploy: API do SondoView com `HUB_URL`; hub (migration, Catálogo com URL e ícone reais, ativar, reiniciar a API); front com `VITE_HUB_URL`. Deploy só com pedido explícito.
