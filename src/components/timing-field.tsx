import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  ADDITION_STAGES,
  RECIPE_LIMITS,
  type AdditionStage,
  type Timing,
} from "@/brewing";
import { t } from "@/i18n";
import { formatDecimal, parseDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

import { OptionButtons } from "./option-buttons";
import {
  QuantityField,
  useQuantityField,
  type QuantityFieldProps,
} from "./quantity-field";
import { TextField } from "./text-field";

const STAGE_IDS: readonly string[] = ADDITION_STAGES;

type TimingOptions = {
  /** Título da linha ("Lúpulo 2"), para os rótulos ficarem únicos na tela. */
  title: string;
  initial?: Timing;
  /** Tempo de fervura da receita; undefined se o campo está inválido (aí vale o máximo geral). */
  boilMinutes: number | undefined;
};

function readDay(text: string): number | undefined {
  const parsed = parseDecimal(text);
  if (parsed.status !== "ok") return undefined;
  const { min, max } = RECIPE_LIMITS.day;
  return Number.isInteger(parsed.value) &&
    parsed.value >= min &&
    parsed.value <= max
    ? parsed.value
    : undefined;
}

/**
 * Momento de uma adição (tarefa 0016): a etapa, o minuto (só na fervura, até o tempo de fervura) e o dia
 * (só na fermentação). `value` é undefined enquanto o campo da etapa escolhida está vazio ou inválido.
 */
export function useTimingField({ title, initial, boilMinutes }: TimingOptions) {
  const [stage, setStage] = useState<AdditionStage>(initial?.stage ?? "boil");
  const minute = useQuantityField("time", {
    label: t("recipe.itemField", { title, field: t("recipe.minute") }),
    initialUnit: "min",
    initialBase: initial?.minute,
    range: {
      min: 0,
      max: boilMinutes ?? RECIPE_LIMITS.boilMinutes.max,
    },
    decimals: 0,
  });
  const [dayText, setDayText] = useState(
    initial?.day === undefined ? "" : formatDecimal(initial.day, 0),
  );
  const day = readDay(dayText);

  const minuteValue = minute.base;
  const value = useMemo((): Timing | undefined => {
    if (stage === "boil") {
      return minuteValue === undefined
        ? undefined
        : { stage, minute: minuteValue };
    }
    if (stage === "fermentation") {
      return day === undefined ? undefined : { stage, day };
    }
    return { stage };
  }, [stage, minuteValue, day]);

  const dayLabel = t("recipe.itemField", { title, field: t("recipe.day") });
  const dayError =
    dayText.trim() !== "" && day === undefined
      ? t("recipe.dayInvalid", {
          min: RECIPE_LIMITS.day.min,
          max: RECIPE_LIMITS.day.max,
        })
      : null;

  const fieldProps: TimingFieldProps = {
    title,
    stage,
    onChangeStage: (id) => {
      if (STAGE_IDS.includes(id)) setStage(id as AdditionStage);
    },
    minute: minute.fieldProps,
    day: { label: dayLabel, text: dayText, error: dayError },
    onChangeDay: setDayText,
  };
  return { fieldProps, value };
}

export type TimingFieldProps = {
  title: string;
  stage: AdditionStage;
  onChangeStage: (stage: string) => void;
  minute: QuantityFieldProps;
  day: { label: string; text: string; error: string | null };
  onChangeDay: (text: string) => void;
};

/** Botões de etapa e, conforme a etapa, o minuto da fervura ou o dia da fermentação. */
export function TimingField({
  title,
  stage,
  onChangeStage,
  minute,
  day,
  onChangeDay,
}: TimingFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{t("recipe.stage")}</Text>
      <View style={styles.options}>
        <OptionButtons
          options={ADDITION_STAGES.map((id) => {
            const label = t(`recipe.stage.${id}`);
            return {
              id,
              label,
              accessibilityLabel: t("recipe.itemField", {
                title,
                field: label,
              }),
            };
          })}
          selected={stage}
          onSelect={onChangeStage}
        />
      </View>
      {stage === "boil" && <QuantityField {...minute} />}
      {stage === "fermentation" && (
        <TextField
          label={day.label}
          value={day.text}
          onChangeText={onChangeDay}
          keyboardType="number-pad"
          error={day.error}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "bold",
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
});
