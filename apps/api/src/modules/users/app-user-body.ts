/** O que o hub sabe de quem ganha acesso a um app. avatarUrl é a foto do perfil do hub. */
export type AppUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

/**
 * Corpo comum do PUT /sondohub/users/:id dos apps, o mesmo que o pacote @techlab-sp/sondohub lê.
 * Cada client ainda manda o campo antigo do seu app (role, adm) até todos usarem o pacote.
 */
export function appUserBody(user: AppUser, level: number) {
  return {
    name: user.name,
    email: user.email,
    picture: user.avatarUrl ?? null,
    level,
  };
}
