import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({
  SONDOAPP_API_URL: 'http://sondoapp.test/api' as string | undefined,
  SONDOAPP_API_KEY: 'sk_sondo_x' as string | undefined,
}));
vi.mock('../../config/env.js', () => ({ env }));
const { SondoAppClient } = await import('./sondoapp-client.js');

const ID = '11111111-1111-4111-8111-111111111111';
const user = { name: 'Ana', email: 'ana@sondotecnica.com.br' };
const stubFetch = (response: Partial<Response> | Error) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      response instanceof Error
        ? Promise.reject(response)
        : Promise.resolve({
            ok: true,
            text: () => Promise.resolve(''),
            ...response,
          }),
    ),
  );

describe('SondoAppClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    env.SONDOAPP_API_URL = 'http://sondoapp.test/api';
    env.SONDOAPP_API_KEY = 'sk_sondo_x';
  });

  it('PUT com a chave e o corpo completo', async () => {
    stubFetch({});
    await new SondoAppClient().upsertUser(ID, { ...user, id: 'x' } as never, 1);

    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`http://sondoapp.test/api/sondohub/users/${ID}`);
    expect(init?.method).toBe('PUT');
    expect((init?.headers as Record<string, string>)['x-api-key']).toBe(
      'sk_sondo_x',
    );
    expect(JSON.parse(init?.body as string)).toEqual({
      ...user,
      picture: null,
      level: 1,
    });
  });

  it('SondoApp recusou: 502, para o hub não salvar', async () => {
    stubFetch({ ok: false, status: 409 });
    await expect(
      new SondoAppClient().upsertUser(ID, user, 1),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('sem configuração: 503 e não chama o SondoApp', async () => {
    stubFetch({});
    env.SONDOAPP_API_KEY = undefined;
    await expect(
      new SondoAppClient().upsertUser(ID, user, 1),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('inativar não lança nem com o SondoApp fora do ar', async () => {
    stubFetch(new Error('ECONNREFUSED'));
    await expect(
      new SondoAppClient().deactivateUser(ID),
    ).resolves.toBeUndefined();
  });
});
