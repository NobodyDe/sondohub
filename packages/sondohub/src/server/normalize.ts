import type { HubUserSync } from "../types.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id do hub. Validar antes de ir ao banco: um id que não é UUID vira 500 no Postgres. */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Lê e normaliza o usuário que o hub manda (no token ou no corpo do cadastro).
 * null = dado faltando ou inválido. O level é opcional: ausente vira null, mas presente precisa ser inteiro ≥ 1.
 */
export function readHubUser(id: unknown, data: unknown): HubUserSync | null {
  const fields = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const name = text(fields.name);
  const email = text(fields.email).toLowerCase();
  const level = fields.level ?? null;
  const validLevel = level === null || (Number.isInteger(level) && (level as number) >= 1);
  if (!isUuid(id) || !name || !email.includes("@") || !validLevel) return null;

  return {
    id: id.toLowerCase(),
    name,
    email,
    picture: text(fields.picture) || null,
    level: level as number | null,
  };
}
