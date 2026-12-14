// IBU de vários lúpulos pela fórmula de Tinseth (tarefa 0011).
//
// Utilização (Glenn Tinseth, "Glenn's Hop Utilization Numbers"; a página original saiu do ar, e a fórmula
// vem de fontes secundárias que concordam entre si, como o BeerSmith e a Grainfather):
//   U = 1,65 × 0,000125^(G − 1) × (1 − e^(−0,04·t)) / 4,15
// com G a densidade do mosto e t o tempo de fervura em minutos. A tabela 25 × 11 do legado (js/ibu.js)
// bate com a fórmula em todas as células (diferença máxima de 0,0005, arredondamento para 3 casas), o que
// confirma as constantes. Calcular pela fórmula elimina os bugs B1–B4 (docs/legado.md).
//
//   IBU (mg/L) = U × (α/100) × massa_kg × 10⁶ / volume_L × fator do formato
//
// Fator do formato: pellet rende 10 % a mais que flor. É uma convenção (atribuída a Mark Garetz), sem fonte
// primária; Tinseth não testou pellets. Aplicado em qualquer tempo de fervura (decisão do usuário, 0011).
import { BATCH_VOLUME, type Range } from "./units";

export const HOP_FORMS = ["pellet", "whole"] as const;
export type HopForm = (typeof HOP_FORMS)[number];

export const HOP_FORM_FACTOR: Readonly<Record<HopForm, number>> = {
  pellet: 1.1,
  whole: 1,
};

/** Limites dos campos, nas unidades base (L, kg, %, min). */
export const IBU_LIMITS: {
  readonly volume: Range;
  readonly mass: Range;
  readonly alpha: Range;
  readonly minutes: Range;
  readonly maxHops: number;
} = {
  volume: BATCH_VOLUME,
  mass: { min: 0, max: 10 },
  alpha: { min: 0, max: 100 },
  minutes: { min: 0, max: 240 },
  maxHops: 20,
};

const MG_PER_KG = 1_000_000;

/** Fração dos alfa-ácidos que vira amargor (Tinseth). Com 0 min dá 0. */
export function tinsethUtilization(gravity: number, minutes: number): number {
  const bigness = 1.65 * 0.000125 ** (gravity - 1);
  const boilTime = (1 - Math.exp(-0.04 * minutes)) / 4.15;
  return bigness * boilTime;
}

export type Hop = {
  readonly massKg: number;
  readonly alphaPercent: number;
  readonly minutes: number;
  readonly form: HopForm;
};

export type Wort = {
  readonly liters: number;
  readonly gravity: number;
};

function finite(...values: number[]): boolean {
  return values.every(Number.isFinite);
}

/** IBU de um lúpulo. Lança `RangeError` com volume ≤ 0, valor negativo ou não finito (guarda). */
export function hopIbu(hop: Hop, wort: Wort): number {
  const { massKg, alphaPercent, minutes, form } = hop;
  const { liters, gravity } = wort;
  if (
    !finite(massKg, alphaPercent, minutes, liters, gravity) ||
    liters <= 0 ||
    gravity <= 0 ||
    massKg < 0 ||
    alphaPercent < 0 ||
    minutes < 0
  ) {
    throw new RangeError("Valores fora da faixa para o IBU");
  }
  const utilization = tinsethUtilization(gravity, minutes);
  return (
    (utilization *
      (alphaPercent / 100) *
      massKg *
      MG_PER_KG *
      HOP_FORM_FACTOR[form]) /
    liters
  );
}

/** Soma dos IBUs, sem arredondar. */
export function totalIbu(hops: readonly Hop[], wort: Wort): number {
  return hops.reduce((sum, hop) => sum + hopIbu(hop, wort), 0);
}
