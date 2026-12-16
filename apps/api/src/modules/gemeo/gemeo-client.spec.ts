import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env.js', () => ({ env: { GDS_APY_KEY: 'sk_gds_x' } }));
const { GemeoClient } = await import('./gemeo-client.js');

const ID = '11111111-1111-4111-8111-111111111111';
const user = { name: 'Ana', email: 'a@x.com', avatarUrl: 'https://x/a.png' };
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

describe('GemeoClient', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('PUT com role e o corpo completo', async () => {
    stubFetch({});
    await new GemeoClient().upsertUser(ID, user, 2);

    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(
      `https://gds-techlab.sondotecnica.com/sondohub/users/${ID}`,
    );
    expect(init?.method).toBe('PUT');
    expect((init?.headers as Record<string, string>)['x-api-key']).toBe(
      'sk_gds_x',
    );
    expect(JSON.parse(init?.body as string)).toEqual({
      role: 'ADMIN',
      name: 'Ana',
      email: 'a@x.com',
      picture: 'https://x/a.png',
      level: 2,
    });
  });

  it('nível 4 não existe no Gêmeo: 400 e não chama o fetch', async () => {
    stubFetch({});
    await expect(
      new GemeoClient().upsertUser(ID, user, 4),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('Gêmeo recusou: 502, para o hub não salvar', async () => {
    stubFetch({ ok: false, status: 500 });
    await expect(
      new GemeoClient().upsertUser(ID, user, 1),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });
});
