import { BadGatewayException, Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../config/env.js', () => ({ env: {} }));
vi.mock('argon2', () => ({ default: { hash: vi.fn(async () => 'hash') } }));

const { AdminUsersService } = await import('./admin-users.service.js');

const ID = '11111111-1111-4111-8111-111111111111';
const person = { name: 'Ana', email: 'ana@sondotecnica.com.br' };
const detail = (...slugs: string[]) => ({
  id: ID,
  ...person,
  apps: slugs.map((slug) => ({ slug, hasAccess: true, level: 1 })),
});

function setup(after: string[] = []) {
  const calls: string[] = [];
  const order: string[] = []; // CCO e gravações do banco, na ordem em que aconteceram.
  const users = {
    existsByEmail: vi.fn(async () => false),
    create: vi.fn(async () => void order.push('insert')),
    upsertAccess: vi.fn(async () => void order.push('upsertAccess')),
    deleteAccess: vi.fn(async () => void order.push('deleteAccess')),
    delete: vi.fn(async () => void order.push('delete')),
    findDetail: vi.fn(async () => detail(...after)),
  };
  const apps = {
    findBySlug: vi.fn(async (slug: string) => ({
      id: `app-${slug}`,
      slug,
      levels: [
        { level: 1, label: 'Usuário' },
        { level: 2, label: 'Admin' },
      ],
    })),
  };
  const sondoapp = {
    upsertUser: vi.fn(async () => void calls.push('PUT')),
    deactivateUser: vi.fn(async () => void calls.push('DELETE')),
  };
  const cco = {
    upsertUser: vi.fn(async () => void order.push('CCO PUT')),
    deactivateUser: vi.fn(async () => void order.push('CCO DELETE')),
  };
  const service = new AdminUsersService(
    users as never,
    apps as never,
    {} as never,
    {} as never,
    sondoapp as never,
    cco as never,
  );
  return { service, users, sondoapp, cco, calls, order };
}
const grant = (slug: string) => ({ slug, level: 1 });
const input = (...slugs: string[]) =>
  ({ ...person, password: 'senha-forte-1', apps: slugs.map(grant) }) as never;

describe('AdminUsersService: SondoApp e SondoView', () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => {
    ctx = setup(['sondoapp', 'sondoview']);
  });

  it('criar com SondoApp e SondoView chama o PUT do SondoApp uma vez', async () => {
    await ctx.service.create(input('sondoapp', 'sondoview'));
    expect(ctx.sondoapp.upsertUser).toHaveBeenCalledTimes(1);
  });

  it('criar só com SondoView chama o PUT do SondoApp', async () => {
    await ctx.service.create(input('sondoview'));
    expect(ctx.sondoapp.upsertUser).toHaveBeenCalledTimes(1);
  });

  it('liberar o SondoView para quem não tem o SondoApp chama o PUT do SondoApp', async () => {
    ctx = setup([]);
    await ctx.service.setAppLevel(ID, 'sondoview', 1);
    expect(ctx.sondoapp.upsertUser).toHaveBeenCalledWith(
      ID,
      expect.anything(),
      1,
    );
    expect(ctx.users.upsertAccess).toHaveBeenCalled();
  });

  it('liberar o SondoView para quem já tem o SondoApp não chama o SondoApp', async () => {
    ctx = setup(['sondoapp']);
    await ctx.service.setAppLevel(ID, 'sondoview', 1);
    expect(ctx.sondoapp.upsertUser).not.toHaveBeenCalled();
    expect(ctx.users.upsertAccess).toHaveBeenCalled();
  });

  it('SondoApp fora do ar ao liberar o SondoView não salva nada', async () => {
    ctx = setup([]);
    ctx.sondoapp.upsertUser.mockRejectedValue(new BadGatewayException());
    await expect(ctx.service.setAppLevel(ID, 'sondoview', 1)).rejects.toThrow(
      BadGatewayException,
    );
    expect(ctx.users.upsertAccess).not.toHaveBeenCalled();
  });

  it('tirar o SondoApp de quem mantém o SondoView: DELETE e depois PUT', async () => {
    ctx = setup(['sondoview']);
    await ctx.service.removeApp(ID, 'sondoapp');
    expect(ctx.calls).toEqual(['DELETE', 'PUT']);
  });

  it('PUT falhando depois do DELETE não lança', async () => {
    ctx = setup(['sondoview']);
    ctx.sondoapp.upsertUser.mockRejectedValue(new BadGatewayException());
    await expect(ctx.service.removeApp(ID, 'sondoapp')).resolves.toBeDefined();
    expect(ctx.calls).toEqual(['DELETE']);
  });

  it('tirar o SondoView de quem mantém o SondoApp não chama o SondoApp', async () => {
    ctx = setup(['sondoapp']);
    await ctx.service.removeApp(ID, 'sondoview');
    expect(ctx.calls).toEqual([]);
  });

  it('tirar o SondoApp sem sobrar o SondoView chama só o DELETE', async () => {
    ctx = setup([]);
    await ctx.service.removeApp(ID, 'sondoapp');
    expect(ctx.calls).toEqual(['DELETE']);
  });

  it('tirar o SondoView sem sobrar nada não chama o SondoApp', async () => {
    ctx = setup([]);
    await ctx.service.removeApp(ID, 'sondoview');
    expect(ctx.calls).toEqual([]);
  });

  it('excluir quem só tinha o SondoView não chama o SondoApp', async () => {
    ctx = setup(['sondoview']);
    await ctx.service.remove('outro-id', ID);
    expect(ctx.calls).toEqual([]);
  });

  it('excluir quem tinha o SondoApp desativa no SondoApp', async () => {
    ctx = setup(['sondoapp']);
    await ctx.service.remove('outro-id', ID);
    expect(ctx.calls).toEqual(['DELETE']);
  });

  it('PUT falhando depois do DELETE registra o erro', async () => {
    ctx = setup(['sondoview']);
    ctx.sondoapp.upsertUser.mockRejectedValue(new BadGatewayException());
    const erro = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    await ctx.service.removeApp(ID, 'sondoapp');
    expect(erro).toHaveBeenCalledTimes(1);
    erro.mockRestore();
  });

  it('criar só com SondoView manda ao SondoApp o nível do SondoView', async () => {
    await ctx.service.create({
      ...person,
      password: 'senha-forte-1',
      apps: [{ slug: 'sondoview', level: 2 }],
    } as never);
    expect(ctx.sondoapp.upsertUser).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining(person),
      2,
    );
  });

  it('tirar o SondoApp de quem tem SondoView reativa com o nível do SondoView', async () => {
    ctx = setup([]);
    ctx.users.findDetail.mockResolvedValue({
      id: ID,
      ...person,
      apps: [{ slug: 'sondoview', hasAccess: true, level: 2 }],
    } as never);
    await ctx.service.removeApp(ID, 'sondoapp');
    expect(ctx.sondoapp.upsertUser).toHaveBeenCalledWith(
      ID,
      expect.objectContaining(person),
      2,
    );
  });

  it('removeApp grava no banco do hub antes do DELETE e do PUT', async () => {
    ctx = setup(['sondoview']);
    ctx.users.deleteAccess.mockImplementation(
      async () => void ctx.calls.push('deleteAccess'),
    );
    await ctx.service.removeApp(ID, 'sondoapp');
    expect(ctx.calls).toEqual(['deleteAccess', 'DELETE', 'PUT']);
  });
});

describe('AdminUsersService: CCO Techlab', () => {
  it('criar com cco-techlab chama o PUT do CCO antes do insert', async () => {
    const { service, order } = setup(['cco-techlab']);
    await service.create(input('cco-techlab'));
    expect(order).toEqual(['CCO PUT', 'insert']);
  });

  it('liberar cco-techlab chama o PUT antes de gravar o acesso', async () => {
    const { service, order } = setup(['cco-techlab']);
    await service.setAppLevel(ID, 'cco-techlab', 1);
    expect(order).toEqual(['CCO PUT', 'upsertAccess']);
  });

  it('tirar cco-techlab grava antes e chama o DELETE do CCO', async () => {
    const { service, order } = setup([]);
    await service.removeApp(ID, 'cco-techlab');
    expect(order).toEqual(['deleteAccess', 'CCO DELETE']);
  });

  it('CCO fora do ar ao liberar: nada é gravado', async () => {
    const { service, cco, users } = setup([]);
    cco.upsertUser.mockRejectedValue(new BadGatewayException());
    await expect(service.setAppLevel(ID, 'cco-techlab', 1)).rejects.toThrow();
    expect(users.upsertAccess).not.toHaveBeenCalled();
  });

  it('excluir quem tinha cco-techlab desativa no CCO depois do delete', async () => {
    const { service, order } = setup(['cco-techlab']);
    await service.remove('outro', ID);
    expect(order).toEqual(['delete', 'CCO DELETE']);
  });
});
