/** @jest-environment node */
import {
  FG_FORMULAS,
  REFRACTOMETER_LIMITS,
  brixToGravity,
  correctBrix,
  estimateFinalGravity,
  finalBrixAboveOriginal,
  gravityToBrix,
  ogBrixFor,
} from "./refractometer";

const HALF_THOUSANDTH = 0.0005;
const EXACT = 1e-9;

describe("brixToGravity e gravityToBrix", () => {
  it.each([
    [10, 1.04],
    [12, 1.048],
    [15, 1.061],
    [20, 1.083],
  ])("%s °Bx → %s (exemplos do Brewfather)", (brix, sg) => {
    expect(Math.abs(brixToGravity(brix) - sg)).toBeLessThanOrEqual(
      HALF_THOUSANDTH,
    );
  });

  it("0 °Bx é água", () => {
    expect(brixToGravity(0)).toBe(1);
    expect(gravityToBrix(1)).toBe(0);
  });

  it.each([0, 12.3, 40])("ida e volta de %s °Bx", (brix) => {
    expect(Math.abs(gravityToBrix(brixToGravity(brix)) - brix)).toBeLessThan(
      EXACT,
    );
  });

  it("a OG em SG vai até a densidade de 40 °Bx", () => {
    expect(REFRACTOMETER_LIMITS.ogGravity.max).toBeCloseTo(1.17905, 5);
  });
});

describe("WCF", () => {
  it("divide só a leitura do refratômetro", () => {
    expect(correctBrix(12, 1.04)).toBe(12 / 1.04);
    expect(ogBrixFor("brix", 12, 1.04)).toBe(12 / 1.04);
    expect(ogBrixFor("sg", 1.048, 1.04)).toBe(gravityToBrix(1.048));
    expect(ogBrixFor("sg", 1.048, 1.1)).toBe(gravityToBrix(1.048));
  });

  it.each([0.99, 1.11, Number.NaN])("WCF %s lança", (wcf) => {
    expect(() => correctBrix(12, wcf)).toThrow(RangeError);
  });

  it("aceita os limites", () => {
    expect(() => correctBrix(12, 1)).not.toThrow();
    expect(() => correctBrix(12, 1.1)).not.toThrow();
  });
});

describe("Novotný", () => {
  // Tabela "17 °P" do post do autor (2017-01-12), com 3 casas; Brix já corrigidos.
  it.each([
    [17, 1.067],
    [15, 1.054],
    [13.2, 1.043],
    [11.6, 1.032],
    [10.4, 1.025],
    [10, 1.022],
    [9.4, 1.019],
    [8.8, 1.015],
    [8.6, 1.014],
  ])("17 / %s °Bx → %s (tabela do autor)", (fgBrix, fg) => {
    expect(
      Math.abs(estimateFinalGravity(17, fgBrix, "novotny") - fg),
    ).toBeLessThanOrEqual(HALF_THOUSANDTH);
  });

  it("calculado com os coeficientes publicados", () => {
    expect(
      Math.abs(estimateFinalGravity(17, 8.6, "novotny") - 1.0136058056),
    ).toBeLessThan(EXACT);
  });

  // Sanidade: ferramenta do Brewfather, OG em SG, WCF 1,04 (consulta de 2026-12-11).
  it.each([
    [1.052, 6.5, 1.009],
    [1.04, 5, 1.007],
    [1.06, 7, 1.008],
    [1.08, 9, 1.009],
    [1.1, 11, 1.011],
  ])("OG %s, FG %s °Bx → cerca de %s (Brewfather)", (og, fgBrix, fg) => {
    const fgEstimate = estimateFinalGravity(
      ogBrixFor("sg", og, 1.04),
      correctBrix(fgBrix, 1.04),
      "novotny",
    );
    expect(Math.abs(fgEstimate - fg)).toBeLessThanOrEqual(0.001);
  });
});

describe("Terrill", () => {
  // Calculado à mão com os coeficientes da página do autor (2011-04-07).
  it.each([
    [12, 6, 1.011679288],
    [20, 10, 1.015961],
  ])("%s / %s °Bx → %s", (ogBrix, fgBrix, fg) => {
    expect(
      Math.abs(estimateFinalGravity(ogBrix, fgBrix, "terrill") - fg),
    ).toBeLessThan(EXACT);
  });

  // Legado (cúbica antiga, sem WCF; bug B7), só como comparação: 10/5 → 1,00739; 12/6 → 1,00851;
  // 20/10 → 1,01292 (execução de math.js em node, 2026-12-11).
});

describe("bordas", () => {
  it("Novotný é o padrão", () => {
    expect(FG_FORMULAS[0]).toBe("novotny");
    expect(estimateFinalGravity(12, 6)).toBe(
      estimateFinalGravity(12, 6, "novotny"),
    );
  });

  it("Brix final maior que o original lança", () => {
    expect(finalBrixAboveOriginal(10, 10.1)).toBe(true);
    expect(() => estimateFinalGravity(10, 10.1)).toThrow(RangeError);
  });

  it("Brix final igual ao original não lança", () => {
    expect(finalBrixAboveOriginal(10, 10)).toBe(false);
    expect(() => estimateFinalGravity(10, 10)).not.toThrow();
  });

  it.each([
    [-0.1, 0],
    [40.1, 5],
    [Number.NaN, 5],
    [12, Number.NaN],
    [12, -1],
  ])("Brix %s / %s lança", (ogBrix, fgBrix) => {
    expect(() => estimateFinalGravity(ogBrix, fgBrix)).toThrow(RangeError);
  });

  it("40 / 5 °Bx (WCF 1,04) cai abaixo do piso nas duas fórmulas", () => {
    for (const formula of FG_FORMULAS) {
      expect(estimateFinalGravity(40 / 1.04, 5 / 1.04, formula)).toBeLessThan(
        REFRACTOMETER_LIMITS.minFinalGravity,
      );
    }
  });
});
