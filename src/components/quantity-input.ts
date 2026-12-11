// Leitura de um campo de grandeza: texto → estado, teclado e mensagem de erro.
// Sem React: usado pelo conversor e pelo useQuantityField (tarefa 0007).
import { Platform, type KeyboardTypeOptions } from "react-native";

import {
  QUANTITIES,
  baseUnit,
  convert,
  validate,
  type Quantity,
  type Range,
  type UnitOf,
} from "@/brewing";
import { t } from "@/i18n";
import { formatDecimal, parseDecimal } from "@/i18n/number";

export type QuantityStatus =
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "belowMin" }
  | { status: "aboveMax" }
  | { status: "tooLarge" }
  | { status: "ok"; base: number };

/** Texto → estado. Com `range` (na unidade base), vale a faixa; sem ele, o mínimo da grandeza. */
export function readQuantity<Q extends Quantity>(
  text: string,
  quantity: Q,
  unit: UnitOf<Q>,
  range?: Range,
): QuantityStatus {
  const parsed = parseDecimal(text);
  if (parsed.status !== "ok") return parsed;
  const validation = validate(quantity, parsed.value, unit, range);
  if (validation !== "ok") return { status: validation };
  return {
    status: "ok",
    base: convert(quantity, parsed.value, unit, baseUnit(quantity)),
  };
}

/** Valor na unidade base mostrado na unidade pedida. */
export function formatInUnit<Q extends Quantity>(
  quantity: Q,
  base: number,
  unit: UnitOf<Q>,
  decimals?: number,
): string {
  return formatDecimal(
    convert(quantity, base, baseUnit(quantity), unit),
    decimals,
  );
}

/** Teclado: a tecla "-" só onde o mínimo aceito é negativo (o decimal-pad não tem "-"). */
export function keyboardFor(
  quantity: Quantity,
  range?: Range,
): KeyboardTypeOptions {
  const min = range?.min ?? QUANTITIES[quantity].minBase;
  if (min >= 0) return "decimal-pad";
  return Platform.select<KeyboardTypeOptions>({
    ios: "numbers-and-punctuation",
    default: "numeric",
  });
}

/** Mensagem do estado, ou null quando não há erro. A faixa aparece na unidade escolhida. */
export function errorMessage<Q extends Quantity>(
  status: QuantityStatus,
  quantity: Q,
  unit: UnitOf<Q>,
  options: { range?: Range; decimals?: number; symbol: string },
): string | null {
  const { range, decimals, symbol } = options;
  switch (status.status) {
    case "empty":
    case "ok":
      return null;
    case "invalid":
      return t("number.invalid");
    case "tooLarge":
      return t("number.tooLarge");
    case "belowMin":
    case "aboveMax":
      if (range) {
        return t("number.range", {
          min: formatInUnit(quantity, range.min, unit, decimals),
          max: formatInUnit(quantity, range.max, unit, decimals),
          unit: symbol,
        });
      }
      return QUANTITIES[quantity].minBase < 0
        ? t("number.belowAbsoluteZero")
        : t("number.negative");
  }
}
