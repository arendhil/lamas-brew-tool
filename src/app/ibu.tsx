import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { HYDROMETER_LIMITS, IBU_LIMITS, type Wort } from "@/brewing";
import { HopRow } from "@/components/hop-row";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { useItemList } from "@/components/use-item-list";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const IBU_DECIMALS = 1;

export default function IbuScreen() {
  const volume = useQuantityField("volume", {
    label: t("ibu.volume"),
    initialUnit: "L",
    range: IBU_LIMITS.volume,
    decimals: 2,
  });
  const gravity = useQuantityField("gravity", {
    label: t("ibu.gravity"),
    initialUnit: "SG",
    range: HYDROMETER_LIMITS.reading,
    decimals: 3,
  });

  const hops = useItemList<number>(1, IBU_LIMITS.maxHops);
  const { ids } = hops;

  const wort: Wort | undefined =
    volume.base !== undefined && gravity.base !== undefined
      ? { liters: volume.base, gravity: gravity.base }
      : undefined;
  // Total só com todos os lúpulos completos; a soma é feita sem arredondar.
  const total = hops.values?.reduce((sum, ibu) => sum + ibu, 0);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("ibu.hint")}</Text>
      <QuantityField {...volume.fieldProps} />
      <QuantityField {...gravity.fieldProps} />
      <Text style={styles.hint}>{t("ibu.gravityHint")}</Text>
      {ids.map((id, index) => (
        <HopRow
          key={id}
          id={id}
          number={index + 1}
          wort={wort}
          canRemove={ids.length > 1}
          onRemove={hops.remove}
          onChange={hops.onChange}
        />
      ))}
      {hops.canAdd && (
        <Pressable
          accessibilityRole="button"
          onPress={hops.add}
          style={styles.add}
        >
          <Text style={styles.addText}>{t("ibu.addHop")}</Text>
        </Pressable>
      )}
      <View style={styles.group}>
        <Text style={styles.resultLabel}>{t("ibu.total")}</Text>
        <Text accessibilityLabel={t("ibu.total")} style={styles.resultValue}>
          {total === undefined ? "—" : formatDecimal(total, IBU_DECIMALS)}
        </Text>
        {total === undefined && (
          <Text style={styles.hint}>{t("ibu.incomplete")}</Text>
        )}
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
  add: {
    backgroundColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  addText: {
    color: colors.buttonText,
    fontSize: 16,
    fontWeight: "bold",
  },
  group: {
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
