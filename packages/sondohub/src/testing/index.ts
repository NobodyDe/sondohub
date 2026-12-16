import { randomUUID, type JsonWebKey } from "node:crypto";
import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from "jose";

/** Como o token falso deve sair. exp em segundos epoch; null = sem exp. */
export type TestTokenOptions = {
  aud?: string;
  iss?: string;
  exp?: number | null;
  alg?: "RS256" | "HS256";
};

export type TestHub = {
  /** Passe para createSondohub({ jwks }): o app valida contra esta chave, sem buscar o hub. */
  jwks: { keys: JsonWebKey[] };
  /** Assina um token como o hub. Um claim undefined some do token. */
  signToken(claims?: Record<string, unknown>, options?: TestTokenOptions): Promise<string>;
};

const KID = "test-key";
// Só para o teste de recusa: o hub nunca assina com HS256.
const HS256_SECRET = new TextEncoder().encode("segredo-de-teste-hs256-com-32-bytes!");

/**
 * Um hub falso para os testes dos apps: gera um par RS256 e assina tokens com as mesmas claims do hub.
 * Com ele, o app testa o login sem instalar o jose.
 */
export async function createTestHub({
  hubUrl,
  audience,
}: {
  hubUrl: string;
  audience: string;
}): Promise<TestHub> {
  const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
  const publicJwk = { ...(await exportJWK(publicKey)), kid: KID, alg: "RS256", use: "sig" };

  return {
    jwks: { keys: [publicJwk as JsonWebKey] },

    async signToken(claims = {}, options = {}) {
      const now = Math.floor(Date.now() / 1000);
      const exp = options.exp === undefined ? now + 600 : options.exp;
      const payload: JWTPayload = {
        sub: randomUUID(),
        name: "Pessoa Teste",
        email: "pessoa@teste.com",
        picture: null,
        level: 1,
        iss: options.iss ?? hubUrl,
        aud: options.aud ?? audience,
        iat: now,
        ...(exp === null ? {} : { exp }),
        ...claims,
      };
      for (const key of Object.keys(payload))
        if (payload[key] === undefined) delete payload[key];

      const alg = options.alg ?? "RS256";
      return new SignJWT(payload)
        .setProtectedHeader({ alg, kid: KID })
        .sign(alg === "RS256" ? privateKey : HS256_SECRET);
    },
  };
}
