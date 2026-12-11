/** @jest-environment node */
import { ABV_FORMULAS, abvFromGravity, finalAboveOriginal } from "./abv";
import { correctHydrometerReading } from "./hydrometer";

// Valores do legado: execução em node (2026-12-11) das funções de lamas-app-src/www/js/math.js
// (densimeterReadingCorrection, roundTo e a fórmula de calculatorHandler). O legado arredonda a OG e a
// FG corrigidas para 3 casas antes da conta e o ABV para 3 casas.
const HALF_THOUSANDTH = 3; // toBeCloseTo(…, 3): diferença < 0,0005

describe("abvFromGravity — paridade com o legado (Hall, a 20 °C)", () => {
  it.each([
    [1.05, 1.01, 5.339],
    [1.08, 1.015, 9.096],
  ])("OG %p / FG %p → %p (Hall é o padrão)", (og, fg, legacy) => {
    expect(abvFromGravity(og, fg)).toBeCloseTo(legacy, HALF_THOUSANDTH);
    expect(abvFromGravity(og, fg)).toBe(abvFromGravity(og, fg, "hall"));
  });

  it("não arredonda a OG antes da conta (o legado dá 5,480 com 1,0505 / 1,0104)", () => {
    expect(abvFromGravity(1.0505, 1.0104)).toBeCloseTo(5.35858, 5);
  });
});

describe("abvFromGravity — com a correção de temperatura da 0007", () => {
  it("OG 1,050 a 30 °C, FG 1,010 a 25 °C → 5,562 (legado: 5,635, pela tabela)", () => {
    const og = correctHydrometerReading(1.05, 30);
    const fg = correctHydrometerReading(1.01, 25);
    expect(abvFromGravity(og, fg)).toBeCloseTo(5.56243, 5);
  });

  it("OG 1,060 a 25 °C, FG 1,012 a 20 °C → 6,682 (legado: 6,655, pela tabela)", () => {
    const og = correctHydrometerReading(1.06, 25);
    const fg = correctHydrometerReading(1.012, 20);
    expect(abvFromGravity(og, fg)).toBeCloseTo(6.68166, 5);
  });
});

describe("abvFromGravity — fórmula simples", () => {
  it.each([
    [1.05, 1.01, 5.25],
    [1.1, 1.02, 10.5],
  ])("OG %p / FG %p → %p", (og, fg, expected) => {
    expect(abvFromGravity(og, fg, "simple")).toBeCloseTo(expected, 9);
  });
});

describe("abvFromGravity — bordas", () => {
  it.each(ABV_FORMULAS)("FG igual à OG dá 0, não −0 (%s)", (formula) => {
    expect(Object.is(abvFromGravity(1.05, 1.05, formula), 0)).toBe(true);
  });

  it("FG maior que a OG só por resíduo de ponto flutuante dá 0", () => {
    expect(Object.is(abvFromGravity(1.05, 1.05 + 1e-12), 0)).toBe(true);
    expect(finalAboveOriginal(1.05, 1.05 + 1e-12)).toBe(false);
  });

  it("FG maior que a OG lança RangeError", () => {
    expect(finalAboveOriginal(1.05, 1.051)).toBe(true);
    expect(() => abvFromGravity(1.05, 1.051)).toThrow(RangeError);
  });

  it.each([
    [1.775, 1.01],
    [1.8, 1.01],
    [0, 0],
    [1.05, 0],
    [-1.05, -1.1],
    [Number.NaN, 1.01],
    [1.05, Number.POSITIVE_INFINITY],
  ])("OG %p / FG %p lança RangeError", (og, fg) => {
    expect(() => abvFromGravity(og, fg)).toThrow(RangeError);
  });

  it("aceita densidades corrigidas fora da faixa de leitura", () => {
    const og = correctHydrometerReading(1.2, 100, 0);
    expect(og).toBeCloseTo(1.252, 3);
    const fg = correctHydrometerReading(0.98, 0);
    expect(fg).toBeLessThan(0.98);
    expect(abvFromGravity(og, fg)).toBeGreaterThan(0);
  });

  it("Hall é a primeira fórmula da lista", () => {
    expect(ABV_FORMULAS[0]).toBe("hall");
  });
});
