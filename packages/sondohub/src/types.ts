/** O usuário dentro de um app: é o que vai no access token do hub. */
export type SondoUser = {
  id: string;
  name: string;
  email: string;
  picture: string | null;
  level: number;
};

/** Um app no launcher (▦). */
export type LauncherApp = {
  slug: string;
  name: string;
  description: string;
  iconUrl: string;
  url: string;
};

/** Resposta de POST {hub}/api/sso/token. */
export type TokenResponse = {
  accessToken: string;
  expiresIn: number;
  user: SondoUser;
};

/** Usuário que o hub manda no cadastro (PUT /sondohub/users/:id). O level só é null em hub antigo. */
export type HubUserSync = Omit<SondoUser, "level"> & { level: number | null };

/** Pergunta que o assistente do hub faz a um app (POST /sondohub/assistant/query). */
export type AssistantQuery = {
  hubUserId: string;
  email: string | null;
  name: string | null;
  level: number | null;
  levelLabel: string | null;
  query: string;
};
