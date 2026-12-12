// Refratômetro: Brix ↔ SG, WCF e FG estimada de cerveja fermentando (tarefa 0010).
//
// Brix → SG (documentação do Brewfather, ferramenta de refratômetro):
//   SG = 1 + B/(258,6 − 0,88·B)        inversa: B = 258,6·(SG − 1)/(1 + 0,88·(SG − 1))
// Nenhuma das duas usa o WCF: ele só divide as leituras feitas no refratômetro (`correctBrix`).
//
// FG estimada, com os dois Brix já corrigidos pelo WCF:
// - Novotný, forma quadrática (Petr Novotný, "Počítáme: Nová korekce refraktometru", blog Diversity,
//   2017-01-12; também publicado na Zymurgy):
//   FG = 1 + 1,335e-5·Bi² − 3,239e-5·Bi·Bf + 2,916e-5·Bf² − 2,421e-3·Bi + 6,219e-3·Bf
// - Terrill, cúbica (Sean Terrill, "Refractometer FG Results", seanterrill.com, 2011-04-07):
//   FG = 1 − 0,0044993·Bi + 0,011774·Bf + 0,00027581·Bi² − 0,0012717·Bf² − 0,0000072800·Bi³
//        + 0,000063293·Bf³
//
// Substitui a fórmula cúbica antiga do legado, sem WCF (bug B7, docs/legado.md).
import { inRange, type Range } from "./units";

const BRIX_A = 258.6;
const BRIX_B = 0.88;

export function brixToGravity(brix: number): number {
  return 1 + brix / (BRIX_A - BRIX_B * brix);
}

export function gravityToBrix(sg: number): number {
  const points = sg - 1;
  return (BRIX_A * points) / (1 + BRIX_B * points);
}

const MAX_BRIX = 40;

/** Limites, nas unidades base (°Bx, fator e SG). */
export const REFRACTOMETER_LIMITS: {
  readonly brix: Range;
  readonly wcf: Range;
  readonly defaultWcf: number;
  /** OG lida no densímetro: até a densidade de 40 °Bx, para o Brix convertido ficar na faixa. */
  readonly ogGravity: Range;
  /** Abaixo disto, a FG estimada está fora da faixa em que as fórmulas foram ajustadas. */
  readonly minFinalGravity: number;
} = {
  brix: { min: 0, max: MAX_BRIX },
  wcf: { min: 1, max: 1.1 },
  defaultWcf: 1.04,
  ogGravity: { min: 1, max: brixToGravity(MAX_BRIX) },
  minFinalGravity: 0.98,
};

/** Leitura do refratômetro dividida pelo WCF. */
export function correctBrix(reading: number, wcf: number): number {
  if (!Number.isFinite(wcf) || !inRange(wcf, REFRACTOMETER_LIMITS.wcf)) {
    throw new RangeError(`WCF fora da faixa: ${wcf}`);
  }
  return reading / wcf;
}

export const OG_SOURCES = ["brix", "sg"] as const;
export type OgSource = (typeof OG_SOURCES)[number];

/** Brix original corrigido: a leitura do refratômetro passa pelo WCF; a SG do densímetro, não. */
export function ogBrixFor(
  source: OgSource,
  value: number,
  wcf: number,
): number {
  return source === "brix" ? correctBrix(value, wcf) : gravityToBrix(value);
}

export const FG_FORMULAS = ["novotny", "terrill"] as const;
export type FgFormula = (typeof FG_FORMULAS)[number];

const FORMULAS: Record<FgFormula, (bi: number, bf: number) => number> = {
  novotny: (bi, bf) =>
    1 +
    1.335e-5 * bi ** 2 -
    3.239e-5 * bi * bf +
    2.916e-5 * bf ** 2 -
    2.421e-3 * bi +
    6.219e-3 * bf,
  terrill: (bi, bf) =>
    1 -
    0.0044993 * bi +
    0.011774 * bf +
    0.00027581 * bi ** 2 -
    0.0012717 * bf ** 2 -
    0.00000728 * bi ** 3 +
    0.000063293 * bf ** 3,
};

function validBrix(brix: number): boolean {
  return Number.isFinite(brix) && inRange(brix, REFRACTOMETER_LIMITS.brix);
}

/** Verdadeiro se o Brix final (corrigido) passa do original (corrigido). */
export function finalBrixAboveOriginal(
  ogBrix: number,
  fgBrix: number,
): boolean {
  return fgBrix > ogBrix;
}

/** FG estimada a partir dos Brix original e final, os dois já corrigidos pelo WCF. */
export function estimateFinalGravity(
  ogBrix: number,
  fgBrix: number,
  formula: FgFormula = "novotny",
): number {
  if (
    !validBrix(ogBrix) ||
    !validBrix(fgBrix) ||
    finalBrixAboveOriginal(ogBrix, fgBrix)
  ) {
    throw new RangeError(`Brix fora da faixa: ${ogBrix} / ${fgBrix}`);
  }
  return FORMULAS[formula](ogBrix, fgBrix);
}
