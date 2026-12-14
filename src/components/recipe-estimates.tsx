import { StyleSheet, Text, View } from "react-native";

import type { RecipeEstimates as Estimates } from "@/brewing";
import { t, type MessageKey } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

const ITEMS: readonly {
  key: keyof Estimates;
  label: MessageKey;
  decimals: number;
  suffix?: string;
}[] = [
  { key: "og", label: "recipe.og", decimals: 3 },
  { key: "fg", label: "recipe.fg", decimals: 3 },
  { key: "abv", label: "recipe.abv", decimals: 1, suffix: " %" },
  { key: "ibu", label: "recipe.ibu", decimals: 0 },
  { key: "colorEbc", label: "recipe.color", decimals: 0 },
  { key: "buGu", label: "recipe.buGu", decimals: 2 },
];

type RecipeEstimatesProps = {
  /** Undefined quando alguma linha da receita está incompleta: tudo fica "—", com um aviso. */
  estimates: Estimates | undefined;
};

/**
 * Faixa de estimativas da receita (tarefa 0016), em duas linhas compactas. Usada no topo do editor e na
 * tela da receita; os estilos de resultado ficam aqui, não copiados em cada tela.
 */
export function RecipeEstimates({ estimates }: RecipeEstimatesProps) {
  return (
    <View style={styles.strip}>
      <View style={styles.grid}>
        {ITEMS.map(({ key, label, decimals, suffix = "" }) => {
          const value = estimates?.[key];
          const text =
            value === undefined
              ? "—"
              : `${formatDecimal(value, decimals)}${suffix}`;
          return (
            <View key={key} style={styles.item}>
              <Text style={styles.label}>{t(label)}</Text>
              <Text accessibilityLabel={t(label)} style={styles.value}>
                {text}
              </Text>
            </View>
          );
        })}
      </View>
      {estimates === undefined && (
        <Text style={styles.hint}>{t("recipe.estimatesIncomplete")}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: spacing.sm,
  },
  item: {
    width: "33.33%",
  },
  label: {
    color: colors.text,
    fontSize: 12,
  },
  value: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "bold",
  },
  hint: {
    color: colors.text,
    fontSize: 12,
  },
});
