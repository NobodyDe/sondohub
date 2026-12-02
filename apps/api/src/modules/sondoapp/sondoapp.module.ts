import { Module } from '@nestjs/common';
import { SondoAppClient } from './sondoapp-client.js';

/** Sem controller: só a conversa com a API do SondoApp. Quem decide quando chamar é o users. */
@Module({
  providers: [SondoAppClient],
  exports: [SondoAppClient],
})
export class SondoAppModule {}
