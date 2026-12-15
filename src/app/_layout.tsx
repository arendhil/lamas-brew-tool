import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";

import { useBrewNotificationTap } from "@/brew/notification-tap";
import { t } from "@/i18n";
import { colors } from "@/theme";

export default function RootLayout() {
  // Toque numa notificação da brassagem abre a tela da brassagem (tarefa 0017).
  useBrewNotificationTap();
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.headerBackground },
          headerTintColor: colors.headerText,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: t("home.title") }} />
        <Stack.Screen name="about" options={{ title: t("about.title") }} />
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
        {/* A pilha de receitas tem cabeçalho próprio (src/app/recipes/_layout.tsx). */}
        <Stack.Screen name="recipes" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
