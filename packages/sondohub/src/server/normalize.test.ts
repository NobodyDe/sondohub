import { describe, expect, it } from "vitest";
import { isUuid, readHubUser } from "./normalize.js";

const ID = "11111111-1111-4111-8111-111111111111";

describe("isUuid", () => {
  it("aceita UUID em maiúsculas ou minúsculas", () => {
    expect(isUuid(ID)).toBe(true);
    expect(isUuid(ID.toUpperCase())).toBe(true);
  });

  it.each([["abc"], [""], [123], [null], [undefined]])("recusa %s", (value) =>
    expect(isUuid(value)).toBe(false),
  );
});

describe("readHubUser", () => {
  it("normaliza: id e e-mail em minúsculas, nome sem espaços, foto vazia vira null", () =>
    expect(
      readHubUser(ID.toUpperCase(), {
        name: " Ana ",
        email: " Ana@X.com ",
        picture: "",
        level: 2,
      }),
    ).toEqual({ id: ID, name: "Ana", email: "ana@x.com", picture: null, level: 2 }));

  it("mantém a foto quando vem preenchida", () =>
    expect(
      readHubUser(ID, { name: "Ana", email: "a@x.com", picture: " https://x/a.png " })
        ?.picture,
    ).toBe("https://x/a.png"));

  it("level ausente vira null", () =>
    expect(readHubUser(ID, { name: "Ana", email: "a@x.com" })?.level).toBeNull());

  it("level null vira null", () =>
    expect(
      readHubUser(ID, { name: "Ana", email: "a@x.com", level: null })?.level,
    ).toBeNull());

  it.each([
    ["id não UUID", "abc", { name: "Ana", email: "a@x.com" }],
    ["nome vazio", ID, { name: "  ", email: "a@x.com" }],
    ["nome que não é texto", ID, { name: 42, email: "a@x.com" }],
    ["e-mail sem @", ID, { name: "Ana", email: "ana" }],
    ["level 0", ID, { name: "Ana", email: "a@x.com", level: 0 }],
    ["level 1.5", ID, { name: "Ana", email: "a@x.com", level: 1.5 }],
    ["level em texto", ID, { name: "Ana", email: "a@x.com", level: "2" }],
    ["corpo ausente", ID, undefined],
  ])("recusa: %s", (_, id, data) => expect(readHubUser(id, data)).toBeNull());
});
