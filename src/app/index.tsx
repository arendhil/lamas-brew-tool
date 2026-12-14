import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { t, type MessageKey } from "@/i18n";
import { colors, spacing } from "@/theme";

/** Menu de calculadoras: cada fatia da Fase 1 acrescenta uma linha. "Receitas" fica acima (tarefa 0016). */
const CALCULATORS: readonly { href: string; titleKey: MessageKey }[] = [
  { href: "/converter", titleKey: "converter.title" },
  { href: "/hydrometer", titleKey: "hydrometer.title" },
  { href: "/abv", titleKey: "abv.title" },
  { href: "/refractometer", titleKey: "refractometer.title" },
  { href: "/ibu", titleKey: "ibu.title" },
  { href: "/carbonation", titleKey: "carbonation.title" },
  { href: "/yeast", titleKey: "yeast.title" },
];

export default function HomeScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>{t("app.name")}</Text>
      <Text style={styles.body}>{t("home.subtitle")}</Text>
      <Link href="/recipes" asChild>
        <Pressable accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{t("home.recipes")}</Text>
        </Pressable>
      </Link>
      <Text style={styles.heading}>{t("home.calculators")}</Text>
      {CALCULATORS.map(({ href, titleKey }) => (
        <Link key={href} href={href} asChild>
          <Pressable accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>{t(titleKey)}</Text>
          </Pressable>
        </Link>
      ))}
      <Link href="/about" asChild>
        <Pressable accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{t("home.about")}</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "bold",
  },
  heading: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  body: {
    color: colors.text,
    fontSize: 16,
  },
  button: {
    backgroundColor: colors.buttonBackground,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: spacing.sm,
    alignSelf: "flex-start",
  },
  buttonText: {
    color: colors.buttonText,
    fontSize: 16,
    fontWeight: "bold",
  },
});
