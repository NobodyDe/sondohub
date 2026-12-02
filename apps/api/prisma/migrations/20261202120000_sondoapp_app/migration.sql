-- Cadastra o SondoApp v3 no catálogo, com o endereço de DEV (Vite com mkcert: https://localhost:5173).
-- Entra INATIVO nos dois bancos: inativo, o app não aparece no ▦, não recebe token e não libera CORS.
-- Assim a produção nunca aceita https://localhost por engano. Depois de rodar:
--   dev:      Catálogo → SondoApp → ativar
--   produção: Catálogo → SondoApp → trocar URL e ícone pelos reais (a origem é recalculada ao salvar; o ícone não) → ativar
-- Nível único: o hub só libera o acesso; o grupo de permissões é decidido dentro do SondoApp.
-- origin não colide com o Gêmeo (http://localhost:5173): o SondoApp roda em https.
-- ON CONFLICT: se alguém já cadastrou o SondoApp pelo Catálogo, a migration não mexe nele.
INSERT INTO "applications" ("id", "slug", "name", "description", "icon_url", "url", "origin", "levels", "is_active")
VALUES (
  gen_random_uuid(),
  'sondoapp',
  'SondoApp',
  'Relatórios fotográficos, obras e documentos do SondoApp',
  'https://localhost:5173/icons/logo.svg',
  'https://localhost:5173/login/sondohub',
  'https://localhost:5173',
  '[
    { "level": 1, "label": "Usuário" }
  ]'::jsonb,
  false
)
ON CONFLICT ("slug") DO NOTHING;
