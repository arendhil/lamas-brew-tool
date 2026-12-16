import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  FG_FORMULAS,
  OG_SOURCES,
  REFRACTOMETER_LIMITS,
  abvFromGravity,
  brixToGravity,
  correctBrix,
  estimateFinalGravity,
  finalAboveOriginal,
  finalBrixAboveOriginal,
  ogBrixFor,
  type FgFormula,
  type OgSource,
} from "@/brewing";
import { OptionButtons } from "@/components/option-buttons";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const BRIX_DECIMALS = 1;
const GRAVITY_DECIMALS = 3;
const WCF_DECIMALS = 2;
const ABV_DECIMALS = 1;

const SOURCE_IDS: readonly string[] = OG_SOURCES;
const FORMULA_IDS: readonly string[] = FG_FORMULAS;

function useBrix(labelKey: "refractometer.ogBrix" | "refractometer.fgBrix") {
  return useQuantityField("brix", {
    label: t(labelKey),
    initialUnit: "Bx",
    range: REFRACTOMETER_LIMITS.brix,
    decimals: BRIX_DECIMALS,
  });
}

type Estimate =
  | { status: "none" }
  | { status: "fgBrixAboveOg" | "outOfRange" | "fgAboveOg" }
  | { status: "ok"; fg: number; abv: number };

function estimate(
  og: number,
  ogBrix: number,
  fgBrix: number,
  formula: FgFormula,
): Estimate {
  if (finalBrixAboveOriginal(ogBrix, fgBrix))
    return { status: "fgBrixAboveOg" };
  const fg = estimateFinalGravity(ogBrix, fgBrix, formula);
  if (fg < REFRACTOMETER_LIMITS.minFinalGravity)
    return { status: "outOfRange" };
  if (finalAboveOriginal(og, fg)) return { status: "fgAboveOg" };
  return { status: "ok", fg, abv: abvFromGravity(og, fg, "hall") };
}

const ERROR_KEYS = {
  fgBrixAboveOg: "refractometer.fgBrixAboveOg",
  outOfRange: "refractometer.outOfRange",
  fgAboveOg: "abv.fgAboveOg",
} as const;

export default function RefractometerScreen() {
  const [source, setSource] = useState<OgSource>("brix");
  const ogBrixField = useBrix("refractometer.ogBrix");
  const ogSgField = useQuantityField("gravity", {
    label: t("refractometer.ogSg"),
    initialUnit: "SG",
    range: REFRACTOMETER_LIMITS.ogGravity,
    decimals: GRAVITY_DECIMALS,
  });
  const fgBrixField = useBrix("refractometer.fgBrix");
  const wcfField = useQuantityField("factor", {
    label: t("refractometer.wcf"),
    initialUnit: "x",
    initialBase: REFRACTOMETER_LIMITS.defaultWcf,
    range: REFRACTOMETER_LIMITS.wcf,
    decimals: WCF_DECIMALS,
  });
  const [formula, setFormula] = useState<FgFormula>("novotny");

  // Só o campo da fonte ativa entra na conta.
  const ogField = source === "brix" ? ogBrixField : ogSgField;
  const wcf = wcfField.base;
  const ogBrix =
    ogField.base === undefined || (source === "brix" && wcf === undefined)
      ? undefined
      : ogBrixFor(source, ogField.base, wcf ?? REFRACTOMETER_LIMITS.defaultWcf);
  const og =
    ogBrix === undefined
      ? undefined
      : source === "sg"
        ? ogField.base
        : brixToGravity(ogBrix);
  const fgBrix =
    fgBrixField.base === undefined || wcf === undefined
      ? undefined
      : correctBrix(fgBrixField.base, wcf);
  const result: Estimate =
    og !== undefined && ogBrix !== undefined && fgBrix !== undefined
      ? estimate(og, ogBrix, fgBrix, formula)
      : { status: "none" };

  const show = (value: number | undefined, decimals: number) =>
    value === undefined ? "—" : formatDecimal(value, decimals);
  const fg = result.status === "ok" ? result.fg : undefined;
  const abv = result.status === "ok" ? result.abv : undefined;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("refractometer.hint")}</Text>
      <View style={styles.group}>
        <Text style={styles.label}>{t("refractometer.ogSource")}</Text>
        <View style={styles.row}>
          <OptionButtons
            options={OG_SOURCES.map((id) => {
              const label = t(`refractometer.ogSource.${id}`);
              return {
                id,
                label,
                accessibilityLabel: t("refractometer.ogSourceLabel", {
                  source: label,
                }),
              };
            })}
            selected={source}
            onSelect={(id) => {
              if (SOURCE_IDS.includes(id)) setSource(id as OgSource);
            }}
          />
        </View>
      </View>
      <QuantityField {...ogField.fieldProps} />
      <QuantityField {...fgBrixField.fieldProps} />
      <QuantityField {...wcfField.fieldProps} />
      <Text style={styles.hint}>{t("refractometer.wcfHint")}</Text>
      <View style={styles.group}>
        <Text style={styles.label}>{t("refractometer.formula")}</Text>
        <View style={styles.row}>
          <OptionButtons
            options={FG_FORMULAS.map((id) => {
              const label = t(`refractometer.formula.${id}`);
              return {
                id,
                label,
                accessibilityLabel: t("refractometer.formulaLabel", {
                  formula: label,
                }),
              };
            })}
            selected={formula}
            onSelect={(id) => {
              if (FORMULA_IDS.includes(id)) setFormula(id as FgFormula);
            }}
          />
        </View>
      </View>
      {result.status !== "none" && result.status !== "ok" && (
        <Text accessibilityRole="alert" style={styles.emphasis}>
          {t(ERROR_KEYS[result.status])}
        </Text>
      )}
      <View style={styles.group}>
        <Text style={styles.label}>{t("refractometer.og")}</Text>
        <Text accessibilityLabel={t("refractometer.og")} style={styles.value}>
          {show(og, GRAVITY_DECIMALS)}
        </Text>
        <Text style={styles.label}>{t("refractometer.fg")}</Text>
        <Text accessibilityLabel={t("refractometer.fg")} style={styles.value}>
          {show(fg, GRAVITY_DECIMALS)}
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
