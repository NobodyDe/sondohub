import type { SondoAuth } from "./create-sondo-auth.js";

/** A API do app recusou a troca. status 0 = nem chegou à API (rede, CORS, API fora do ar). */
export class HubExchangeError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HubExchangeError";
    this.status = status;
  }
}

/**
 * Troca o token do hub pela sessão do app: POST na rota de login pelo hub da API do app,
 * com o token do hub no Bearer. Onde guardar a sessão que volta é decisão do app.
 */
export async function exchangeHubToken<T>(
  auth: Pick<SondoAuth, "getAccessToken">,
  url: string,
): Promise<T> {
  const token = await auth.getAccessToken();
  let response: Response;
  try {
    // Sem corpo: um "null" com content-type JSON é recusado pelo express.json com 400.
    response = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new HubExchangeError(0, "Não foi possível falar com a API do app.");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string; error?: string } | null;
    throw new HubExchangeError(
      response.status,
      body?.message || body?.error || `A API do app respondeu ${response.status}.`,
    );
  }
  return (await response.json()) as T;
}
