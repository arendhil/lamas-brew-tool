import { NativeTabs } from "expo-router/native-tabs";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BrewAlertsProvider, type BrewAlerts } from "@/brew/brew-alerts";
import { useBrewNotificationTap } from "@/brew/notification-tap";
import { t } from "@/i18n";
import type { Database } from "@/storage/database";
import {
  RecipeStoreProvider,
  useRecipeStoreState,
} from "@/storage/recipe-store-context";
import { colors, spacing, tabBarColors } from "@/theme";

/**
 * Mostra a tela só com o banco aberto; antes disso, carregando ou o erro. Usado pelas pilhas de Receitas e de
 * Brassagem (via `screenLayout`); as calculadoras e o Sobre não dependem do banco.
 * O cabeçalho continua visível, então dá para voltar mesmo com erro.
 */
export function StoreGate({ children }: { children: ReactNode }) {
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

type AppTabsProps = {
  /** Abre o banco: `openDatabase` no app, o banco em memória nos testes. */
  open: () => Promise<Database>;
  /** Avisos do modo brassagem: a implementação Expo no app, o falso nos testes (tarefa 0017). */
  alerts: BrewAlerts;
};

/**
 * As quatro abas do app (tarefa 0018), cada uma com a sua pilha, e os providers do banco e dos avisos da
 * brassagem, comuns a Receitas e Brassagem. As abas nativas montam todas ao abrir, então o banco abre na
 * partida. Também escuta o toque numa notificação da brassagem.
 */
export function AppTabs({ open, alerts }: AppTabsProps) {
  useBrewNotificationTap();
  return (
    <BrewAlertsProvider alerts={alerts}>
      <RecipeStoreProvider open={open}>
        <StatusBar style="light" />
        <NativeTabs
          backgroundColor={tabBarColors.background}
          tintColor={tabBarColors.selected}
          iconColor={{
            default: tabBarColors.item,
            selected: tabBarColors.selected,
          }}
          labelStyle={{
            default: { color: tabBarColors.item },
            selected: { color: tabBarColors.selected },
          }}
        >
          <NativeTabs.Trigger name="(calculators)">
            <NativeTabs.Trigger.Icon sf="function" md="calculate" />
            <NativeTabs.Trigger.Label>
              {t("tabs.calculators")}
            </NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="recipes">
            <NativeTabs.Trigger.Icon sf="book" md="menu_book" />
            <NativeTabs.Trigger.Label>
              {t("tabs.recipes")}
            </NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="brew">
            <NativeTabs.Trigger.Icon sf="timer" md="timer" />
            <NativeTabs.Trigger.Label>
              {t("tabs.brew")}
            </NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="about">
            <NativeTabs.Trigger.Icon sf="info.circle" md="info" />
            <NativeTabs.Trigger.Label>
              {t("tabs.about")}
            </NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        </NativeTabs>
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
