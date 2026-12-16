import type { JsonWebKey } from "node:crypto";
import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JSONWebKeySet } from "jose";
import { normalizeHubUrl } from "../hub-url.js";
import type { SondoUser } from "../types.js";
import { SondohubError } from "./errors.js";
import { readHubUser } from "./normalize.js";

export type VerifierOptions = {
  audience: string;
  hubUrl: string;
  /** Só para testes: valida contra estas chaves em vez de buscar o JWKS do hub. */
  jwks?: { keys: JsonWebKey[] };
};

/** Valida o access token do hub e devolve o usuário normalizado. Qualquer falha lança. */
export function createTokenVerifier({
  audience,
  hubUrl,
  jwks,
}: VerifierOptions): (token: string) => Promise<SondoUser> {
  const issuer = normalizeHubUrl(hubUrl);
  // O remoto guarda a chave em cache e só busca de novo quando aparece um kid novo.
  const keys = jwks
    ? createLocalJWKSet(jwks as JSONWebKeySet)
    : createRemoteJWKSet(new URL("/api/.well-known/jwks.json", issuer));

  return async (token) => {
    const { payload } = await jwtVerify(token, keys, {
      issuer, // foi o hub que emitiu?
      audience, // foi emitido para ESTE app?
      algorithms: ["RS256"], // nunca aceitar o algoritmo que o próprio token declara
      requiredClaims: ["sub", "exp"],
    });
    const user = readHubUser(payload.sub, payload);
    if (!user || user.level === null)
      throw new SondohubError(401, "Token do hub com dados inválidos.");
    return { ...user, level: user.level };
  };
}
