import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  ESTIMATED_PRODUCTS,
  PITCH_PRESETS,
  PITCH_RATES,
  YEAST_LIMITS,
  YEAST_PRODUCTS,
  pitchYeast,
  type PitchPreset,
  type YeastProduct,
  type YeastProductId,
} from "@/brewing";
import { OptionButtons } from "@/components/option-buttons";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const CHOICES = [
  ...(Object.keys(YEAST_PRODUCTS) as YeastProductId[]),
  "customDry",
  "customLiquid",
] as const;
type Choice = YeastProductId | "customDry" | "customLiquid";
const CHOICE_IDS: readonly string[] = CHOICES;
const PRESET_IDS: readonly string[] = PITCH_PRESETS;

const RATE_DECIMALS = 2;
const CELLS_DECIMALS = 1;
const GRAMS_DECIMALS = 1;
const PACKS_DECIMALS = 2;

type RateFieldProps = {
  initialBase: number;
  onChange: (rate: number | undefined) => void;
};

/** Campo da taxa. A tela o recria (nova `key`) a cada toque num preset, com o valor dele. */
function RateField({ initialBase, onChange }: RateFieldProps) {
  const rate = useQuantityField("pitchRate", {
    label: t("yeast.rate"),
    initialUnit: "MmLP",
    initialBase,
    range: YEAST_LIMITS.rate,
    decimals: RATE_DECIMALS,
  });
  useEffect(() => {
    onChange(rate.base);
  }, [rate.base, onChange]);
  return <QuantityField {...rate.fieldProps} />;
}

export default function YeastScreen() {
  const volume = useQuantityField("volume", {
    label: t("yeast.volume"),
    initialUnit: "L",
    range: YEAST_LIMITS.volume,
    decimals: 2,
  });
  const gravity = useQuantityField("gravity", {
    label: t("yeast.gravity"),
    initialUnit: "SG",
    range: YEAST_LIMITS.gravity,
    decimals: 3,
  });
  const [preset, setPreset] = useState<{ id: PitchPreset; version: number }>({
    id: "ale",
    version: 0,
  });
  const [rate, setRate] = useState<number | undefined>(PITCH_RATES.ale);
  const onRateChange = useCallback(
    (value: number | undefined) => setRate(value),
    [],
  );
  const [choice, setChoice] = useState<Choice>("fermentisAle");
  const viability = useQuantityField("percent", {
    label: t("yeast.viability"),
    initialUnit: "pct",
    initialBase: 100,
    range: YEAST_LIMITS.viability,
    decimals: 0,
  });
  const customPerGram = useQuantityField("cells", {
    label: t("yeast.customPerGram"),
    initialUnit: "bn",
    range: YEAST_LIMITS.billionsPerGram,
    decimals: 1,
  });
  const customPackMass = useQuantityField("mass", {
    label: t("yeast.customPackMass"),
    initialUnit: "g",
    range: YEAST_LIMITS.packKg,
    decimals: 1,
  });
  const customPerPack = useQuantityField("cells", {
    label: t("yeast.customPerPack"),
    initialUnit: "bn",
    range: YEAST_LIMITS.billionsPerPack,
    decimals: 0,
  });

  // Só os campos do "Outro" escolhido entram na conta.
  let product: YeastProduct | undefined;
  if (choice === "customDry") {
    product =
      customPerGram.base !== undefined && customPackMass.base !== undefined
        ? {
            kind: "dry",
            billionsPerGram: customPerGram.base,
            packKg: customPackMass.base,
          }
        : undefined;
  } else if (choice === "customLiquid") {
    product =
      customPerPack.base !== undefined
        ? { kind: "liquid", billionsPerPack: customPerPack.base }
        : undefined;
  } else {
    product = YEAST_PRODUCTS[choice];
  }

  const result =
    volume.base !== undefined &&
    gravity.base !== undefined &&
    rate !== undefined &&
    product !== undefined &&
    viability.base !== undefined
      ? pitchYeast({
          ratePerMlPlato: rate,
          liters: volume.base,
          gravity: gravity.base,
          product,
          viabilityPercent: viability.base,
        })
      : undefined;
  const isDry =
    choice === "customDry" ||
    (choice !== "customLiquid" && YEAST_PRODUCTS[choice].kind === "dry");
  const estimated =
    choice !== "customDry" &&
    choice !== "customLiquid" &&
    ESTIMATED_PRODUCTS.includes(choice);

  const show = (value: number | undefined, decimals: number) =>
    value === undefined ? "—" : formatDecimal(value, decimals);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("yeast.hint")}</Text>
      <QuantityField {...volume.fieldProps} />
      <QuantityField {...gravity.fieldProps} />
      <View style={styles.group}>
        <Text style={styles.label}>{t("yeast.preset")}</Text>
        <View style={styles.row}>
          <OptionButtons
            options={PITCH_PRESETS.map((id) => {
              const label = t(`yeast.preset.${id}`);
              return {
                id,
                label,
                accessibilityLabel: t("yeast.presetLabel", { preset: label }),
              };
            })}
            selected={
              PITCH_PRESETS.find((id) => PITCH_RATES[id] === rate) ?? ""
            }
            onSelect={(id) => {
              if (!PRESET_IDS.includes(id)) return;
              const next = id as PitchPreset;
              setPreset(({ version }) => ({ id: next, version: version + 1 }));
            }}
          />
        </View>
      </View>
      <RateField
        key={preset.version}
        initialBase={PITCH_RATES[preset.id]}
        onChange={onRateChange}
      />
      <View style={styles.group}>
        <Text style={styles.label}>{t("yeast.product")}</Text>
        <View style={styles.row}>
          <OptionButtons
            options={CHOICES.map((id) => {
              const label = t(`yeast.product.${id}`);
              return {
                id,
                label,
                accessibilityLabel: t("yeast.productLabel", {
                  product: label,
                }),
              };
            })}
            selected={choice}
            onSelect={(id) => {
              if (CHOICE_IDS.includes(id)) setChoice(id as Choice);
            }}
          />
        </View>
        <Text style={styles.hint}>
          {estimated ? t("yeast.estimated") : t("yeast.minimumCount")}
        </Text>
      </View>
      {choice === "customDry" && (
        <>
          <QuantityField {...customPerGram.fieldProps} />
          <QuantityField {...customPackMass.fieldProps} />
        </>
      )}
      {choice === "customLiquid" && (
        <QuantityField {...customPerPack.fieldProps} />
      )}
      <QuantityField {...viability.fieldProps} />
      <Text style={styles.hint}>{t("yeast.viabilityHint")}</Text>
      <View style={styles.group}>
        <Text style={styles.label}>{t("yeast.cells")}</Text>
        <Text accessibilityLabel={t("yeast.cells")} style={styles.value}>
          {result === undefined
            ? "—"
            : `${show(result.cells, CELLS_DECIMALS)} bi`}
        </Text>
        {isDry && (
          <>
            <Text style={styles.label}>{t("yeast.grams")}</Text>
            <Text accessibilityLabel={t("yeast.grams")} style={styles.value}>
              {result?.grams === undefined
                ? "—"
                : `${show(result.grams, GRAMS_DECIMALS)} g`}
            </Text>
          </>
        )}
        {!isDry && (
          <>
            <Text style={styles.label}>{t("yeast.packs")}</Text>
            <Text accessibilityLabel={t("yeast.packs")} style={styles.value}>
              {show(result?.packs, PACKS_DECIMALS)}
            </Text>
          </>
        )}
        <Text style={styles.resultLabel}>
          {isDry ? t("yeast.sachetsToBuy") : t("yeast.packsToBuy")}
        </Text>
        <Text
          accessibilityLabel={
            isDry ? t("yeast.sachetsToBuy") : t("yeast.packsToBuy")
          }
          style={styles.resultValue}
        >
          {result === undefined ? "—" : String(result.packsToBuy)}
        </Text>
        <Text style={styles.label}>{t("yeast.actualRate")}</Text>
        <Text accessibilityLabel={t("yeast.actualRate")} style={styles.value}>
          {result === undefined
            ? "—"
            : `${show(result.actualRate, RATE_DECIMALS)} mi/mL/°P`}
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
