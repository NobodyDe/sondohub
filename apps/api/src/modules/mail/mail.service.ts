import { Injectable } from '@nestjs/common';
import { env } from '../../config/env.js';

@Injectable()
export class MailService {
  async sendPasswordResetCode(to: string, code: string): Promise<void> {
    await this.send(
      to,
      'Código para redefinir sua senha do SondoHub',
      [
        `Seu código é ${code}.`,
        'Ele vale por 5 minutos e só pode ser usado uma vez.',
        'Se você não pediu a troca de senha, ignore este e-mail.',
      ].join('\n'),
    );
  }

  // Graph sendMail: a app precisa da permissão de aplicação Mail.Send no Entra ID.
  private async send(to: string, subject: string, text: string): Promise<void> {
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.MAIL_SENDER)}/sendMail`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${await this.getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            subject,
            body: { contentType: 'Text', content: text },
            toRecipients: [{ emailAddress: { address: to } }],
          },
          saveToSentItems: false,
        }),
      },
    );
    if (!res.ok) throw new Error(`Graph sendMail falhou (${res.status}): ${await res.text()}`);
  }

  // shortcut: pede um token novo a cada envio; cachear até expires_in se o volume de e-mails crescer.
  private async getToken(): Promise<string> {
    const res = await fetch(
      `https://login.microsoftonline.com/${env.AZURE_MAIL_TENANT_ID}/oauth2/v2.0/token`,
      {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: env.AZURE_MAIL_CLIENT_ID,
          client_secret: env.AZURE_MAIL_CLIENT_SECRET,
          scope: 'https://graph.microsoft.com/.default',
        }),
      },
    );
    if (!res.ok) throw new Error(`Token do Graph falhou (${res.status}): ${await res.text()}`);
    return ((await res.json()) as { access_token: string }).access_token;
  }
}
