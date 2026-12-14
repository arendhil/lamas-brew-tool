/** @jest-environment node */
import {
  CARBONATION_LIMITS,
  GLUCOSE_ANHYDROUS_FACTOR,
  GRAMS_SUGAR_PER_GRAM_CO2,
  CO2_G_PER_L_PER_VOLUME,
  PRIMING_FACTOR,
  kegPressure,
  kegPressurePsi,
  primingGrams,
  primingSugar,
  residualCo2,
} from "./carbonation";
import { convert } from "./units";

const fToC = (f: number) => convert("temperature", f, "F", "C");
const GALLON_L = convert("volume", 1, "gal", "L");

describe("residualCo2", () => {
  it("segue a fórmula de Hall", () => {
    // 68 °F: 3,0378 − 0,050062·68 + 0,00026555·68²
    expect(residualCo2(20)).toBeCloseTo(0.8614872, 6);
    expect(residualCo2(0)).toBeCloseTo(1.707739, 6); // 32 °F
    expect(residualCo2(4)).toBeCloseTo(1.4832, 3);
  });

  it("fica perto da tabela do BYO (sem fonte; diferença de até 0,06 vol)", () => {
    const byo: [number, number][] = [
      [47, 1.21],
      [59, 0.988],
      [68, 0.85],
      [83, 0.655],
    ];
    for (const [f, volumes] of byo) {
      expect(Math.abs(residualCo2(fToC(f)) - volumes)).toBeLessThan(0.07);
    }
  });
});

describe("primingGrams", () => {
  it("o fator da glicose anidra é o de B. Smith (4,01)", () => {
    expect(GLUCOSE_ANHYDROUS_FACTOR).toBeCloseTo(4.01, 2);
  });

  it("reproduz o exemplo de B. Smith (5 gal, 68 °F, 2,8 vol → 147 g)", () => {
    const grams = primingGrams(5 * GALLON_L, 20, 2.8, GLUCOSE_ANHYDROUS_FACTOR);
    expect(grams).toBeCloseTo(147.1, 0);
    expect(Math.abs(grams - 147.13)).toBeLessThan(0.2);
  });

  it("reproduz a tabela de priming do BYO (142 g em 19 L)", () => {
    // A tabela dá os volumes adicionados por 142 g de cada açúcar em 19 L (5 gal).
    const residual = residualCo2(20);
    const cases: [number, number][] = [
      [GRAMS_SUGAR_PER_GRAM_CO2.sucrose, 1.96],
      [GRAMS_SUGAR_PER_GRAM_CO2.glucoseAnhydrous, 1.87],
      [GRAMS_SUGAR_PER_GRAM_CO2.glucoseMonohydrate, 1.7],
    ];
    for (const [gramsPerGram, volumes] of cases) {
      const factor = CO2_G_PER_L_PER_VOLUME * gramsPerGram;
      const grams = primingGrams(19, 20, residual + volumes, factor);
      // 0,01 vol em 19 L equivale a menos de 1 g.
      expect(Math.abs(grams - 142)).toBeLessThan(0.01 * 19 * factor);
    }
  });

  it("dá 0 com o alvo igual ao residual e negativo abaixo dele", () => {
    const r = residualCo2(20);
    expect(primingGrams(20, 20, r, 4)).toBeCloseTo(0, 10);
    expect(primingGrams(20, 20, r - 0.1, 4)).toBeLessThan(0);
  });

  it("guarda: litros ≤ 0 ou valores não finitos", () => {
    expect(() => primingGrams(0, 20, 2.5, 4)).toThrow(RangeError);
    expect(() => primingGrams(-1, 20, 2.5, 4)).toThrow(RangeError);
    expect(() => primingGrams(20, NaN, 2.5, 4)).toThrow(RangeError);
    expect(() => primingGrams(20, 20, Infinity, 4)).toThrow(RangeError);
  });
});

describe("primingSugar", () => {
  it("calcula os 4 açúcares (20 L, 20 °C, 2,5 vol)", () => {
    const at = (sugar: "sucrose" | "dextrose" | "dme" | "honey") =>
      primingSugar({ liters: 20, tempC: 20, targetVolumes: 2.5, sugar });
    expect(at("sucrose")).toBeCloseTo(124.9, 1);
    expect(at("dextrose")).toBeCloseTo(144.6, 1);
    expect(at("dme")).toBeCloseTo(202.25, 2); // 4,0117 ÷ 0,65 (com 4,01 seria 202,2)
    expect(at("honey")).toBeCloseTo(145.27, 2); // 4,0117 × 1,105 (com 4,01 seria 145,2)
  });

  it("usa os fatores da estequiometria e de B. Smith", () => {
    expect(PRIMING_FACTOR.sucrose).toBeCloseTo(3.811, 3);
    expect(PRIMING_FACTOR.dextrose).toBeCloseTo(4.413, 3);
    expect(PRIMING_FACTOR.dme).toBeCloseTo(GLUCOSE_ANHYDROUS_FACTOR / 0.65, 12);
    expect(PRIMING_FACTOR.honey).toBeCloseTo(
      GLUCOSE_ANHYDROUS_FACTOR * 1.105,
      12,
    );
  });
});

describe("kegPressure", () => {
  it("reproduz a tabela de pressão do BYO (psi)", () => {
    const table: [number, number, number][] = [
      [32, 1.8, 1.6],
      [32, 2.6, 9.2],
      [32, 3.2, 14.8],
      [32, 4.0, 22.2],
      [38, 1.8, 3.9],
      [38, 2.6, 12.3],
      [38, 3.2, 18.6],
      [38, 4.0, 26.8],
      [44, 1.8, 6.3],
      [44, 2.6, 15.5],
      [44, 3.2, 22.4],
      [44, 4.0, 31.5],
      [50, 1.8, 8.7],
      [50, 2.6, 18.8],
      [50, 3.2, 26.3],
      [50, 4.0, 36.3],
      [56, 1.8, 11.3],
      [56, 2.6, 22.2],
      [56, 3.2, 30.3],
      [56, 4.0, 41.1],
    ];
    for (const [f, volumes, psi] of table) {
      expect(Math.abs(kegPressurePsi(fToC(f), volumes) - psi)).toBeLessThan(
        0.1,
      );
    }
  });

  it("38 °F e 2,5 vol dá 11,25 psi", () => {
    expect(kegPressurePsi(fToC(38), 2.5)).toBeCloseTo(11.246, 3);
  });

  it("converte para bar", () => {
    expect(kegPressure(4, 2.5)).toBeCloseTo(
      convert("pressure", kegPressurePsi(4, 2.5), "psi", "bar"),
      12,
    );
    expect(kegPressure(4, 2.5)).toBeCloseTo(0.818, 3);
  });

  it("na borda da faixa: 0 °C e 1,8 vol dá pouco; fora dela pode dar negativo", () => {
    const { kegTarget, kegTemperature } = CARBONATION_LIMITS;
    expect(kegPressurePsi(kegTemperature.min, kegTarget.min)).toBeCloseTo(
      1.57,
      2,
    );
    expect(kegPressurePsi(kegTemperature.max, kegTarget.max)).toBeCloseTo(
      41.095,
      3,
    );
    expect(kegPressurePsi(0, 1.5)).toBeLessThan(0);
  });

  it("guarda: valores não finitos", () => {
    expect(() => kegPressure(NaN, 2.5)).toThrow(RangeError);
    expect(() => kegPressure(4, Infinity)).toThrow(RangeError);
  });
});
