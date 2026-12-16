import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { env } from '../../config/env.js';
import { appUserBody, type AppUser } from '../users/app-user-body.js';

/** Slug do SondoApp na tabela applications. */
export const SONDOAPP_SLUG = 'sondoapp';

/**
 * Slug do SondoView. Ele não tem usuários próprios: lê a tabela admin_users do SondoApp.
 * Por isso o hub grava a linha pelo mesmo SondoAppClient, e ela fica ativa enquanto a pessoa tiver um dos dois apps.
 */
export const SONDOVIEW_SLUG = 'sondoview';

const TIMEOUT_MS = 5_000; // sem limite, um SondoApp travado prenderia a tela do painel junto.

/**
 * O SondoApp guarda uma cópia do usuário (admin_center_v3.admin_users, ligado pelo hub_user_id).
 * Daqui só sai quem entra e quem sai: o nível é único, e contratos e grupos são dados no Admin Center do SondoApp.
 * Nome e e-mail se renovam sozinhos a cada login pelo hub.
 */
@Injectable()
export class SondoAppClient {
  private readonly logger = new Logger(SondoAppClient.name);

  /** O PUT de lá é upsert: cria o usuário (ou liga um que já existia pelo e-mail), atualiza e reativa. */
  async upsertUser(id: string, user: AppUser, level: number): Promise<void> {
    // Variáveis opcionais: sem elas o hub sobe, mas não libera o SondoApp para ninguém.
    if (!env.SONDOAPP_API_URL || !env.SONDOAPP_API_KEY)
      throw new ServiceUnavailableException(
        'O SondoApp não está configurado no hub (SONDOAPP_API_URL e SONDOAPP_API_KEY).',
      );

    if (!(await this.send('PUT', id, appUserBody(user, level))))
      throw new BadGatewayException(
        'O SondoApp não respondeu. Nada foi salvo; tente de novo.',
      );
  }

  /**
   * Não lança: quem chama já revogou o acesso no hub, e sem token do hub não há login pelo hub.
   * Lá o usuário só fica inativo (ativo = false) e a sessão aberta cai.
   */
  async deactivateUser(id: string): Promise<void> {
    await this.send('DELETE', id);
  }

  /** Devolve se deu certo. O motivo da falha fica só no log (401 = chave errada, 409 = e-mail ambíguo lá, timeout = fora do ar). */
  private async send(
    method: 'PUT' | 'DELETE',
    id: string,
    body?: object,
  ): Promise<boolean> {
    const url = `${env.SONDOAPP_API_URL}/sondohub/users/${id}`;
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-api-key': env.SONDOAPP_API_KEY ?? '',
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
