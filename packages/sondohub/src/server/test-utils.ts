// Só para os testes do pacote: fica fora do build (tsconfig.build.json).
import type { Request, Response } from "express";
import { vi, type Mock } from "vitest";

type FakeReqInit = {
  headers?: Record<string, string | undefined>;
  params?: Record<string, string>;
  body?: unknown;
};

/** Request mínimo: o que os middlewares leem (get, params, body). */
export function fakeReq({ headers = {}, params = {}, body }: FakeReqInit = {}): Request {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  );
  return { params, body, get: (name: string) => lower[name.toLowerCase()] } as unknown as Request;
}

export type FakeRes = Response & { statusCode?: number; body?: unknown; ended: boolean };

/** Response que guarda status e corpo para o teste conferir. */
export function fakeRes(): FakeRes {
  const res = {
    ended: false,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      res.ended = true;
      return res;
    },
    end() {
      res.ended = true;
      return res;
    },
  } as FakeRes;
  return res;
}

export const fakeNext = (): Mock<() => void> => vi.fn();
