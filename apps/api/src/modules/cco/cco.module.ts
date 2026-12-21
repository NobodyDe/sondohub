import { Module } from '@nestjs/common';
import { CcoClient } from './cco-client.js';

/** Sem controller: só a conversa com a API do CCO. Quem decide quando chamar é o users. */
@Module({
  providers: [CcoClient],
  exports: [CcoClient],
})
export class CcoModule {}
