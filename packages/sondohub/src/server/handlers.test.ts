import { afterEach, describe, expect, it, vi } from "vitest";
import { createSondohub, SondohubError } from "./index.js";
import { fakeNext, fakeReq, fakeRes } from "./test-utils.js";

const ID = "11111111-1111-4111-8111-111111111111";
const KEY = { "x-api-key": "k" };
const sondo = createSondohub({ audience: "app", apiKey: "k" });

afterEach(() => vi.restoreAllMocks());

// O handler pode ser síncrono ou assíncrono: o await cobre os dois.
const run = async (handler: ReturnType<typeof sondo.handleUpsertUser>, req = fakeReq()) => {
  const res = fakeRes();
  await handler(req, res, fakeNext());
  return res;
};

describe("handleUpsertUser", () => {
  it("chama fn com o usuário normalizado e responde 204", async () => {
    const fn = vi.fn(async () => {});
    const res = await run(
      sondo.handleUpsertUser(fn),
      fakeReq({
        headers: KEY,
        params: { id: ID.toUpperCase() },
        body: { name: " Ana ", email: "ANA@X.COM", level: 2 },
      }),
    );
    expect(fn).toHaveBeenCalledWith({ id: ID, name: "Ana", email: "ana@x.com", picture: null, level: 2 });
    expect(res.statusCode).toBe(204);
    expect(res.ended).toBe(true);
  });

  it("sem chave: 401 e fn não é chamado", async () => {
    const fn = vi.fn(async () => {});
    const res = await run(
      sondo.handleUpsertUser(fn),
      fakeReq({ params: { id: ID }, body: { name: "Ana", email: "a@x.com" } }),
    );
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Chave de API inválida." });
    expect(fn).not.toHaveBeenCalled();
  });

  it.each([
    ["id inválido", "abc", { name: "Ana", email: "a@x.com" }],
    ["sem corpo", ID, undefined],
  ])("recusa: %s → 400", async (_, id, body) => {
    const fn = vi.fn(async () => {});
    const res = await run(sondo.handleUpsertUser(fn), fakeReq({ headers: KEY, params: { id }, body }));
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ message: "Envie name e email válidos; o id precisa ser um UUID." });
    expect(fn).not.toHaveBeenCalled();
  });

  it("fn lança SondohubError(409): responde 409 com a mensagem", async () => {
    const res = await run(
      sondo.handleUpsertUser(async () => {
        throw new SondohubError(409, "E-mail ligado a mais de um usuário.");
      }),
      fakeReq({ headers: KEY, params: { id: ID }, body: { name: "Ana", email: "a@x.com" } }),
    );
    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({ message: "E-mail ligado a mais de um usuário." });
  });

  it.each([
    ["string", "boom"],
    ["SondohubError 503", new SondohubError(503, "segredo interno")],
    ["Error", new Error("sql: senha do banco")],
  ])("fn lança %s: 500 genérico, sem vazar a mensagem", async (_, thrown) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await run(
      sondo.handleUpsertUser(async () => {
        throw thrown;
      }),
      fakeReq({ headers: KEY, params: { id: ID }, body: { name: "Ana", email: "a@x.com" } }),
    );
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ message: "Erro ao processar o pedido do SondoHub." });
  });
});

describe("handleDeactivateUser", () => {
  it("204 com o id em minúsculas", async () => {
    const fn = vi.fn(async () => {});
    const res = await run(
      sondo.handleDeactivateUser(fn),
      fakeReq({ headers: KEY, params: { id: ID.toUpperCase() } }),
    );
    expect(fn).toHaveBeenCalledWith(ID);
    expect(res.statusCode).toBe(204);
  });

  it("id inválido: 400", async () => {
    const fn = vi.fn(async () => {});
    const res = await run(sondo.handleDeactivateUser(fn), fakeReq({ headers: KEY, params: { id: "abc" } }));
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ message: "O id precisa ser um UUID." });
    expect(fn).not.toHaveBeenCalled();
  });

  it("sem chave: 401", async () => {
    const res = await run(sondo.handleDeactivateUser(async () => {}), fakeReq({ params: { id: ID } }));
    expect(res.statusCode).toBe(401);
  });
});

describe("handleAssistantQuery", () => {
  it("hubUserId e e-mail vindos dos headers", async () => {
    const fn = vi.fn(async () => "resposta");
    const res = await run(
      sondo.handleAssistantQuery(fn),
      fakeReq({
        headers: { ...KEY, "x-hub-user-id": ID.toUpperCase(), "x-hub-user-email": "Ana@X.com" },
        body: { query: " oi " },
      }),
    );
    expect(fn).toHaveBeenCalledWith({
      hubUserId: ID,
      email: "ana@x.com",
      name: null,
      level: null,
      levelLabel: null,
      query: "oi",
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, texto: "resposta" });
  });

  it("dados do corpo têm prioridade sobre os headers", async () => {
    const fn = vi.fn(async () => "ok");
    await run(
      sondo.handleAssistantQuery(fn),
      fakeReq({
        headers: { ...KEY, "x-hub-user-id": "22222222-2222-4222-8222-222222222222" },
        body: { hubUserId: ID, name: " Ana ", level: 2, levelLabel: " Admin ", query: "oi" },
      }),
    );
    expect(fn).toHaveBeenCalledWith(
      expect.objectContaining({ hubUserId: ID, name: "Ana", level: 2, levelLabel: "Admin" }),
    );
  });

  it("query cortada em 500 caracteres", async () => {
    const fn = vi.fn(async (_q: { query: string }) => "ok");
    await run(
      sondo.handleAssistantQuery(fn),
      fakeReq({ headers: KEY, body: { hubUserId: ID, query: "a".repeat(800) } }),
    );
    expect(fn.mock.calls[0][0].query).toHaveLength(500);
  });

  it.each([
    ["sem query", { hubUserId: ID }],
    ["query vazia", { hubUserId: ID, query: "   " }],
    ["hubUserId não UUID", { hubUserId: "abc", query: "oi" }],
    ["sem corpo", undefined],
  ])("%s → 400 { ok: false, texto }", async (_, body) => {
    const fn = vi.fn(async () => "ok");
    const res = await run(sondo.handleAssistantQuery(fn), fakeReq({ headers: KEY, body }));
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ ok: false, texto: "Envie hubUserId (UUID) e query." });
    expect(fn).not.toHaveBeenCalled();
  });

  it("fn lança: 500 { ok: false, texto: 'Não consegui consultar este app agora.' }", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await run(
      sondo.handleAssistantQuery(async () => {
        throw new Error("boom");
      }),
      fakeReq({ headers: KEY, body: { hubUserId: ID, query: "oi" } }),
    );
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ ok: false, texto: "Não consegui consultar este app agora." });
  });

  it("fn lança SondohubError(403): 403 { ok: false, texto: message }", async () => {
    const res = await run(
      sondo.handleAssistantQuery(async () => {
        throw new SondohubError(403, "Sem acesso.");
      }),
      fakeReq({ headers: KEY, body: { hubUserId: ID, query: "oi" } }),
    );
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ ok: false, texto: "Sem acesso." });
  });

  it("sem chave: 401", async () => {
    const res = await run(
      sondo.handleAssistantQuery(async () => "ok"),
      fakeReq({ body: { hubUserId: ID, query: "oi" } }),
    );
    expect(res.statusCode).toBe(401);
  });
});
