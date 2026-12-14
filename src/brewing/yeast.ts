// Inoculação de fermento: células necessárias e quantos pacotes usar (tarefa 0014).
// O legado só tinha os campos (inocolation.html, bug B8); não há paridade. Fontes na tarefa 0014.
//
//   células (bilhões) = taxa (milhões/mL/°P) × volume (L) × °P
// (milhões × mL = milhões × 1000 × L; ÷ 1000 para bilhões). O °P vem de `gravityToBrix`: Brix e Plato
// diferem em no máximo 0,07 °P entre 1,001 e 1,200.
//
// Taxas: ale 0,75 e lager 1,5 (C. White e J. Zainasheff, "Yeast"); ale e lager fortes (OG ≥ 1,060) 1,0 e
// 2,0 (presets do Brewfather).
//
// Contagens: mínimo de cada fabricante para a linha (2026-12-13):
// - Fermentis SafAle > 1,0×10¹⁰ cfu/g e SafLager > 6,0×10⁹ cfu/g, sachê de 11,5 g (fermentis.com);
// - Lallemand LalBrew ≥ 5×10⁹ CFU/g, 11 g (ficha técnica);
// - Mangrove Jack's Craft Series > 5×10⁹ células/g, 10 g (livreto V6, 2019);
// - White Labs PurePitch Next Generation: 2,15×10⁹ células/mL × 70 mL ≈ 150 bilhões (estimativa: o
//   fabricante não publica o total);
// - Wyeast Activator: mínimo de 100 bilhões (wyeastlab.com);
// - Imperial Yeast: 200 bilhões (FAQ da Imperial).
import { gravityToBrix } from "./refractometer";
import { BATCH_VOLUME, WORT_GRAVITY, type Range } from "./units";

export const PITCH_PRESETS = [
  "ale",
  "aleStrong",
  "lager",
  "lagerStrong",
] as const;
export type PitchPreset = (typeof PITCH_PRESETS)[number];

/** Taxas em milhões de células por mL e por °P. */
export const PITCH_RATES: Readonly<Record<PitchPreset, number>> = {
  ale: 0.75,
  aleStrong: 1,
  lager: 1.5,
  lagerStrong: 2,
};

export type YeastProduct =
  | {
      readonly kind: "dry";
      readonly billionsPerGram: number;
      readonly packKg: number;
    }
  | { readonly kind: "liquid"; readonly billionsPerPack: number };

/** Marcas da lista, na ordem da tela. "Outro seco" e "Outro líquido" são montados pela tela. */
export const YEAST_PRODUCTS = {
  fermentisAle: { kind: "dry", billionsPerGram: 10, packKg: 0.0115 },
  fermentisLager: { kind: "dry", billionsPerGram: 6, packKg: 0.0115 },
  lallemand: { kind: "dry", billionsPerGram: 5, packKg: 0.011 },
  mangroveJacks: { kind: "dry", billionsPerGram: 5, packKg: 0.01 },
  whiteLabs: { kind: "liquid", billionsPerPack: 150 },
  wyeast: { kind: "liquid", billionsPerPack: 100 },
  imperial: { kind: "liquid", billionsPerPack: 200 },
} as const satisfies Readonly<Record<string, YeastProduct>>;
export type YeastProductId = keyof typeof YEAST_PRODUCTS;

/** Contagens que não vêm de um número publicado pelo fabricante (a tela avisa). */
export const ESTIMATED_PRODUCTS: readonly YeastProductId[] = ["whiteLabs"];

/** Limites dos campos, nas unidades base. */
export const YEAST_LIMITS: {
  readonly rate: Range;
  readonly viability: Range;
  readonly volume: Range;
  readonly gravity: Range;
  readonly billionsPerGram: Range;
  readonly packKg: Range;
  readonly billionsPerPack: Range;
} = {
  rate: { min: 0.25, max: 3 },
  viability: { min: 1, max: 100 },
  volume: BATCH_VOLUME,
  gravity: WORT_GRAVITY,
  billionsPerGram: { min: 1, max: 30 },
  packKg: { min: 0.001, max: 1 },
  billionsPerPack: { min: 1, max: 1000 },
};

/** Folga para o arredondamento para cima (2,0000000000000004 pacotes são 2). */
const CEIL_TOLERANCE = 1e-9;

function finite(...values: number[]): void {
  if (!values.every(Number.isFinite)) {
    throw new RangeError("Valores não finitos na inoculação");
  }
}

/** Células por pacote, em bilhões. */
export function billionsPerPack(product: YeastProduct): number {
  return product.kind === "dry"
    ? product.billionsPerGram * product.packKg * 1000
    : product.billionsPerPack;
}

/** Células necessárias, em bilhões. Lança `RangeError` com °P ≤ 0, litros ≤ 0 ou taxa ≤ 0 (guarda). */
export function cellsNeeded(
  ratePerMlPlato: number,
  liters: number,
  gravity: number,
): number {
  finite(ratePerMlPlato, liters, gravity);
  const plato = gravityToBrix(gravity);
  if (plato <= 0 || liters <= 0 || ratePerMlPlato <= 0) {
    throw new RangeError("Taxa, volume e °P devem ser maiores que 0");
  }
  return ratePerMlPlato * liters * plato;
}

export type PitchInput = {
  readonly ratePerMlPlato: number;
  readonly liters: number;
  readonly gravity: number;
  readonly product: YeastProduct;
  readonly viabilityPercent: number;
};

export type PitchResult = {
  /** Células necessárias, em bilhões. */
  readonly cells: number;
  /** Gramas de fermento seco (só no seco), sem arredondar. */
  readonly grams?: number;
  /** Pacotes, sem arredondar. */
  readonly packs: number;
  /** Pacotes a comprar (arredondado para cima). */
  readonly packsToBuy: number;
  /** Taxa real com os pacotes a comprar, em milhões/mL/°P. */
  readonly actualRate: number;
};

/** Quanto fermento inocular. Lança `RangeError` com contagem, massa ou viabilidade ≤ 0 (guarda). */
export function pitchYeast(input: PitchInput): PitchResult {
  const { ratePerMlPlato, liters, gravity, product, viabilityPercent } = input;
  const cells = cellsNeeded(ratePerMlPlato, liters, gravity);
  const perPack = billionsPerPack(product);
  finite(perPack, viabilityPercent);
  if (perPack <= 0 || viabilityPercent <= 0) {
    throw new RangeError("Contagem e viabilidade devem ser maiores que 0");
  }
  const viable = viabilityPercent / 100;
  const packs = cells / (perPack * viable);
  const packsToBuy = Math.max(1, Math.ceil(packs - CEIL_TOLERANCE));
  const actualRate = (ratePerMlPlato * (packsToBuy * perPack * viable)) / cells;
  const grams =
    product.kind === "dry"
      ? cells / (product.billionsPerGram * viable)
      : undefined;
  return grams === undefined
    ? { cells, packs, packsToBuy, actualRate }
    : { cells, grams, packs, packsToBuy, actualRate };
}
