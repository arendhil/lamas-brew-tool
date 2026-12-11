import { Pressable, StyleSheet, Text } from "react-native";

import { colors, spacing } from "@/theme";

export type Option = {
  id: string;
  label: string;
  accessibilityLabel: string;
};

type OptionButtonsProps = {
  options: readonly Option[];
  selected: string;
  onSelect: (id: string) => void;
};

/** Grupo de botões em que uma opção fica marcada (unidades, fórmulas). */
export function OptionButtons({
  options,
  selected,
  onSelect,
}: OptionButtonsProps) {
  return options.map(({ id, label, accessibilityLabel }) => {
    const isSelected = id === selected;
    return (
      <Pressable
        key={id}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: isSelected }}
        onPress={() => onSelect(id)}
        style={[styles.button, isSelected && styles.selected]}
      >
        <Text style={[styles.text, isSelected && styles.textSelected]}>
          {label}
        </Text>
      </Pressable>
    );
  });
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    borderColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  selected: {
    backgroundColor: colors.buttonBackground,
  },
  text: {
    color: colors.text,
    fontSize: 16,
  },
  textSelected: {
    color: colors.buttonText,
    fontWeight: "bold",
  },
});
