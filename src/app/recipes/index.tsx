import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { t } from "@/i18n";
import { BREW_ROUTE } from "@/brew/notification-tap";
import { type ParsedBrewSession } from "@/brewing";
import {
  useActiveBrewStore,
  useRecipeStore,
} from "@/storage/recipe-store-context";
import type { RecipeSummary } from "@/storage/recipes";
import { colors, spacing } from "@/theme";

function dateText(ms: number): string {
  // Fuso e formato do aparelho, em pt-BR.
  return new Date(ms).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function summaryTitle(item: RecipeSummary): string {
  if (item.status === "damaged") return t("recipes.damaged");
  if (item.status === "newer") return t("recipes.newer");
  return item.name ?? "";
}

/** Lista de receitas (tarefa 0016), da editada mais recentemente para a mais antiga. */
export default function RecipesScreen() {
  const store = useRecipeStore();
  const brews = useActiveBrewStore();
  const [brew, setBrew] = useState<ParsedBrewSession>();
  const [items, setItems] = useState<readonly RecipeSummary[]>();
  const [failed, setFailed] = useState(false);

  // Recarrega ao voltar para a lista (depois de criar, editar, duplicar ou excluir).
  useFocusEffect(
    useCallback(() => {
      let active = true;
      store.list().then(
        (list) => {
          if (active) {
            setItems(list);
            setFailed(false);
          }
        },
        () => {
          if (active) setFailed(true);
        },
      );
      // Brassagem em andamento (tarefa 0017). Uma falha aqui não impede a lista.
      brews.get().then(
        (parsed) => {
          if (active) setBrew(parsed);
        },
        () => undefined,
      );
      return () => {
        active = false;
      };
    }, [store, brews]),
  );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      {brew !== undefined && (
        // `navigate` leva à aba Brassagem sem empilhar outra tela de brassagem (tarefa 0018).
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate(BREW_ROUTE)}
          style={styles.button}
        >
          <Text style={styles.buttonText}>
            {brew.status === "ok"
              ? t("recipes.activeBrew", { name: brew.session.recipe.name })
              : t("recipes.activeBrewUnreadable")}
          </Text>
        </Pressable>
      )}
      <Link href="/recipes/edit" asChild>
        <Pressable accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{t("recipes.new")}</Text>
        </Pressable>
      </Link>
      {failed && (
        <Text accessibilityRole="alert" style={styles.body}>
          {t("recipe.actionFailed")}
        </Text>
      )}
      {items?.length === 0 && (
        <Text style={styles.body}>{t("recipes.empty")}</Text>
      )}
      {items?.map((item) => (
        <Link key={item.id} href={`/recipes/${item.id}`} asChild>
          <Pressable accessibilityRole="button" style={styles.item}>
            <View style={styles.itemText}>
              <Text style={styles.itemTitle}>{summaryTitle(item)}</Text>
              {item.style ? (
                <Text style={styles.body}>{item.style}</Text>
              ) : null}
              <Text style={styles.small}>
                {t("recipes.updatedAt", { date: dateText(item.updatedAt) })}
              </Text>
            </View>
          </Pressable>
        </Link>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  button: {
    backgroundColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  buttonText: {
    color: colors.buttonText,
    fontSize: 16,
    fontWeight: "bold",
  },
  item: {
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: spacing.sm,
    padding: spacing.md,
  },
  itemText: {
    gap: spacing.sm,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "bold",
  },
  body: {
    color: colors.text,
    fontSize: 16,
  },
  small: {
    color: colors.text,
    fontSize: 14,
  },
});
