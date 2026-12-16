import { Stack } from "expo-router/stack";

import { t } from "@/i18n";
import { stackScreenOptions } from "@/theme";

/** Pilha da aba Calculadoras (tarefa 0018). Os endereços continuam `/`, `/converter`, `/ibu`… */
export default function CalculatorsLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t("home.calculators") }} />
      <Stack.Screen
        name="converter"
        options={{ title: t("converter.title") }}
      />
      <Stack.Screen
        name="hydrometer"
        options={{ title: t("hydrometer.title") }}
      />
      <Stack.Screen name="abv" options={{ title: t("abv.title") }} />
      <Stack.Screen
        name="refractometer"
        options={{ title: t("refractometer.title") }}
      />
      <Stack.Screen name="ibu" options={{ title: t("ibu.title") }} />
      <Stack.Screen
        name="carbonation"
        options={{ title: t("carbonation.title") }}
      />
      <Stack.Screen name="yeast" options={{ title: t("yeast.title") }} />
    </Stack>
  );
}
