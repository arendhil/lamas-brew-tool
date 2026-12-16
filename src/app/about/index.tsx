import Constants from "expo-constants";
import { ScrollView, StyleSheet, Text } from "react-native";

import { t } from "@/i18n";
import { colors, spacing } from "@/theme";

export default function AboutScreen() {
  // A fonte da versão do app é o campo "version" do app.json (o do package.json não é usado).
  const version = Constants.expoConfig?.version ?? t("about.versionUnknown");

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>{t("app.name")}</Text>
      <Text style={styles.body}>{t("about.version", { version })}</Text>
      <Text style={styles.body}>{t("about.description")}</Text>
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
    fontSize: 24,
    fontWeight: "bold",
  },
  body: {
    color: colors.text,
    fontSize: 16,
  },
});
