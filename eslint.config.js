// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier/flat");

const purityMessage =
  "Módulo puro (src/brewing/, src/i18n/): sem React, React Native, Expo nem código de fora da própria pasta.";

// Qualquer segmento ".." no caminho (cobre "../x", "./../x", "a/../b").
const parentPathSelector = "[source.value=/(^|\\/)\\.\\.(\\/|$)/]";

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ["dist/*"],
  },
  // Nada de node:* nem do adaptador node:sqlite fora dos testes: não podem entrar no bundle (tarefa 0016).
  // Fica antes do bloco de pureza, que repete node:* no grupo dele (um bloco posterior sobrescreve a regra).
  {
    files: ["src/**"],
    ignores: [
      "**/*.test.*",
      "src/__tests__/**",
      "src/storage/node-database.ts",
      // Helper dos testes de tela (tarefa 0018): monta o app com o banco em memória.
      "src/testing/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["node:*", "**/node-database"],
              message:
                "node:* e o node-database.ts são só para testes: não podem entrar no app.",
            },
          ],
        },
      ],
    },
  },
  // Mantenha este bloco por último: um bloco posterior poderia sobrescrever a regra.
  {
    files: ["src/brewing/**", "src/i18n/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-native",
                "react-native/*",
                "react-native-*",
                "@react-native/*",
                "expo",
                "expo/*",
                "expo-*",
                "@expo/*",
                "@/*",
                "@/**",
                "../*",
                "../**",
                "node:*",
              ],
              message: purityMessage,
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.name='require']",
          message: purityMessage,
        },
        { selector: "ImportExpression", message: purityMessage },
        {
          selector: `ImportDeclaration${parentPathSelector}`,
          message: purityMessage,
        },
        {
          selector: `ExportAllDeclaration${parentPathSelector}`,
          message: purityMessage,
        },
        {
          selector: `ExportNamedDeclaration${parentPathSelector}`,
          message: purityMessage,
        },
      ],
    },
  },
]);
