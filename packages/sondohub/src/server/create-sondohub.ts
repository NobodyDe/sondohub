import type { JsonWebKey } from "node:crypto";
import type { RequestHandler } from "express";
import type { AssistantQuery, HubUserSync, SondoUser } from "../types.js";
import { isValidApiKey } from "./api-key.js";
import { SondohubError } from "./errors.js";
import { createTokenVerifier } from "./verify-token.js";

declare global {
  namespace Express {
    interface Request {
      /** Preenchido pelo requireUser depois de validar o token do hub. */
      sondoUser?: SondoUser;
    }
  }
}

export type SondohubOptions = {
  /** Slug do app no catálogo do hub: um token emitido para outro app é recusado. */
  audience: string;
  /** Endereço público do hub. Padrão: process.env.HUB_URL, lido na 1ª chamada. */
  hubUrl?: string;
  /** Chave que o hub manda em X-Api-Key. Padrão: process.env.SONDOHUB_API_KEY, lida a cada pedido. */
  apiKey?: string;
  /** Só para testes (veja @techlab-sp/sondohub/testing): valida contra estas chaves, sem buscar o hub. */
  jwks?: { keys: JsonWebKey[] };
};

export type Sondohub = {
  verifyToken(token: string): Promise<SondoUser>;
  requireUser: RequestHandler;
  requireApiKey: RequestHandler;
  handleUpsertUser(fn: (user: HubUserSync) => Promise<void>): RequestHandler;
  handleDeactivateUser(fn: (id: string) => Promise<void>): RequestHandler;
  handleAssistantQuery(fn: (query: AssistantQuery) => Promise<string>): RequestHandler;
};

const BEARER = /^Bearer\s+(.+)$/i;

export function createSondohub(options: SondohubOptions): Sondohub {
  let verifier: ((token: string) => Promise<SondoUser>) | null = null;

  // Lido na 1ª chamada, e não aqui: em vários apps o .env só carrega depois dos imports.
  function verifyToken(token: string): Promise<SondoUser> {
    if (!verifier) {
      const hubUrl = options.hubUrl ?? process.env.HUB_URL;
      if (!hubUrl?.trim())
        return Promise.reject(new SondohubError(503, "Login pelo SondoHub não configurado."));
      verifier = createTokenVerifier({ audience: options.audience, hubUrl, jwks: options.jwks });
    }
    return verifier(token);
  }

  const hasValidKey = (received: string | undefined) =>
    isValidApiKey(received, options.apiKey ?? process.env.SONDOHUB_API_KEY);

  const requireUser: RequestHandler = async (req, res, next) => {
    const token = BEARER.exec(req.get("authorization") ?? "")?.[1]?.trim();
    if (!token) {
      res.status(401).json({ message: "Não autenticado." });
      return;
    }
    try {
      req.sondoUser = await verifyToken(token);
    } catch (error) {
      if (error instanceof SondohubError && error.status === 503) {
        res.status(503).json({ message: error.message });
        return;
      }
      // Só code, claim e message: o erro do jose carrega o payload, com nome e e-mail da pessoa.
      const { code, claim, message } = error as { code?: string; claim?: string; message?: string };
      console.warn("[sondohub] token recusado:", { code, claim, message });
      res.status(401).json({ message: "Não autenticado." });
      return;
    }
    next();
  };

  const requireApiKey: RequestHandler = (req, res, next) => {
    if (!hasValidKey(req.get("x-api-key"))) {
      res.status(401).json({ message: "Chave de API inválida." });
      return;
    }
    next();
  };

  const notImplemented = (): RequestHandler => () => {
    throw new Error("não implementado");
  };

  return {
    verifyToken,
    requireUser,
    requireApiKey,
    handleUpsertUser: notImplemented,
    handleDeactivateUser: notImplemented,
    handleAssistantQuery: notImplemented,
  };
}
