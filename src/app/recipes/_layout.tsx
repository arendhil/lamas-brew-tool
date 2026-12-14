import { RecipesStack } from "@/components/recipes-stack";
import { openDatabase } from "@/storage/expo-database";

/** Pilha de receitas com o banco do aparelho (expo-sqlite). Nos testes, `RecipesStack` recebe outro banco. */
export default function RecipesLayout() {
  return <RecipesStack open={openDatabase} />;
}
