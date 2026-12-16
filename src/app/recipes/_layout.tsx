import { Stack } from "expo-router/stack";

import { StoreGate } from "@/components/app-tabs";
import { t } from "@/i18n";
import { stackScreenOptions } from "@/theme";

/**
 * A lista fica sempre por baixo, também quando a aba abre direto numa receita (toque, link): assim "voltar" fica
 * na aba Receitas em vez de voltar para a aba anterior (tarefa 0018).
 */
export const unstable_settings = { initialRouteName: "index" };

/** Pilha da aba Receitas (tarefas 0016 e 0018). O banco vem de `AppTabs`; cada tela espera ele abrir. */
export default function RecipesLayout() {
  return (
    <Stack
      screenOptions={stackScreenOptions}
      screenLayout={({ children }) => <StoreGate>{children}</StoreGate>}
    >
      <Stack.Screen name="index" options={{ title: t("recipes.title") }} />
      <Stack.Screen name="[id]" options={{ title: t("recipe.title") }} />
      <Stack.Screen name="edit" options={{ title: t("recipe.editTitle") }} />
    </Stack>
  );
}
