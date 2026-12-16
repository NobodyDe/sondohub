import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestHub, type TestHub } from "../testing/index.js";
import { createSondohub } from "./index.js";
import { fakeNext, fakeReq, fakeRes } from "./test-utils.js";

const HUB_URL = "http://hub.test";
let hub: TestHub;

beforeAll(async () => {
  hub = await createTestHub({ hubUrl: HUB_URL, audience: "app" });
});

const savedEnv = { HUB_URL: process.env.HUB_URL, SONDOHUB_API_KEY: process.env.SONDOHUB_API_KEY };
afterEach(() => {
  vi.restoreAllMocks();
  for (const [name, value] of Object.entries(savedEnv))
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
});

const bearer = (value: string) => fakeReq({ headers: { authorization: value } });

describe("requireUser", () => {
  it("Bearer válido: põe req.sondoUser e chama next", async () => {
    const sondo = createSondohub({ audience: "app", hubUrl: HUB_URL, jwks: hub.jwks });
    const req = bearer(`Bearer ${await hub.signToken()}`);
    const next = fakeNext();
    await sondo.requireUser(req, fakeRes(), next);
    expect(req.sondoUser?.level).toBe(1);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("bearer minúsculo e espaços a mais funcionam", async () => {
    const sondo = createSondohub({ audience: "app", hubUrl: HUB_URL, jwks: hub.jwks });
    const next = fakeNext();
    await sondo.requireUser(bearer(`bearer    ${await hub.signToken()}  `), fakeRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([["sem header", fakeReq()], ["outro esquema", bearer("Basic abc")]])(
    "%s: 401 { message: 'Não autenticado.' }",
    async (_, req) => {
      const sondo = createSondohub({ audience: "app", hubUrl: HUB_URL, jwks: hub.jwks });
      const res = fakeRes();
      const next = fakeNext();
      await sondo.requireUser(req, res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body).toEqual({ message: "Não autenticado." });
      expect(next).not.toHaveBeenCalled();
    },
  );

  it("token de outro app: 401 e o log sem nome nem e-mail", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const sondo = createSondohub({ audience: "app", hubUrl: HUB_URL, jwks: hub.jwks });
    const res = fakeRes();
    await sondo.requireUser(bearer(`Bearer ${await hub.signToken({}, { aud: "outro" })}`), res, fakeNext());
    expect(res.statusCode).toBe(401);
    expect(warn).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warn.mock.calls[0]);
    expect(logged).not.toContain("pessoa@teste.com");
    expect(logged).not.toContain("Pessoa Teste");
  });

  it("sem HUB_URL: 503 { message: 'Login pelo SondoHub não configurado.' }", async () => {
    delete process.env.HUB_URL;
    const sondo = createSondohub({ audience: "app" });
    const res = fakeRes();
    await sondo.requireUser(bearer(`Bearer ${await hub.signToken()}`), res, fakeNext());
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ message: "Login pelo SondoHub não configurado." });
  });

  // O jose pula a checagem de aud quando audience é undefined: um token de outro app passaria.
  it.each([
    ["undefined", undefined],
    ["vazio", "  "],
  ])("audience %s: 503 e nenhum token passa, nem o de outro app", async (_, audience) => {
    const sondo = createSondohub({ audience: audience as never, hubUrl: HUB_URL, jwks: hub.jwks });
    const res = fakeRes();
    const next = fakeNext();
    await sondo.requireUser(bearer(`Bearer ${await hub.signToken({}, { aud: "outro-app" })}`), res, next);
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ message: "Login pelo SondoHub não configurado." });
    expect(next).not.toHaveBeenCalled();
  });

  it("hubUrl lido na 1ª chamada, não na criação", async () => {
    delete process.env.HUB_URL;
    const sondo = createSondohub({ audience: "app", jwks: hub.jwks });
    await expect(sondo.verifyToken(await hub.signToken())).rejects.toThrow();
    process.env.HUB_URL = HUB_URL;
    await expect(sondo.verifyToken(await hub.signToken())).resolves.toMatchObject({ level: 1 });
  });

  it("hub inacessível: 401, sem 500", { timeout: 10_000 }, async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const sondo = createSondohub({ audience: "app", hubUrl: "http://127.0.0.1:9" });
    const res = fakeRes();
    await sondo.requireUser(bearer(`Bearer ${await hub.signToken()}`), res, fakeNext());
    expect(res.statusCode).toBe(401);
  });
});

describe("requireApiKey", () => {
  it.each([
    ["sem chave configurada", undefined, "k"],
    ["chave errada", "k", "x"],
    ["sem header", "k", undefined],
  ])("recusa: %s", async (_, apiKey, header) => {
    delete process.env.SONDOHUB_API_KEY;
    const sondo = createSondohub({ audience: "app", apiKey });
    const res = fakeRes();
    const next = fakeNext();
    await sondo.requireApiKey(fakeReq({ headers: { "x-api-key": header } }), res, next);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Chave de API inválida." });
    expect(next).not.toHaveBeenCalled();
  });

  it("chave do .env com espaço e quebra de linha ainda bate", async () => {
    process.env.SONDOHUB_API_KEY = " k\n";
    const sondo = createSondohub({ audience: "app" });
    const next = fakeNext();
    await sondo.requireApiKey(fakeReq({ headers: { "X-Api-Key": "k" } }), fakeRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
