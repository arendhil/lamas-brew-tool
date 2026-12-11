// Teor alcoólico (ABV, % v/v) a partir da OG e da FG (tarefa 0009).
//
// - "hall": fórmula "alternativa" de Hall, a do legado (calculatorHandler em js/math.js):
//     ABV = 76,08·(OG − FG)/(1,775 − OG) · (FG/0,794)
//   Mais precisa em cerveja forte.
// - "simple": a fórmula mais conhecida, ABV = 131,25·(OG − FG).
//
// Recebe densidades já corrigidas pela temperatura, que podem sair da faixa de leitura do densímetro
// (ex.: 1,200 a 100 °C com calibração a 0 °C vira 1,252). Por isso a guarda é só física.
import { LIMIT_TOLERANCE } from "./units";

export const ABV_FORMULAS = ["hall", "simple"] as const;
export type AbvFormula = (typeof ABV_FORMULAS)[number];

/** Densidade em que o denominador da fórmula de Hall zera. */
const HALL_POLE = 1.775;

const FORMULAS: Record<AbvFormula, (og: number, fg: number) => number> = {
  hall: (og, fg) => ((76.08 * (og - fg)) / (HALL_POLE - og)) * (fg / 0.794),
  simple: (og, fg) => 131.25 * (og - fg),
};

/** Verdadeiro se a FG passa da OG (além do resíduo de ponto flutuante). */
export function finalAboveOriginal(og: number, fg: number): boolean {
  return fg > og + LIMIT_TOLERANCE;
}

/**
 * ABV em %. Lança RangeError com valor não finito ou ≤ 0, OG ≥ 1,775 ou FG maior que a OG
 * (a tela valida antes; isto é só uma guarda). FG igual à OG dá 0, nunca −0.
 */
export function abvFromGravity(
  og: number,
  fg: number,
  formula: AbvFormula = "hall",
): number {
  if (
    !Number.isFinite(og) ||
    !Number.isFinite(fg) ||
    og <= 0 ||
    fg <= 0 ||
    og >= HALL_POLE ||
    finalAboveOriginal(og, fg)
  ) {
    throw new RangeError(`Densidades inválidas: OG ${og}, FG ${fg}`);
  }
  // Math.max(0, −0) é +0: FG igual (ou quase) à OG nunca vira "−0,0".
  return Math.max(0, FORMULAS[formula](og, fg));
}
