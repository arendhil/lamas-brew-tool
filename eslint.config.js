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
