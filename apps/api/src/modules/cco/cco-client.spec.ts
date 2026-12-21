import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({
  CCO_API_URL: 'http://cco.test' as string | undefined,
  CCO_API_KEY: 'k' as string | undefined,
}));
vi.mock('../../config/env.js', () => ({ env }));
const { CcoClient, isCcoSlug } = await import('./cco-client.js');

const ID = '11111111-1111-4111-8111-111111111111';
const SLUG = 'cco-techlab';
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

describe('CcoClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    env.CCO_API_URL = 'http://cco.test';
    env.CCO_API_KEY = 'k';
  });

  it('PUT na rota da aplicação com a chave e o corpo completo', async () => {
    stubFetch({});
    await new CcoClient().upsertUser(SLUG, ID, { ...user, id: 'x' } as never, 1);

    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`http://cco.test/sondohub/cco-techlab/users/${ID}`);
    expect(init?.method).toBe('PUT');
    expect((init?.headers as Record<string, string>)['x-api-key']).toBe('k');
    expect(JSON.parse(init?.body as string)).toEqual({
      ...user,
      picture: null,
      level: 1,
    });
  });

  it('sem CCO_API_URL: 503 e não chama o fetch', async () => {
    stubFetch({});
    env.CCO_API_URL = undefined;
    await expect(
      new CcoClient().upsertUser(SLUG, ID, user, 1),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('CCO fora do ar: 502', async () => {
    stubFetch(new Error('ECONNREFUSED'));
    await expect(
      new CcoClient().upsertUser(SLUG, ID, user, 1),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('DELETE na rota da aplicação e não lança se falhar', async () => {
    stubFetch({});
    await new CcoClient().deactivateUser(SLUG, ID);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`http://cco.test/sondohub/cco-techlab/users/${ID}`);
    expect(init?.method).toBe('DELETE');

    stubFetch(new Error('ECONNREFUSED'));
    await expect(
      new CcoClient().deactivateUser(SLUG, ID),
    ).resolves.toBeUndefined();
  });

  it('isCcoSlug', () => {
    expect(isCcoSlug('cco-techlab')).toBe(true);
    expect(isCcoSlug('sondoapp')).toBe(false);
  });
});
