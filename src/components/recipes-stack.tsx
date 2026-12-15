import { Stack } from "expo-router/stack";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BrewAlertsProvider, type BrewAlerts } from "@/brew/brew-alerts";
import { t } from "@/i18n";
import type { Database } from "@/storage/database";
import {
  RecipeStoreProvider,
  useRecipeStoreState,
} from "@/storage/recipe-store-context";
import { colors, spacing } from "@/theme";

/**
 * Mostra a tela só com o banco aberto; antes disso, carregando ou o erro, uma vez só para as três telas.
 * O cabeçalho continua visível, então dá para voltar mesmo com erro.
 */
function StoreGate({ children }: { children: ReactNode }) {
  const { state, retry } = useRecipeStoreState();
  if (state.status === "ready") return children;
  return (
    <View style={styles.center}>
      {state.status === "loading" ? (
        <Text style={styles.text}>{t("recipes.loading")}</Text>
      ) : (
        <>
          <Text accessibilityRole="alert" style={styles.text}>
            {state.newer ? t("recipes.newerDatabase") : t("recipes.openError")}
          </Text>
          {/* Banco de versão mais nova: nada a tentar nem a apagar; só atualizar o app. */}
          {!state.newer && (
            <Pressable
              accessibilityRole="button"
              onPress={retry}
              style={styles.button}
            >
              <Text style={styles.buttonText}>{t("recipes.retry")}</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

type RecipesStackProps = {
  /** Abre o banco: `openDatabase` no app, o banco em memória nos testes. */
  open: () => Promise<Database>;
  /** Avisos do modo brassagem: a implementação Expo no app, o falso nos testes (tarefa 0017). */
  alerts: BrewAlerts;
};

/** Pilha das telas de receita (tarefa 0016), com o banco aberto pelo `RecipeStoreProvider`. */
export function RecipesStack({ open, alerts }: RecipesStackProps) {
  return (
    <BrewAlertsProvider alerts={alerts}>
      <RecipeStoreProvider open={open}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.headerBackground },
            headerTintColor: colors.headerText,
            contentStyle: { backgroundColor: colors.background },
          }}
          screenLayout={({ children }) => <StoreGate>{children}</StoreGate>}
        >
          <Stack.Screen name="index" options={{ title: t("recipes.title") }} />
          <Stack.Screen name="[id]" options={{ title: t("recipe.title") }} />
          <Stack.Screen
            name="edit"
            options={{ title: t("recipe.editTitle") }}
          />
          <Stack.Screen name="brew" options={{ title: t("brew.title") }} />
        </Stack>
      </RecipeStoreProvider>
    </BrewAlertsProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  text: {
    color: colors.text,
    fontSize: 16,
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
});
