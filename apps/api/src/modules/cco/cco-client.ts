import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { env } from '../../config/env.js';
import { appUserBody, type AppUser } from '../users/app-user-body.js';

/** Apps atendidos pela API do CCO (a rota leva o slug). */
export const CCO_SLUGS = ['cco-techlab'] as const;

export const isCcoSlug = (slug: string): boolean =>
  (CCO_SLUGS as readonly string[]).includes(slug);

const TIMEOUT_MS = 5_000; // sem limite, um CCO travado prenderia a tela do painel junto.

/** Empurra para a API do CCO quem entra, muda de nível e sai. Nome e e-mail se renovam a cada login pelo hub. */
@Injectable()
export class CcoClient {
  private readonly logger = new Logger(CcoClient.name);

  /** O PUT de lá é upsert: cria o usuário (ou liga um que já existia pelo e-mail), atualiza e reativa. */
  async upsertUser(
    slug: string,
    id: string,
    user: AppUser,
    level: number,
  ): Promise<void> {
    // Variáveis opcionais: sem elas o hub sobe, mas não libera o CCO para ninguém.
    if (!env.CCO_API_URL || !env.CCO_API_KEY)
      throw new ServiceUnavailableException(
        'O CCO não está configurado no hub (CCO_API_URL e CCO_API_KEY).',
      );

    if (!(await this.send('PUT', slug, id, appUserBody(user, level))))
      throw new BadGatewayException(
        'O CCO não respondeu. Nada foi salvo; tente de novo.',
      );
  }

  /** Não lança: quem chama já revogou o acesso no hub, e sem token do hub não há login pelo hub. */
  async deactivateUser(slug: string, id: string): Promise<void> {
    await this.send('DELETE', slug, id);
  }

  /** Devolve se deu certo. O motivo da falha fica só no log (401 = chave errada, 409 = e-mail ambíguo lá, timeout = fora do ar). */
  private async send(
    method: 'PUT' | 'DELETE',
    slug: string,
    id: string,
    body?: object,
  ): Promise<boolean> {
    const url = `${env.CCO_API_URL}/sondohub/${slug}/users/${id}`;
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-api-key': env.CCO_API_KEY ?? '',
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok)
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      return true;
    } catch (error) {
      this.logger.error(`${method} ${url} falhou`, error);
      return false;
    }
  }
}
