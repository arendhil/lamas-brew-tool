import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";

import { colors, spacing } from "@/theme";

type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Limite em caracteres (ex.: `RECIPE_LIMITS.text.name`): a digitação para no limite. */
  maxLength?: number;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  error?: string | null;
};

/** Campo de texto com rótulo e mensagem de erro, no mesmo visual do `QuantityField` (tarefa 0016). */
export function TextField({
  label,
  value,
  onChangeText,
  maxLength,
  multiline = false,
  keyboardType,
  error,
}: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.multiline]}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        multiline={multiline}
        keyboardType={keyboardType}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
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
  input: {
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 16,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  error: {
    color: colors.text,
    fontWeight: "bold",
  },
});
