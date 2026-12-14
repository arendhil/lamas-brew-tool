/** @jest-environment node */
import { gravityToBrix } from "./refractometer";
import {
  PITCH_RATES,
  YEAST_PRODUCTS,
  billionsPerPack,
  cellsNeeded,
  pitchYeast,
  type YeastProduct,
} from "./yeast";

/** Polinômio de Plato usual, só para comparar com o Brix. */
const plato = (sg: number) =>
  -616.868 + 1111.14 * sg - 630.272 * sg ** 2 + 135.997 * sg ** 3;

const ale = (product: YeastProduct, viabilityPercent = 100) =>
  pitchYeast({
    ratePerMlPlato: PITCH_RATES.ale,
    liters: 20,
    gravity: 1.05,
    product,
    viabilityPercent,
  });

describe("cellsNeeded", () => {
  it("20 L a 1,050 (12,385 °P)", () => {
    expect(gravityToBrix(1.05)).toBeCloseTo(12.385, 3);
    expect(cellsNeeded(0.75, 20, 1.05)).toBeCloseTo(185.78, 2);
    expect(cellsNeeded(1.5, 20, 1.05)).toBeCloseTo(371.55, 2);
  });

  it("Brix fica a 0,1 °P do polinômio de Plato em toda a faixa", () => {
    for (const sg of [1.001, 1.05, 1.1, 1.2]) {
      expect(Math.abs(gravityToBrix(sg) - plato(sg))).toBeLessThan(0.1);
    }
  });

  it("guarda: °P ≤ 0, litros ≤ 0, taxa ≤ 0 e valores não finitos", () => {
    expect(() => cellsNeeded(0.75, 20, 1)).toThrow(RangeError);
    expect(() => cellsNeeded(0.75, 20, 0.999)).toThrow(RangeError);
    expect(() => cellsNeeded(0.75, 0, 1.05)).toThrow(RangeError);
    expect(() => cellsNeeded(0, 20, 1.05)).toThrow(RangeError);
    expect(() => cellsNeeded(NaN, 20, 1.05)).toThrow(RangeError);
  });
});

describe("pitchYeast", () => {
  it("contagem por pacote do seco e do líquido", () => {
    expect(billionsPerPack(YEAST_PRODUCTS.fermentisAle)).toBeCloseTo(115, 9);
    expect(billionsPerPack(YEAST_PRODUCTS.mangroveJacks)).toBeCloseTo(50, 9);
    expect(billionsPerPack(YEAST_PRODUCTS.wyeast)).toBe(100);
  });

  it("ale, 20 L, 1,050: os exemplos da discussão", () => {
    const safale = ale(YEAST_PRODUCTS.fermentisAle);
    expect(safale.grams).toBeCloseTo(18.58, 2);
    expect(safale.packsToBuy).toBe(2);
    const wyeast = ale(YEAST_PRODUCTS.wyeast);
    expect(wyeast.grams).toBeUndefined();
    expect(wyeast.packs).toBeCloseTo(1.858, 3);
    expect(wyeast.packsToBuy).toBe(2);
    expect(ale(YEAST_PRODUCTS.whiteLabs).packs).toBeCloseTo(1.239, 3);
    expect(ale(YEAST_PRODUCTS.whiteLabs).packsToBuy).toBe(2);
    expect(ale(YEAST_PRODUCTS.imperial).packs).toBeCloseTo(0.929, 3);
    expect(ale(YEAST_PRODUCTS.imperial).packsToBuy).toBe(1);
  });

  it("lager, 20 L, 1,050", () => {
    const lager = (product: YeastProduct) =>
      pitchYeast({
        ratePerMlPlato: PITCH_RATES.lager,
        liters: 20,
        gravity: 1.05,
        product,
        viabilityPercent: 100,
      });
    expect(lager(YEAST_PRODUCTS.fermentisAle).grams).toBeCloseTo(37.16, 2);
    expect(lager(YEAST_PRODUCTS.fermentisAle).packsToBuy).toBe(4);
    expect(lager(YEAST_PRODUCTS.wyeast).packsToBuy).toBe(4);
    expect(lager(YEAST_PRODUCTS.whiteLabs).packsToBuy).toBe(3);
    expect(lager(YEAST_PRODUCTS.imperial).packsToBuy).toBe(2);
    expect(lager(YEAST_PRODUCTS.fermentisLager).grams).toBeCloseTo(61.93, 2);
    expect(lager(YEAST_PRODUCTS.fermentisLager).packsToBuy).toBe(6);
  });

  it("viabilidade: 50 % dobra; 1 % e 100 %", () => {
    const full = ale(YEAST_PRODUCTS.wyeast, 100);
    expect(ale(YEAST_PRODUCTS.wyeast, 50).packs).toBeCloseTo(
      full.packs * 2,
      12,
    );
    expect(ale(YEAST_PRODUCTS.fermentisAle, 50).grams).toBeCloseTo(37.16, 2);
    expect(ale(YEAST_PRODUCTS.wyeast, 1).packs).toBeCloseTo(
      full.packs * 100,
      9,
    );
  });

  it("arredonda para cima com folga: a conta inteira que dá 3 pacotes compra 3", () => {
    const cells = cellsNeeded(0.75, 20, 1.05);
    const result = ale({ kind: "liquid", billionsPerPack: cells / 3 });
    expect(result.packsToBuy).toBe(3);
    expect(result.actualRate).toBeCloseTo(0.75, 9);
  });

  it("taxa real com os pacotes comprados", () => {
    expect(ale(YEAST_PRODUCTS.wyeast).actualRate).toBeCloseTo(0.8074, 4);
  });

  it("extremos da faixa", () => {
    const tiny = pitchYeast({
      ratePerMlPlato: 0.25,
      liters: 0.1,
      gravity: 1.001,
      product: YEAST_PRODUCTS.fermentisAle,
      viabilityPercent: 100,
    });
    expect(tiny.cells).toBeCloseTo(0.00646, 5);
    expect(tiny.packsToBuy).toBe(1);
    const huge = pitchYeast({
      ratePerMlPlato: 3,
      liters: 10_000,
      gravity: 1.2,
      product: YEAST_PRODUCTS.imperial,
      viabilityPercent: 100,
    });
    expect(huge.cells).toBeCloseTo(1_319_387.8, 0);
    expect(huge.packsToBuy).toBe(6597);
  });

  it("guarda: contagem, massa ou viabilidade ≤ 0", () => {
    expect(() => ale({ kind: "liquid", billionsPerPack: 0 })).toThrow(
      RangeError,
    );
    expect(() => ale({ kind: "dry", billionsPerGram: 10, packKg: 0 })).toThrow(
      RangeError,
    );
    expect(() => ale(YEAST_PRODUCTS.wyeast, 0)).toThrow(RangeError);
    expect(() => ale(YEAST_PRODUCTS.wyeast, NaN)).toThrow(RangeError);
  });
});
