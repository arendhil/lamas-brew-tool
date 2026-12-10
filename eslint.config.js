// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier/flat");

const brewingPurityMessage =
  "src/brewing/ é lógica cervejeira pura: sem React, React Native, Expo nem código de fora da pasta.";

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ["dist/*"],
  },
  // Mantenha este bloco por último: um bloco posterior poderia sobrescrever a regra.
  {
    files: ["src/brewing/**"],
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
              ],
              message: brewingPurityMessage,
            },
            {
              group: ["../*", "../**"],
              message: brewingPurityMessage,
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.name='require']",
          message: brewingPurityMessage,
        },
        {
          selector: "ImportExpression",
          message: brewingPurityMessage,
        },
      ],
    },
  },
]);
