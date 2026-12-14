import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  BOTTLE_SAFE_VOLUMES,
  CARBONATION_LIMITS,
  ESTIMATED_SUGARS,
  KEG_PRESSURE_WARNING_PSI,
  PRIMING_SUGARS,
  kegPressurePsi,
  convert,
  primingSugar,
  residualCo2,
  type PrimingSugar,
} from "@/brewing";
import { OptionButtons } from "@/components/option-buttons";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const MODES = ["bottle", "keg"] as const;
type Mode = (typeof MODES)[number];
const MODE_IDS: readonly string[] = MODES;
const SUGAR_IDS: readonly string[] = PRIMING_SUGARS;

const VOLUMES_DECIMALS = 2;
const TEMPERATURE_DECIMALS = 1;
const VOLUME_DECIMALS = 2;
const SUGAR_DECIMALS = 1;
const BAR_DECIMALS = 2;
const PSI_DECIMALS = 1;

/** Valor como aparece na tela; o aviso de "não precisa" usa este número (parecer do paranoico, item 6). */
function rounded(value: number, decimals: number): number {
  return Number(value.toFixed(decimals));
}

function show(value: number | undefined, decimals: number): string {
  return value === undefined
    ? "—"
    : formatDecimal(Math.max(0, rounded(value, decimals)), decimals);
}

export default function CarbonationScreen() {
  const [mode, setMode] = useState<Mode>("bottle");
  const [sugar, setSugar] = useState<PrimingSugar>("sucrose");
  const isBottle = mode === "bottle";

  const target = useQuantityField("co2", {
    label: t("carbonation.target"),
    initialUnit: "vol",
    range: isBottle
      ? CARBONATION_LIMITS.bottleTarget
      : CARBONATION_LIMITS.kegTarget,
    decimals: VOLUMES_DECIMALS,
  });
  const volume = useQuantityField("volume", {
    label: t("carbonation.volume"),
    initialUnit: "L",
    range: CARBONATION_LIMITS.volume,
    decimals: VOLUME_DECIMALS,
  });
  const primingTemp = useQuantityField("temperature", {
    label: t("carbonation.primingTemperature"),
    initialUnit: "C",
    range: CARBONATION_LIMITS.primingTemperature,
    decimals: TEMPERATURE_DECIMALS,
  });
  const kegTemp = useQuantityField("temperature", {
    label: t("carbonation.kegTemperature"),
    initialUnit: "C",
    range: CARBONATION_LIMITS.kegTemperature,
    decimals: TEMPERATURE_DECIMALS,
  });

  const residual =
    primingTemp.base === undefined ? undefined : residualCo2(primingTemp.base);
  const grams =
    isBottle &&
    volume.base !== undefined &&
    primingTemp.base !== undefined &&
    target.base !== undefined
      ? primingSugar({
          liters: volume.base,
          tempC: primingTemp.base,
          targetVolumes: target.base,
          sugar,
        })
      : undefined;
  const psi =
    !isBottle && kegTemp.base !== undefined && target.base !== undefined
      ? kegPressurePsi(kegTemp.base, target.base)
      : undefined;
  const bar =
    psi === undefined ? undefined : convert("pressure", psi, "psi", "bar");

  const noSugar = grams !== undefined && rounded(grams, SUGAR_DECIMALS) <= 0;
  const noPressure = bar !== undefined && rounded(bar, BAR_DECIMALS) <= 0;
  const highTarget =
    isBottle && target.base !== undefined && target.base > BOTTLE_SAFE_VOLUMES;
  const highPressure = psi !== undefined && psi > KEG_PRESSURE_WARNING_PSI;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("carbonation.hint")}</Text>
      <View style={styles.group}>
        <Text style={styles.label}>{t("carbonation.mode")}</Text>
        <View style={styles.row}>
          <OptionButtons
            options={MODES.map((id) => {
              const label = t(`carbonation.mode.${id}`);
              return {
                id,
                label,
                accessibilityLabel: t("carbonation.modeLabel", { mode: label }),
              };
            })}
            selected={mode}
            onSelect={(id) => {
              if (MODE_IDS.includes(id)) setMode(id as Mode);
            }}
          />
        </View>
      </View>
      <QuantityField {...target.fieldProps} />
      <Text style={styles.hint}>{t("carbonation.styles")}</Text>

      {isBottle ? (
        <>
          <QuantityField {...volume.fieldProps} />
          <QuantityField {...primingTemp.fieldProps} />
          <Text style={styles.hint}>
            {t("carbonation.primingTemperatureHint")}
          </Text>
          <View style={styles.group}>
            <Text style={styles.label}>{t("carbonation.sugar")}</Text>
            <View style={styles.row}>
              <OptionButtons
                options={PRIMING_SUGARS.map((id) => {
                  const label = t(`carbonation.sugar.${id}`);
                  return {
                    id,
                    label,
                    accessibilityLabel: t("carbonation.sugarLabel", {
                      sugar: label,
                    }),
                  };
                })}
                selected={sugar}
                onSelect={(id) => {
                  if (SUGAR_IDS.includes(id)) setSugar(id as PrimingSugar);
                }}
              />
            </View>
          </View>
          <Text style={styles.hint}>{t("carbonation.stableGravity")}</Text>
          {ESTIMATED_SUGARS.includes(sugar) && (
            <Text style={styles.hint}>{t("carbonation.estimated")}</Text>
          )}
          {highTarget && (
            <Text accessibilityRole="alert" style={styles.emphasis}>
              {t("carbonation.highTarget")}
            </Text>
          )}
          {noSugar && (
            <Text accessibilityRole="alert" style={styles.emphasis}>
              {t("carbonation.noSugar")}
            </Text>
          )}
          <View style={styles.group}>
            <Text style={styles.label}>{t("carbonation.residual")}</Text>
            <Text
              accessibilityLabel={t("carbonation.residual")}
              style={styles.value}
            >
              {residual === undefined
                ? "—"
                : `${formatDecimal(residual, VOLUMES_DECIMALS)} vol`}
            </Text>
            <Text style={styles.resultLabel}>
              {t("carbonation.sugarResult")}
            </Text>
            <Text
              accessibilityLabel={t("carbonation.sugarResult")}
              style={styles.resultValue}
            >
              {grams === undefined ? "—" : `${show(grams, SUGAR_DECIMALS)} g`}
            </Text>
          </View>
        </>
      ) : (
        <>
          <QuantityField {...kegTemp.fieldProps} />
          <Text style={styles.hint}>{t("carbonation.seaLevel")}</Text>
          {highPressure && (
            <Text accessibilityRole="alert" style={styles.emphasis}>
              {t("carbonation.highPressure")}
            </Text>
          )}
          {noPressure && (
            <Text accessibilityRole="alert" style={styles.emphasis}>
              {t("carbonation.noPressure")}
            </Text>
          )}
          <View style={styles.group}>
            <Text style={styles.resultLabel}>
              {t("carbonation.pressureResult")}
            </Text>
            <Text
              accessibilityLabel={t("carbonation.pressureResult")}
              style={styles.resultValue}
            >
              {bar === undefined ? "—" : `${show(bar, BAR_DECIMALS)} bar`}
            </Text>
            <Text
              accessibilityLabel={t("carbonation.pressurePsi")}
              style={styles.value}
            >
              {psi === undefined ? "—" : `${show(psi, PSI_DECIMALS)} psi`}
            </Text>
          </View>
        </>
      )}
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
    flexWrap: "wrap",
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
