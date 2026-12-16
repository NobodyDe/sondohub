import { afterEach, describe, expect, it, vi } from "vitest";
import { createSondoAuth, exchangeHubToken, HubExchangeError } from "./index.js";

const auth = { getAccessToken: async () => "tk" };
const URL_TROCA = "http://api.test/api/auth/sondohub";

const stubFetch = (status: number, body?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      body === undefined
        ? new Response("erro", { status })
        : new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }),
    ),
  );

afterEach(() => vi.unstubAllGlobals());

const caught = (promise: Promise<unknown>) => promise.then(() => null, (error: unknown) => error);

describe("exchangeHubToken", () => {
  it("manda o token do hub no Bearer e devolve o JSON", async () => {
    stubFetch(200, { token: "sessao" });
    expect(await exchangeHubToken(auth, URL_TROCA)).toEqual({ token: "sessao" });
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(URL_TROCA);
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer tk");
    expect(init?.body).toBeUndefined();
  });

  it("403 com { message }: HubExchangeError(403, message)", async () => {
    stubFetch(403, { message: "Usuário inativo." });
    const error = await caught(exchangeHubToken(auth, URL_TROCA));
    expect(error).toBeInstanceOf(HubExchangeError);
    expect(error).toMatchObject({ status: 403, message: "Usuário inativo." });
  });

  it("409 com { auth: false, error }: usa o error", async () => {
    stubFetch(409, { auth: false, error: "E-mail duplicado." });
    expect(await caught(exchangeHubToken(auth, URL_TROCA))).toMatchObject({
      status: 409,
      message: "E-mail duplicado.",
    });
  });

  it("sem corpo JSON: mensagem padrão com o status", async () => {
    stubFetch(500);
    expect(await caught(exchangeHubToken(auth, URL_TROCA))).toMatchObject({
      status: 500,
      message: "A API do app respondeu 500.",
    });
  });

  it("falha de rede: status 0", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect(await caught(exchangeHubToken(auth, URL_TROCA))).toMatchObject({
      status: 0,
      message: "Não foi possível falar com a API do app.",
    });
  });
});

describe("createSondoAuth", () => {
  it("tira a / do fim do hubUrl", () =>
    expect(createSondoAuth({ hubUrl: "http://hub.test/" }).hubUrl).toBe("http://hub.test"));
});
