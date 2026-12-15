import { expoBrewAlerts } from "@/brew/expo-brew-alerts";
import { RecipesStack } from "@/components/recipes-stack";
import { openDatabase } from "@/storage/expo-database";

/**
 * Pilha de receitas com o banco do aparelho (expo-sqlite) e os avisos do Expo. Nos testes, `RecipesStack`
 * recebe outro banco e avisos falsos.
 */
export default function RecipesLayout() {
  return <RecipesStack open={openDatabase} alerts={expoBrewAlerts} />;
}
