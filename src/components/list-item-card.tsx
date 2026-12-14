import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "@/theme";

type ListItemCardProps = {
  title: string;
  removeText: string;
  removeLabel: string;
  /** Sem `onRemove`, o botão "remover" não aparece (ex.: o único lúpulo da calculadora de IBU). */
  onRemove?: () => void;
  children: ReactNode;
};

/** Cartão de uma linha de lista: título numerado, "remover" e os campos (tarefa 0016). */
export function ListItemCard({
  title,
  removeText,
  removeLabel,
  onRemove,
  children,
}: ListItemCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {onRemove && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={removeLabel}
            onPress={onRemove}
            style={styles.remove}
          >
            <Text style={styles.removeText}>{removeText}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: spacing.sm,
    padding: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "bold",
  },
  remove: {
    borderWidth: 1,
    borderColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  removeText: {
    color: colors.text,
    fontSize: 16,
  },
});
