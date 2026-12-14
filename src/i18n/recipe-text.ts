// Textos que descrevem partes de uma receita (tarefa 0016), fora das telas para o modo brassagem (0017) e o
// PDF reaproveitarem. Módulo puro: os tipos vêm do domínio só como formato, sem importar src/brewing.
import { t } from "./index";
import { formatDecimal } from "./number";

export type TimingLike = {
  readonly stage: "mash" | "boil" | "whirlpool" | "fermentation" | "packaging";
  readonly minute?: number;
  readonly day?: number;
};

export type FermentableKindLike =
  "mash" | "dryExtract" | "liquidExtract" | "sugar";

/** "Fervura, 10 min", "Fermentação, dia 3", "Whirlpool". */
export function timingText(timing: TimingLike): string {
  const stage = t(`recipe.stage.${timing.stage}`);
  if (timing.stage === "boil" && timing.minute !== undefined) {
    return t("recipe.timing.minute", {
      stage,
      minute: formatDecimal(timing.minute, 0),
    });
  }
  if (timing.stage === "fermentation" && timing.day !== undefined) {
    return t("recipe.timing.day", {
      stage,
      day: formatDecimal(timing.day, 0),
    });
  }
  return stage;
}

/** Nome do tipo de fermentável ("Malte (mostura)", "Extrato seco"…). */
export function fermentableKindText(kind: FermentableKindLike): string {
  return t(`recipe.kind.${kind}`);
}
