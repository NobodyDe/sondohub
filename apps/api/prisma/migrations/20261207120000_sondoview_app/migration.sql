-- Cadastra o SondoView no catálogo, com o endereço de DEV (Vite em http://localhost:5186).
-- Entra INATIVO nos dois bancos: inativo, o app não aparece no ▦, não recebe token e não libera CORS.
-- Depois de rodar:
--   dev:      Catálogo → SondoView → ativar
--   produção: Catálogo → SondoView → trocar URL e ícone pelos reais (a origem é recalculada ao salvar; o ícone não) → ativar
-- Nível único: o hub só libera o acesso; contratos e permissões são dados no Admin Center do SondoApp.
-- O SondoView lê admin_center_v3.admin_users do SondoApp; o hub grava essa linha pelo SondoAppClient.
-- ON CONFLICT: se alguém já cadastrou o SondoView pelo Catálogo, a migration não mexe nele.
INSERT INTO "applications" ("id", "slug", "name", "description", "icon_url", "url", "origin", "levels", "is_active")
VALUES (
  gen_random_uuid(),
  'sondoview',
  'SondoView',
  'Avanço físico, curva S e mapa das obras',
  'https://sondoview.sondotecnica.com/pwa-192.png',
  'https://sondoview.sondotecnica.com/login/sondohub',
  'https://sondoview.sondotecnica.com/',
  '[
    { "level": 1, "label": "Usuário" }
  ]'::jsonb,
  false
)
ON CONFLICT ("slug") DO NOTHING;
