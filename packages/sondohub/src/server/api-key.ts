import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Compara a chave de API em tempo constante.
 * Sem chave esperada, recusa tudo: senão um header vazio bateria com uma chave vazia.
 */
export function isValidApiKey(received: string | undefined, expected: string | undefined): boolean {
  const key = expected?.trim();
  if (!key) return false;
  // SHA-256 dos dois lados: mesmo tamanho para o timingSafeEqual, e o tamanho da chave não vaza pelo tempo.
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(received ?? ""), hash(key));
}
