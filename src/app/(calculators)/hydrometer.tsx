import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  HYDROMETER_LIMITS,
  correctHydrometerReading,
  needsCoolingWarning,
} from "@/brewing";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const READING_DECIMALS = 3;
const TEMPERATURE_DECIMALS = 2;

export default function HydrometerScreen() {
  const reading = useQuantityField("gravity", {
    label: t("hydrometer.reading"),
    initialUnit: "SG",
    range: HYDROMETER_LIMITS.reading,
    decimals: READING_DECIMALS,
  });
  const sample = useQuantityField("temperature", {
    label: t("hydrometer.sample"),
    initialUnit: "C",
    range: HYDROMETER_LIMITS.temperature,
    decimals: TEMPERATURE_DECIMALS,
  });
  const calibration = useQuantityField("temperature", {
    label: t("hydrometer.calibration"),
    initialUnit: "C",
    initialBase: HYDROMETER_LIMITS.defaultCalibrationC,
    range: HYDROMETER_LIMITS.temperature,
    decimals: TEMPERATURE_DECIMALS,
  });

  // Qualquer campo vazio ou com erro deixa o resultado vazio (o erro aparece no próprio campo).
  const result =
    reading.base !== undefined &&
    sample.base !== undefined &&
    calibration.base !== undefined
      ? correctHydrometerReading(reading.base, sample.base, calibration.base)
      : undefined;
  const warn = sample.base !== undefined && needsCoolingWarning(sample.base);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("hydrometer.hint")}</Text>
      <QuantityField {...reading.fieldProps} />
      <QuantityField {...sample.fieldProps} />
      {warn && (
        <Text accessibilityRole="alert" style={styles.warning}>
          {t("hydrometer.coolWarning")}
        </Text>
      )}
      <QuantityField {...calibration.fieldProps} />
      <Text style={styles.hint}>{t("hydrometer.calibrationHint")}</Text>
      <View style={styles.result}>
        <Text style={styles.resultLabel}>{t("hydrometer.result")}</Text>
        <Text
          accessibilityLabel={t("hydrometer.result")}
          style={styles.resultValue}
        >
          {result === undefined ? "—" : formatDecimal(result, READING_DECIMALS)}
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
  warning: {
    color: colors.text,
    fontWeight: "bold",
  },
  result: {
    gap: spacing.sm,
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
