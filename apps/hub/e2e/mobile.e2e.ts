import { expect, type Page, test } from "@playwright/test";
import { mockApi } from "./mock-api.ts";

const PUBLIC_ROUTES = ["/login", "/redefinir-senha", "/docs/visao-geral", "/docs/referencia-rotas"];
const HUB_ROUTES = [
  "/",
  "/perfil",
  "/desenvolvedor/chaves",
  "/assistente",
  "/assistente/regras",
  "/admin/painel",
  "/admin/usuarios",
  "/admin/usuarios/novo",
  "/admin/usuarios/user-2",
  "/admin/aplicativos",
  "/admin/aplicativos/novo",
  "/admin/aplicativos/app-0",
  "/admin/assistente",
];
const TOUCH_SIZE = 44;

const openMenu = (page: Page) => page.getByRole("button", { name: "Abrir menu" }).click();

async function open(page: Page, route: string) {
  await mockApi(page, { loggedIn: !PUBLIC_ROUTES.includes(route) });
  await page.goto(route);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
}

for (const route of [...PUBLIC_ROUTES, ...HUB_ROUTES]) {
  test(`${route} cabe na largura e não provoca zoom nos campos`, async ({ page }) => {
    await open(page, route);

    const { overflow, zoomFields } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      // O iPhone dá zoom ao focar campo de texto com fonte menor que 16px.
      zoomFields: [
        ...document.querySelectorAll<HTMLElement>(
          "select, textarea, input:not([type=radio], [type=checkbox], [type=file], [type=range])",
        ),
      ]
        .filter((field) => parseFloat(getComputedStyle(field).fontSize) < 16)
        .map((field) => field.outerHTML.slice(0, 80)),
    }));
    expect(overflow).toBeLessThanOrEqual(0);
    expect(zoomFields).toEqual([]);
  });
}

for (const route of HUB_ROUTES) {
  test(`${route} mostra o título na primeira tela, sem o menu na frente`, async ({ page }) => {
    await open(page, route);
    // poll: o título do skeleton dá lugar ao da tela enquanto os dados chegam.
    await expect
      .poll(async () => (await page.getByRole("heading", { level: 1 }).first().boundingBox())?.y)
      .toBeLessThan(260);
  });
}

test("o menu abre, navega e fecha ao escolher um item", async ({ page }) => {
  await open(page, "/admin/usuarios");
  await expect(page.getByRole("link", { name: "Catálogo" })).toBeHidden();

  await openMenu(page);
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByRole("link", { name: "Catálogo" }).click();

  await expect(page).toHaveURL("/admin/aplicativos");
  await expect(menu).toBeHidden();
});

test("o menu fecha ao tocar no item da tela atual e no botão Fechar", async ({ page }) => {
  await open(page, "/");
  const menu = page.getByRole("dialog", { name: "Menu" });

  await openMenu(page);
  await menu.getByRole("link", { name: "Aplicativos" }).click();
  await expect(menu).toBeHidden();

  await openMenu(page);
  await menu.getByRole("button", { name: "Fechar menu" }).click();
  await expect(menu).toBeHidden();
});

test("ajuda, configurações e perfil funcionam de dentro do menu", async ({ page }) => {
  await open(page, "/");
  await openMenu(page);

  await page.getByRole("button", { name: "Ajuda" }).click();
  await page.getByRole("button", { name: "Entendi" }).click();

  await page.getByRole("button", { name: "Menu da conta" }).click();
  await page.getByRole("menuitem", { name: "Configurações" }).click();
  const settings = page.getByRole("dialog", { name: "Configurações" });
  await settings.getByRole("button", { name: "Fechar" }).click();
  await expect(settings).toBeHidden();

  await page.getByRole("button", { name: "Menu da conta" }).click();
  await page.getByRole("menuitem", { name: "Meu perfil" }).click();
  await expect(page).toHaveURL("/perfil");
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
});

test("botões do menu e dos cards têm área de toque suficiente", async ({ page }) => {
  await open(page, "/");
  const expectTouchSize = async (name: string | RegExp, role: "button" | "link" = "button") => {
    const box = await page.getByRole(role, { name }).first().boundingBox();
    expect(Math.round(Math.min(box!.width, box!.height)), String(name)).toBeGreaterThanOrEqual(TOUCH_SIZE);
  };

  await expectTouchSize("Abrir menu");
  await expectTouchSize(/^Favoritar/);
  await expectTouchSize(/^Reordenar/);

  await openMenu(page);
  await page.getByRole("dialog", { name: "Menu" }).evaluate((menu) =>
    Promise.all(menu.getAnimations().map((animation) => animation.finished)),
  );
  await expectTouchSize("Fechar menu");
  await expectTouchSize("Painel", "link");
  await expectTouchSize("Ajuda");
});

for (const [route, visible, hidden] of [
  ["/admin/usuarios", ["Usuário", "Status"], ["Cargo", "Aplicativos"]],
  ["/admin/aplicativos", ["Aplicativo", "Status"], ["Níveis", "Pessoas"]],
  ["/desenvolvedor/chaves", ["Chave", "Status"], ["Expira", "Último uso", "Criada em"]],
] as const) {
  test(`a tabela de ${route} mostra só as colunas principais, sem rolagem lateral`, async ({ page }) => {
    await open(page, route);
    const table = page.getByRole("table");
    await expect(table.getByRole("row").nth(1)).toBeVisible();

    for (const name of visible) await expect(table.getByRole("columnheader", { name, exact: true })).toBeVisible();
    for (const name of hidden) await expect(table.getByText(name, { exact: true })).toBeHidden();
    expect(await table.evaluate((el) => el.scrollWidth - el.parentElement!.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("no computador a sidebar continua fixa e sem hambúrguer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/admin/usuarios");

  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Catálogo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Recolher menu" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Cargo" })).toBeVisible();
});
