import { Stack } from "expo-router/stack";

import { t } from "@/i18n";
import { stackScreenOptions } from "@/theme";

/** Pilha da aba Sobre (tarefa 0018): as abas nativas não têm cabeçalho próprio. */
export default function AboutLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t("about.title") }} />
    </Stack>
  );
}
