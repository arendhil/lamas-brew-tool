import { Stack } from "expo-router/stack";

import { StoreGate } from "@/components/app-tabs";
import { t } from "@/i18n";
import { stackScreenOptions } from "@/theme";

/** Pilha da aba Brassagem (tarefa 0018). O banco vem de `AppTabs`; a tela espera ele abrir. */
export default function BrewLayout() {
  return (
    <Stack
      screenOptions={stackScreenOptions}
      screenLayout={({ children }) => <StoreGate>{children}</StoreGate>}
    >
      <Stack.Screen name="index" options={{ title: t("brew.title") }} />
    </Stack>
  );
}
