import { describe, expect, it } from "vitest";
import { normalizeHubUrl } from "./hub-url.js";

describe("normalizeHubUrl", () => {
  it("tira espaços e todas as / do fim", () =>
    expect(normalizeHubUrl(" https://hub.sondotecnica.com// ")).toBe(
      "https://hub.sondotecnica.com",
    ));

  it("deixa como está o endereço já limpo", () =>
    expect(normalizeHubUrl("http://localhost:5180")).toBe(
      "http://localhost:5180",
    ));
});
