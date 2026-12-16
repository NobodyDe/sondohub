/**
 * Erro com o status HTTP que deve chegar ao cliente.
 * Nos handlers, o app lança um destes com 4xx para escolher a resposta (ex.: 409 de e-mail duplicado).
 */
export class SondohubError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "SondohubError";
    this.status = status;
  }
}
