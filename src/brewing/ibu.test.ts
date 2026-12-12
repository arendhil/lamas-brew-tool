/** @jest-environment node */
import {
  HOP_FORMS,
  hopIbu,
  tinsethUtilization,
  totalIbu,
  type Hop,
  type Wort,
} from "./ibu";

const HALF_THOUSANDTH = 0.0005;
const EXACT = 1e-9;

const wort = (liters: number, gravity: number): Wort => ({ liters, gravity });
const hop = (
  grams: number,
  alphaPercent: number,
  minutes: number,
  form: Hop["form"] = "whole",
): Hop => ({ massKg: grams / 1000, alphaPercent, minutes, form });

describe("utilização de Tinseth", () => {
  // Células da tabela do legado (js/ibu.js), 3 casas.
  it.each([
    [1.03, 60, 0.276],
    [1.05, 60, 0.231],
    [1.13, 120, 0.123],
    [1.08, 30, 0.135],
    [1.05, 3, 0.029],
  ])("OG %s, %s min → %s (tabela do legado)", (gravity, minutes, expected) => {
    expect(
      Math.abs(tinsethUtilization(gravity, minutes) - expected),
    ).toBeLessThanOrEqual(HALF_THOUSANDTH);
  });

  it("0 min dá 0", () => {
    expect(tinsethUtilization(1.05, 0)).toBe(0);
  });
});

describe("IBU de um lúpulo", () => {
  // Execução da conta do legado (tabela e índices de js/ibu.js) em node, 2026-12-11. A diferença vem do
  // arredondamento da tabela.
  it.each([
    [20, 1.05, 30, 10, 60, 34.65],
    [20, 1.05, 20, 5, 15, 5.7],
    [23, 1.06, 28, 12, 60, 30.82],
  ])(
    "%s L, OG %s, %s g a %s %%, %s min → %s (legado)",
    (liters, gravity, grams, alpha, minutes, expected) => {
      expect(
        Math.abs(
          hopIbu(hop(grams, alpha, minutes), wort(liters, gravity)) - expected,
        ),
      ).toBeLessThanOrEqual(0.1);
    },
  );

  it("63 min com OG 1,040 usa a fórmula (legado 39,15: B1 usa 70 min, B4 usa a coluna 1,030)", () => {
    expect(
      Math.abs(hopIbu(hop(30, 10, 63), wort(20, 1.04)) - 38.28021061844365),
    ).toBeLessThan(EXACT);
  });

  it("75 min tem valor (legado NaN, B1)", () => {
    expect(
      Math.abs(hopIbu(hop(30, 10, 75), wort(20, 1.05)) - 36.157096116638236),
    ).toBeLessThan(EXACT);
  });

  it("0 min dá 0 (legado 4,65, B3)", () => {
    expect(hopIbu(hop(30, 10, 0), wort(20, 1.04))).toBe(0);
  });

  it("pellet rende 10 % a mais e é o primeiro formato", () => {
    expect(HOP_FORMS[0]).toBe("pellet");
    expect(
      Math.abs(
        hopIbu(hop(30, 10, 60, "pellet"), wort(20, 1.05)) - 38.05957274643136,
      ),
    ).toBeLessThan(EXACT);
  });

  it("alfa 0 e massa 0 dão 0", () => {
    expect(hopIbu(hop(30, 0, 60), wort(20, 1.05))).toBe(0);
    expect(hopIbu(hop(0, 10, 60), wort(20, 1.05))).toBe(0);
  });

  it.each([
    ["volume 0", hop(30, 10, 60), wort(0, 1.05)],
    ["volume negativo", hop(30, 10, 60), wort(-1, 1.05)],
    ["volume NaN", hop(30, 10, 60), wort(Number.NaN, 1.05)],
    ["OG infinita", hop(30, 10, 60), wort(20, Number.POSITIVE_INFINITY)],
    ["massa negativa", hop(-1, 10, 60), wort(20, 1.05)],
    ["tempo NaN", hop(30, 10, Number.NaN), wort(20, 1.05)],
  ])("%s lança", (_case, h, w) => {
    expect(() => hopIbu(h, w)).toThrow(RangeError);
  });
});

describe("total", () => {
  it("soma os lúpulos sem arredondar", () => {
    const hops = [
      hop(30, 10, 60, "pellet"),
      hop(20, 5, 15, "pellet"),
      hop(10, 4, 5, "pellet"),
    ];
    expect(
      Math.abs(totalIbu(hops, wort(20, 1.05)) - 45.36630757328187),
    ).toBeLessThan(EXACT);
  });

  it("lista vazia dá 0", () => {
    expect(totalIbu([], wort(20, 1.05))).toBe(0);
  });
});
