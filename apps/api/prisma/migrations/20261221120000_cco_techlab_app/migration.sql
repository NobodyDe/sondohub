-- Cadastra o CCO Techlab no catálogo, com o endereço de DEV (Vite em http://localhost:5176, strictPort).
-- Entra INATIVO nos dois bancos: inativo, o app não aparece no ▦, não recebe token e não libera CORS.
-- Assim a produção nunca aceita http://localhost por engano. Depois de rodar:
--   dev:      Catálogo → CCO Techlab → ativar
--   produção: Catálogo → CCO Techlab → trocar URL e ícone pelos reais (a origem é recalculada ao salvar; o ícone não) → ativar
-- Nível único: o hub só libera o acesso; o que a pessoa vê dentro do CCO é decidido lá.
-- origin não colide com o Gêmeo nem com o SondoApp (5173): o CCO Techlab usa a 5176.
-- ON CONFLICT: se alguém já cadastrou o CCO Techlab pelo Catálogo, a migration não mexe nele.
INSERT INTO "applications" ("id", "slug", "name", "description", "icon_url", "url", "origin", "levels", "is_active")
VALUES (
  gen_random_uuid(),
  'cco-techlab',
  'CCO Techlab',
  'Central de monitoramento do CCO Techlab',
  'http://localhost:5176/icons/logo.svg',
  'http://localhost:5176/login/sondohub',
  'http://localhost:5176',
  '[
    { "level": 1, "label": "Acesso" }
  ]'::jsonb,
  false
)
ON CONFLICT ("slug") DO NOTHING;
