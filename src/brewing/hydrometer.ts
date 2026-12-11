// Correção de temperatura do densímetro (tarefa 0007).
//
// Modelo de razão: corrigida = leitura × p(T_amostra) / p(T_calibração), com o polinômio de uso corrente
// nas calculadoras cervejeiras (o mesmo resultado do Brewfather), em °F:
//   p(F) = 1,00130346 − 0,000134722124·F + 0,00000204052596·F² − 0,00000000232820948·F³
// Em °C (F = 1,8·C + 32), os coeficientes equivalentes são:
//   p(C) = 0,999005560 − 2,03052997e-5·C + 5,88713783e-6·C² − 1,35781177e-8·C³
// (testados contra a forma em °F; a conversa do Gemini enviada pelo cliente traz coeficientes errados,
// ver docs/tarefas/0007-correcao-temperatura-densimetro.md).
//
// Substitui a tabela aditiva do legado (oficial do cliente), que concorda com a fórmula para leitura 1,000
// até 60 °C e não reproduz o salto de 80 → 81 °C (bug B5, docs/legado.md).
import { LIMIT_TOLERANCE, convert, inRange, type Range } from "./units";

const P0 = 1.00130346;
const P1 = -0.000134722124;
const P2 = 0.00000204052596;
const P3 = -0.00000000232820948;

/** Limites, nas unidades base (SG e °C). */
export const HYDROMETER_LIMITS: {
  readonly reading: Range;
  readonly temperature: Range;
  /** Acima desta temperatura da amostra, a tela recomenda esfriar a amostra. */
  readonly warnAboveC: number;
  readonly defaultCalibrationC: number;
} = {
  reading: { min: 0.98, max: 1.2 },
  temperature: { min: 0, max: 100 },
  warnAboveC: 60,
  defaultCalibrationC: 20,
};

function waterFactor(celsius: number): number {
  const f = convert("temperature", celsius, "C", "F");
  return P0 + P1 * f + P2 * f ** 2 + P3 * f ** 3;
}

/**
 * Leitura corrigida para a temperatura de calibração do densímetro.
 * Lança RangeError fora dos limites (a tela valida antes; isto é só uma guarda).
 */
export function correctHydrometerReading(
  reading: number,
  sampleC: number,
  calibrationC: number = HYDROMETER_LIMITS.defaultCalibrationC,
): number {
  const { reading: readingRange, temperature } = HYDROMETER_LIMITS;
  if (
    !inRange(reading, readingRange) ||
    !inRange(sampleC, temperature) ||
    !inRange(calibrationC, temperature)
  ) {
    throw new RangeError(
      `Fora da faixa: leitura ${reading}, amostra ${sampleC} °C, calibração ${calibrationC} °C`,
    );
  }
  return (reading * waterFactor(sampleC)) / waterFactor(calibrationC);
}

/** Verdadeiro se a amostra está quente demais para uma leitura confiável. */
export function needsCoolingWarning(sampleC: number): boolean {
  return sampleC > HYDROMETER_LIMITS.warnAboveC + LIMIT_TOLERANCE;
}
