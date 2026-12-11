import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  ABV_FORMULAS,
  HYDROMETER_LIMITS,
  abvFromGravity,
  correctHydrometerReading,
  finalAboveOriginal,
  needsCoolingWarning,
  type AbvFormula,
} from "@/brewing";
import { OptionButtons } from "@/components/option-buttons";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const READING_DECIMALS = 3;
const TEMPERATURE_DECIMALS = 2;
const ABV_DECIMALS = 1;

const FORMULA_IDS: readonly string[] = ABV_FORMULAS;

function useReading(labelKey: "abv.ogReading" | "abv.fgReading") {
  return useQuantityField("gravity", {
    label: t(labelKey),
    initialUnit: "SG",
    range: HYDROMETER_LIMITS.reading,
    decimals: READING_DECIMALS,
  });
}

function useTemperature(
  labelKey:
    "abv.ogTemperature" | "abv.fgTemperature" | "hydrometer.calibration",
  initialBase?: number,
) {
  return useQuantityField("temperature", {
    label: t(labelKey),
    initialUnit: "C",
    initialBase,
    range: HYDROMETER_LIMITS.temperature,
    decimals: TEMPERATURE_DECIMALS,
  });
}

export default function AbvScreen() {
  const ogReading = useReading("abv.ogReading");
  const ogTemperature = useTemperature("abv.ogTemperature");
  const fgReading = useReading("abv.fgReading");
  const fgTemperature = useTemperature("abv.fgTemperature");
  const calibration = useTemperature(
    "hydrometer.calibration",
    HYDROMETER_LIMITS.defaultCalibrationC,
  );
  const [formula, setFormula] = useState<AbvFormula>("hall");

  const corrected = (
    reading: number | undefined,
    sampleC: number | undefined,
  ) =>
    reading !== undefined &&
    sampleC !== undefined &&
    calibration.base !== undefined
      ? correctHydrometerReading(reading, sampleC, calibration.base)
      : undefined;
  const og = corrected(ogReading.base, ogTemperature.base);
  const fg = corrected(fgReading.base, fgTemperature.base);

  // A comparação usa as densidades corrigidas; a tela nunca depende da exceção de abvFromGravity.
  const fgAboveOg =
    og !== undefined && fg !== undefined && finalAboveOriginal(og, fg);
  const abv =
    og !== undefined && fg !== undefined && !fgAboveOg
      ? abvFromGravity(og, fg, formula)
      : undefined;
  const warn = [ogTemperature.base, fgTemperature.base].some(
    (c) => c !== undefined && needsCoolingWarning(c),
  );

  const show = (value: number | undefined, decimals: number) =>
    value === undefined ? "—" : formatDecimal(value, decimals);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("abv.hint")}</Text>
      <QuantityField {...ogReading.fieldProps} />
      <QuantityField {...ogTemperature.fieldProps} />
      <QuantityField {...fgReading.fieldProps} />
      <QuantityField {...fgTemperature.fieldProps} />
      {warn && (
        <Text accessibilityRole="alert" style={styles.emphasis}>
          {t("hydrometer.coolWarning")}
        </Text>
      )}
      <QuantityField {...calibration.fieldProps} />
      <Text style={styles.hint}>{t("hydrometer.calibrationHint")}</Text>
      <View style={styles.group}>
        <Text style={styles.label}>{t("abv.formula")}</Text>
        <View style={styles.row}>
          <OptionButtons
            options={ABV_FORMULAS.map((id) => {
              const label = t(`abv.formula.${id}`);
              return {
                id,
                label,
                accessibilityLabel: t("abv.formulaLabel", { formula: label }),
              };
            })}
            selected={formula}
            onSelect={(id) => {
              if (FORMULA_IDS.includes(id)) setFormula(id as AbvFormula);
            }}
          />
        </View>
      </View>
      {fgAboveOg && (
        <Text accessibilityRole="alert" style={styles.emphasis}>
          {t("abv.fgAboveOg")}
        </Text>
      )}
      <View style={styles.group}>
        <Text style={styles.label}>{t("abv.ogCorrected")}</Text>
        <Text accessibilityLabel={t("abv.ogCorrected")} style={styles.value}>
          {show(og, READING_DECIMALS)}
        </Text>
        <Text style={styles.label}>{t("abv.fgCorrected")}</Text>
        <Text accessibilityLabel={t("abv.fgCorrected")} style={styles.value}>
          {show(fg, READING_DECIMALS)}
        </Text>
        <Text style={styles.resultLabel}>{t("abv.result")}</Text>
        <Text accessibilityLabel={t("abv.result")} style={styles.resultValue}>
          {abv === undefined ? "—" : `${show(abv, ABV_DECIMALS)} %`}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  hint: {
    color: colors.text,
    fontSize: 14,
  },
  emphasis: {
    color: colors.text,
    fontWeight: "bold",
  },
  group: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "bold",
  },
  value: {
    color: colors.text,
    fontSize: 20,
  },
  resultLabel: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  resultValue: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "bold",
  },
});
