import { expoBrewAlerts } from "@/brew/expo-brew-alerts";
import { AppTabs } from "@/components/app-tabs";
import { openDatabase } from "@/storage/expo-database";

/** As abas do app com o banco do aparelho (expo-sqlite) e os avisos do Expo. Nos testes, `AppTabs` recebe outros. */
export default function RootLayout() {
  return <AppTabs open={openDatabase} alerts={expoBrewAlerts} />;
}
