import { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";

import {
  QUANTITIES,
  QUANTITY_IDS,
  convert,
  unitSymbol,
  unitsOf,
  validate,
  type Quantity,
  type UnitOf,
} from "@/brewing";
import { t, type MessageKey } from "@/i18n";
import { formatDecimal, parseDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

type Edit<Q extends Quantity> = { unit: UnitOf<Q>; text: string };

type SectionState = {
  values: Record<string, string>;
  error: MessageKey | null;
};

function belowMinMessage(quantity: Quantity): MessageKey {
  return QUANTITIES[quantity].minBase < 0
    ? "number.belowAbsoluteZero"
    : "number.negative";
}

/** Texto de cada campo da grandeza a partir do campo editado. */
function sectionState<Q extends Quantity>(
  quantity: Q,
  edit: Edit<Q> | null,
): SectionState {
  const values: Record<string, string> = {};
  if (!edit) return { values, error: null };
  values[edit.unit] = edit.text;

  const parsed = parseDecimal(edit.text);
  if (parsed.status === "empty") return { values, error: null };
  if (parsed.status === "invalid") return { values, error: "number.invalid" };

  const validation = validate(quantity, parsed.value, edit.unit);
  if (validation === "belowMin") {
    return { values, error: belowMinMessage(quantity) };
  }
  if (validation === "tooLarge") return { values, error: "number.tooLarge" };

  for (const unit of unitsOf(quantity)) {
    if (unit !== edit.unit) {
      values[unit] = formatDecimal(
        convert(quantity, parsed.value, edit.unit, unit),
      );
    }
  }
  return { values, error: null };
}

function keyboardFor(quantity: Quantity): KeyboardTypeOptions {
  if (QUANTITIES[quantity].minBase >= 0) return "decimal-pad";
  // O decimal-pad não tem a tecla "-" (parecer do paranoico, tarefa 0006).
  return Platform.select<KeyboardTypeOptions>({
    ios: "numbers-and-punctuation",
    default: "numeric",
  });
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
          {t(error)}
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
      {QUANTITY_IDS.map((quantity) => (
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
