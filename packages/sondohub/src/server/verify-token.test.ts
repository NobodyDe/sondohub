import { UnsecuredJWT } from "jose"; // só no teste: o pacote não exporta como montar um token "none"
import { beforeAll, describe, expect, it } from "vitest";
import { createTestHub, type TestHub } from "../testing/index.js";
import { createTokenVerifier } from "./verify-token.js";

const ID = "11111111-1111-4111-8111-111111111111";
const HUB_URL = "http://hub.test";

let hub: TestHub;
let verify: (token: string) => Promise<unknown>;

beforeAll(async () => {
  hub = await createTestHub({ hubUrl: HUB_URL, audience: "app" });
  verify = createTokenVerifier({ audience: "app", hubUrl: HUB_URL, jwks: hub.jwks });
});

describe("createTokenVerifier", () => {
  it("token válido devolve o SondoUser normalizado", async () => {
    const token = await hub.signToken({
      sub: ID.toUpperCase(),
      email: "Ana@X.com",
      name: "Ana",
      level: 2,
    });
    expect(await verify(token)).toEqual({
      id: ID,
      name: "Ana",
      email: "ana@x.com",
      picture: null,
      level: 2,
    });
  });

  it("hubUrl com / no fim continua batendo com o iss", async () => {
    const v = createTokenVerifier({ audience: "app", hubUrl: `${HUB_URL}/`, jwks: hub.jwks });
    await expect(v(await hub.signToken())).resolves.toMatchObject({ level: 1 });
  });

  it.each([
    ["aud de outro app", {}, { aud: "outro" }],
    ["iss errado", {}, { iss: "http://outro.test" }],
    ["expirado", {}, { exp: Math.floor(Date.now() / 1000) - 60 }],
    ["sem exp", {}, { exp: null }],
    ["HS256", {}, { alg: "HS256" as const }],
    ["sub não UUID", { sub: "abc" }, {}],
    ["sem name", { name: undefined }, {}],
    ["level 0", { level: 0 }, {}],
    ["sem level", { level: undefined }, {}],
  ])("recusa: %s", async (_, claims, options) => {
    await expect(verify(await hub.signToken(claims, options))).rejects.toThrow();
  });

  it("recusa alg none", async () => {
    const none = new UnsecuredJWT({ sub: ID, name: "Ana", email: "a@x.com", level: 1 })
      .setIssuer(HUB_URL)
      .setAudience("app")
      .setExpirationTime("10m")
      .encode();
    await expect(verify(none)).rejects.toThrow();
  });

  it("assinatura de outra chave é recusada", async () => {
    const other = await createTestHub({ hubUrl: HUB_URL, audience: "app" });
    await expect(verify(await other.signToken())).rejects.toThrow();
  });
});
