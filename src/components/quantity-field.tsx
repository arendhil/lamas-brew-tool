import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import {
  unitSymbol,
  unitsOf,
  type Quantity,
  type Range,
  type UnitOf,
} from "@/brewing";
import { t } from "@/i18n";
import { colors, spacing } from "@/theme";

import {
  errorMessage,
  formatInUnit,
  keyboardFor,
  readQuantity,
  type QuantityStatus,
} from "./quantity-input";

type FieldState<Q extends Quantity> = {
  unit: UnitOf<Q>;
  text: string;
  /** Valor exato na unidade base, guardado ao trocar de unidade (o texto é só exibição). */
  pinnedBase?: number;
};

type FieldOptions<Q extends Quantity> = {
  label: string;
  initialUnit: UnitOf<Q>;
  /** Valor inicial na unidade base. */
  initialBase?: number;
  range?: Range;
  decimals?: number;
};

export type QuantityFieldProps = {
  label: string;
  text: string;
  units: readonly { id: string; symbol: string }[];
  unit: string;
  error: string | null;
  keyboardType: ReturnType<typeof keyboardFor>;
  onChangeText: (text: string) => void;
  onChangeUnit: (unit: string) => void;
};

function statusOf<Q extends Quantity>(
  quantity: Q,
  state: FieldState<Q>,
  range?: Range,
): QuantityStatus {
  const read = readQuantity(state.text, quantity, state.unit, range);
  if (read.status === "ok" && state.pinnedBase !== undefined) {
    return { status: "ok", base: state.pinnedBase };
  }
  return read;
}

/** Estado de um campo de grandeza: texto, unidade escolhida, valor na base e erro. */
export function useQuantityField<Q extends Quantity>(
  quantity: Q,
  options: FieldOptions<Q>,
) {
  const { label, initialUnit, initialBase, range, decimals } = options;
  const [state, setState] = useState<FieldState<Q>>(() => ({
    unit: initialUnit,
    text:
      initialBase === undefined
        ? ""
        : formatInUnit(quantity, initialBase, initialUnit, decimals),
    pinnedBase: initialBase,
  }));

  const status = statusOf(quantity, state, range);
  const units = unitsOf(quantity);
  const unitIds: readonly string[] = units;

  const fieldProps: QuantityFieldProps = {
    label,
    text: state.text,
    units: units.map((id) => ({ id, symbol: unitSymbol(quantity, id) })),
    unit: state.unit,
    error: errorMessage(status, quantity, state.unit, {
      range,
      decimals,
      symbol: unitSymbol(quantity, state.unit),
    }),
    keyboardType: keyboardFor(quantity, range),
    onChangeText: (text) => setState(({ unit }) => ({ unit, text })),
    onChangeUnit: (id) => {
      if (!unitIds.includes(id)) return;
      const unit = id as UnitOf<Q>;
      setState((current) => {
        if (unit === current.unit) return current;
        const currentStatus = statusOf(quantity, current, range);
        // Vazio, inválido ou fora da faixa: só muda a unidade e o texto é relido nela.
        if (currentStatus.status !== "ok") return { unit, text: current.text };
        return {
          unit,
          text: formatInUnit(quantity, currentStatus.base, unit, decimals),
          pinnedBase: currentStatus.base,
        };
      });
    },
  };

  return {
    fieldProps,
    base: status.status === "ok" ? status.base : undefined,
    status,
  };
}

/** Campo com rótulo, texto, botões de unidade (só com 2 ou mais) e mensagem de erro. */
export function QuantityField({
  label,
  text,
  units,
  unit,
  error,
  keyboardType,
  onChangeText,
  onChangeUnit,
}: QuantityFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel={label}
          style={styles.input}
          value={text}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          selectTextOnFocus
        />
        {units.length > 1 ? (
          units.map(({ id, symbol }) => {
            const selected = id === unit;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={t("field.unitLabel", {
                  field: label,
                  unit: symbol,
                })}
                accessibilityState={{ selected }}
                onPress={() => onChangeUnit(id)}
                style={[styles.unitButton, selected && styles.unitSelected]}
              >
                <Text
                  style={[styles.unitText, selected && styles.unitTextSelected]}
                >
                  {symbol}
                </Text>
              </Pressable>
            );
          })
        ) : (
          <Text style={styles.unitText}>{units[0]?.symbol}</Text>
        )}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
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
  unitButton: {
    borderWidth: 1,
    borderColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  unitSelected: {
    backgroundColor: colors.buttonBackground,
  },
  unitText: {
    color: colors.text,
    fontSize: 16,
  },
  unitTextSelected: {
    color: colors.buttonText,
    fontWeight: "bold",
  },
  error: {
    color: colors.text,
    fontWeight: "bold",
  },
});
