import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import {
  QUANTITY_IDS,
  unitSymbol,
  unitsOf,
  type Quantity,
  type UnitOf,
} from "@/brewing";
import {
  errorMessage,
  formatInUnit,
  keyboardFor,
  readQuantity,
} from "@/components/quantity-input";
import { t } from "@/i18n";
import { colors, spacing } from "@/theme";

type Edit<Q extends Quantity> = { unit: UnitOf<Q>; text: string };

type SectionState = {
  values: Record<string, string>;
  error: string | null;
};

/** Só grandezas com 2 ou mais unidades têm o que converter. */
const CONVERTIBLE = QUANTITY_IDS.filter(
  (quantity) => unitsOf(quantity).length > 1,
);

/** Texto de cada campo da grandeza a partir do campo editado. */
function sectionState<Q extends Quantity>(
  quantity: Q,
  edit: Edit<Q> | null,
): SectionState {
  const values: Record<string, string> = {};
  if (!edit) return { values, error: null };
  values[edit.unit] = edit.text;

  const status = readQuantity(edit.text, quantity, edit.unit);
  if (status.status !== "ok") {
    const symbol = unitSymbol(quantity, edit.unit);
    return {
      values,
      error: errorMessage(status, quantity, edit.unit, { symbol }),
    };
  }

  for (const unit of unitsOf(quantity)) {
    if (unit !== edit.unit)
      values[unit] = formatInUnit(quantity, status.base, unit);
  }
  return { values, error: null };
}
function QuantitySection<Q extends Quantity>({ quantity }: { quantity: Q }) {
  const [edit, setEdit] = useState<Edit<Q> | null>(null);
  const { values, error } = sectionState(quantity, edit);
  const quantityName = t(`quantity.${quantity}`);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{quantityName}</Text>
      {unitsOf(quantity).map((unit) => {
        const symbol = unitSymbol(quantity, unit);
        return (
          <View key={unit} style={styles.row}>
            <TextInput
              accessibilityLabel={t("converter.fieldLabel", {
                quantity: quantityName,
                unit: symbol,
              })}
              style={styles.input}
              value={values[unit] ?? ""}
              onChangeText={(text) => setEdit({ unit, text })}
              keyboardType={keyboardFor(quantity)}
              selectTextOnFocus
            />
            <Text style={styles.unit}>{symbol}</Text>
          </View>
        );
      })}
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

export default function ConverterScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>{t("converter.hint")}</Text>
      {CONVERTIBLE.map((quantity) => (
        <QuantitySection key={quantity} quantity={quantity} />
      ))}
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
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 16,
  },
  unit: {
    color: colors.text,
    fontSize: 16,
    minWidth: 96,
  },
  error: {
    color: colors.text,
    fontWeight: "bold",
  },
});
