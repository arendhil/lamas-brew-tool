/** @jest-environment node */
import {
  HYDROMETER_LIMITS,
  correctHydrometerReading,
  needsCoolingWarning,
} from "./hydrometer";
import { convert } from "./units";

const fToC = (f: number) => convert("temperature", f, "F", "C");

// Tabela oficial do cliente (legado, math.js), correção em pontos (milésimos) com calibração a 20 °C,
// de 1 a 60 °C. A tabela não depende da leitura; a comparação é com leitura 1,000.
const CLIENT_TABLE = [
  -1.9, -1.9, -1.8, -1.8, -1.8, -1.7, -1.7, -1.6, -1.6, -1.5, -1.4, -1.3, -1.2,
  -1.1, -0.9, -0.8, -0.6, -0.4, -0.2, 0.0, 0.2, 0.4, 0.6, 0.9, 1.1, 1.4, 1.6,
  1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4.1, 4.4, 4.8, 5.1, 5.5, 5.9, 6.2, 6.6,
  7.0, 7.4, 7.8, 8.3, 8.7, 9.1, 9.5, 10.0, 10.4, 10.9, 11.4, 11.8, 12.3, 12.8,
  13.3, 13.8, 14.3, 14.8,
];

function tolerance(celsius: number): number {
  if (celsius <= 40) return 0.1;
  if (celsius <= 50) return 0.2;
  return 0.4;
}

/** Correção em pontos para leitura 1,000 e calibração a 20 °C. */
const points = (celsius: number) =>
  (correctHydrometerReading(1, celsius) - 1) * 1000;

describe("correctHydrometerReading", () => {
  // Valores congelados (tarefa 0007, seção 5), calculados fora do código.
  it.each([
    [1.05, 10, 20, 1.04846],
    [1.05, 25, 20, 1.05117],
    [1.05, 40, 20, 1.05619],
    [1.05, 60, 20, 1.06595],
    [1.01, 30, 20, 1.01251],
    [1.06, 20, 20, 1.06],
    [1.05, 25, fToC(60), 1.052],
    [1.0, 80, 20, 1.02724],
    [1.0, 81, 20, 1.0279],
  ])(
    "%p a %p °C (calibração %p °C) dá %p",
    (reading, sample, cal, expected) => {
      expect(correctHydrometerReading(reading, sample, cal)).toBeCloseTo(
        expected,
        5,
      );
    },
  );

  // Brewfather (brewfather.app/pt-BR/tools/hydrometer-correction), consultado em 2026-12-10, 3 casas.
  it.each([
    [1.0, 10, 0.999],
    [1.0, 30, 1.002],
    [1.0, 40, 1.006],
    [1.0, 50, 1.01],
    [1.0, 60, 1.015],
    [1.0, 70, 1.021],
    [1.0, 80, 1.027],
    [1.0, 81, 1.028],
    [1.0, 86, 1.031],
    [1.01, 30, 1.013],
    [1.05, 10, 1.048],
    [1.05, 25, 1.051],
    [1.05, 40, 1.056],
    [1.05, 60, 1.066],
    [1.1, 60, 1.117],
    [1.1, 80, 1.13],
  ])("bate com o Brewfather: %p a %p °C dá %p", (reading, sample, expected) => {
    const corrected = correctHydrometerReading(reading, sample, 20);
    expect(Math.round(corrected * 1000)).toBe(Math.round(expected * 1000));
  });

  it.each(CLIENT_TABLE.map((value, index) => [index + 1, value] as const))(
    "concorda com a tabela do cliente a %p °C (%p pontos)",
    (celsius, tablePoints) => {
      expect(Math.abs(points(celsius) - tablePoints)).toBeLessThanOrEqual(
        tolerance(celsius),
      );
    },
  );

  it("não reproduz o salto de 80 → 81 °C do legado (B5)", () => {
    // Legado: 26,3 → 27,6 pontos (passo de 1,3). Fórmula: passo igual ao dos vizinhos.
    const step = points(81) - points(80);
    expect(step).toBeCloseTo(points(80) - points(79), 1);
    expect(step).toBeLessThan(1);
  });

  it("concorda com a densidade da água de Tanaka et al. (2001) até 0,25 ponto, de 0 a 60 °C", () => {
    // Tanaka et al., Metrologia 38 (2001) 301. Corrigida = leitura × ρ(calibração) / ρ(amostra).
    const rho = (t: number) =>
      999.97495 *
      (1 - ((t - 3.983035) ** 2 * (t + 301.797)) / (522528.9 * (t + 69.34881)));
    for (const reading of [0.98, 1.0, 1.2]) {
      for (let celsius = 0; celsius <= 60; celsius += 0.5) {
        const tanaka = (reading * rho(20)) / rho(celsius);
        const formula = correctHydrometerReading(reading, celsius, 20);
        expect(Math.abs(formula - tanaka) * 1000).toBeLessThanOrEqual(0.25);
      }
    }
  });

  it("os coeficientes em °C do comentário dão o mesmo valor que a forma em °F", () => {
    const pC = (c: number) =>
      0.99900556 -
      2.03052997e-5 * c +
      5.88713783e-6 * c ** 2 -
      1.35781177e-8 * c ** 3;
    for (let celsius = 0; celsius <= 100; celsius += 1) {
      const ratio = pC(celsius) / pC(20);
      expect(
        Math.abs(correctHydrometerReading(1, celsius, 20) - ratio),
      ).toBeLessThan(1e-6);
    }
  });

  it("devolve a própria leitura quando a amostra está na calibração", () => {
    expect(correctHydrometerReading(1.042, 20)).toBeCloseTo(1.042, 12);
    expect(correctHydrometerReading(1.042, 15, 15)).toBeCloseTo(1.042, 12);
  });

  it("usa 20 °C como calibração padrão", () => {
    expect(HYDROMETER_LIMITS.defaultCalibrationC).toBe(20);
    expect(correctHydrometerReading(1.05, 25)).toBe(
      correctHydrometerReading(1.05, 25, 20),
    );
  });

  it("aceita os extremos em °F apesar do arredondamento", () => {
    expect(() =>
      correctHydrometerReading(1, fToC(212), fToC(32)),
    ).not.toThrow();
  });

  it.each([
    [0.979, 20, 20],
    [1.201, 20, 20],
    [1.05, -0.1, 20],
    [1.05, 100.1, 20],
    [1.05, 20, 100.1],
    [Number.NaN, 20, 20],
  ])("lança RangeError fora da faixa (%p, %p, %p)", (reading, sample, cal) => {
    expect(() => correctHydrometerReading(reading, sample, cal)).toThrow(
      RangeError,
    );
  });
});

describe("needsCoolingWarning", () => {
  it("avisa acima de 60 °C, com tolerância no limite", () => {
    expect(needsCoolingWarning(60)).toBe(false);
    expect(needsCoolingWarning(fToC(140))).toBe(false);
    expect(needsCoolingWarning(fToC(140.1))).toBe(true);
    expect(needsCoolingWarning(61)).toBe(true);
  });
});
