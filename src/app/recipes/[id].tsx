import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { copyRecipe, estimateRecipe, type Recipe } from "@/brewing";
import { RecipeEstimates } from "@/components/recipe-estimates";
import { t, type MessageKey } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { fermentableKindText, timingText } from "@/i18n/recipe-text";
import { BREW_ROUTE } from "@/brew/notification-tap";
import { useRecipeStore } from "@/storage/recipe-store-context";
import {
  RecipeNotFoundError,
  parseRecipeId,
  type StoredRecipe,
} from "@/storage/recipes";
import { colors, spacing } from "@/theme";

type Load =
  | { readonly status: "loading" }
  | { readonly status: "notFound" }
  | { readonly status: "failed" }
  | { readonly status: "loaded"; readonly stored: StoredRecipe };

const KG_TO_G = 1000;

function nameOr(name: string): string {
  return name === "" ? t("recipe.view.unnamed") : name;
}

function Section({
  titleKey,
  lines,
}: {
  titleKey: MessageKey;
  lines: readonly string[];
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{t(titleKey)}</Text>
      {lines.length === 0 ? (
        <Text style={styles.body}>{t("recipe.view.none")}</Text>
      ) : (
        lines.map((line, index) => (
          <Text key={index} style={styles.body}>
            {line}
          </Text>
        ))
      )}
    </View>
  );
}

function RecipeView({ recipe }: { recipe: Recipe }) {
  const general = [
    ...(recipe.style ? [recipe.style] : []),
    t("recipe.view.batch", { value: formatDecimal(recipe.batchLiters, 2) }),
    t("recipe.view.efficiency", {
      value: formatDecimal(recipe.efficiencyPct, 0),
    }),
    t("recipe.view.boil", { value: formatDecimal(recipe.boilMinutes, 0) }),
  ];
  return (
    <>
      <Text style={styles.title}>{recipe.name}</Text>
      <Section titleKey="recipe.section.general" lines={general} />
      <Section
        titleKey="recipe.section.fermentables"
        lines={recipe.fermentables.map((f) =>
          t("recipe.view.fermentable", {
            name: nameOr(f.name),
            mass: formatDecimal(f.massKg, 3),
            color: formatDecimal(f.colorEbc, 1),
            extract: formatDecimal(f.extractPct, 1),
            kind: fermentableKindText(f.kind),
          }),
        )}
      />
      <Section
        titleKey="recipe.section.hops"
        lines={recipe.hops.map((hop) =>
          t("recipe.view.hop", {
            name: nameOr(hop.name),
            mass: formatDecimal(hop.massKg * KG_TO_G, 1),
            alpha: formatDecimal(hop.alphaPct, 1),
            form: t(`ibu.form.${hop.form}`),
            timing: timingText(hop.timing),
          }),
        )}
      />
      <Section
        titleKey="recipe.section.yeast"
        lines={[
          t("recipe.view.yeast", {
            name: nameOr(recipe.yeast.name),
            attenuation: formatDecimal(recipe.yeast.attenuationPct, 0),
          }),
        ]}
      />
      <Section
        titleKey="recipe.section.others"
        lines={recipe.others.map((other) =>
          t("recipe.view.other", {
            name: nameOr(other.name),
            amount: other.amount,
            timing: timingText(other.timing),
          }),
        )}
      />
      <Section
        titleKey="recipe.section.mash"
        lines={recipe.mashSteps.map((step) =>
          t("recipe.view.mashStep", {
            name: nameOr(step.name),
            temp: formatDecimal(step.tempC, 1),
            minutes: formatDecimal(step.minutes, 0),
          }),
        )}
      />
      {recipe.notes !== "" && (
        <Section titleKey="recipe.section.notes" lines={[recipe.notes]} />
      )}
    </>
  );
}

/**
 * Uma receita, só leitura (tarefa 0016). O id da rota só escolhe o que mostrar: editar, duplicar e
 * excluir dependem de um toque da pessoa, e excluir pede confirmação.
 */
export default function RecipeScreen() {
  const { id: rawId } = useLocalSearchParams();
  const id = parseRecipeId(typeof rawId === "string" ? rawId : undefined);
  const store = useRecipeStore();
  const router = useRouter();
  const [load, setLoad] = useState<Load>(
    id === undefined ? { status: "notFound" } : { status: "loading" },
  );
  const [busy, setBusy] = useState(false);
  // Trava síncrona: o segundo toque chega antes de o estado `busy` desabilitar os botões.
  const busyRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (id === undefined) return undefined;
      let active = true;
      store.get(id).then(
        (stored) => {
          if (!active) return;
          setLoad(
            stored === undefined
              ? { status: "notFound" }
              : { status: "loaded", stored },
          );
        },
        () => {
          if (active) setLoad({ status: "failed" });
        },
      );
      return () => {
        active = false;
      };
    }, [id, store]),
  );

  const run = async (task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      Alert.alert(
        error instanceof RecipeNotFoundError
          ? t("recipe.gone")
          : t("recipe.actionFailed"),
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const leaveToList = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/recipes");
  };

  if (load.status === "loading") return null;
  if (load.status === "notFound" || load.status === "failed") {
    return (
      <View style={styles.content}>
        <Text accessibilityRole="alert" style={styles.body}>
          {load.status === "notFound"
            ? t("recipe.notFound")
            : t("recipe.actionFailed")}
        </Text>
      </View>
    );
  }

  const { stored } = load;
  const { parsed } = stored;
  const recipe = parsed.status === "ok" ? parsed.recipe : undefined;

  // Não devolve a promessa: o toque termina na hora, e a trava cuida de um segundo toque.
  const duplicate = () => {
    void run(async () => {
      if (recipe === undefined) return;
      const copyId = await store.create(
        copyRecipe(recipe, t("recipe.copySuffix")),
      );
      router.push(`/recipes/${copyId}`);
    });
  };

  const remove = () => {
    if (busyRef.current) return;
    Alert.alert(
      t("recipe.deleteTitle"),
      recipe === undefined || recipe.name === ""
        ? t("recipe.deleteMessageUnnamed")
        : t("recipe.deleteMessage", { name: recipe.name }),
      [
        { text: t("recipe.cancel"), style: "cancel" },
        {
          text: t("recipe.delete"),
          style: "destructive",
          onPress: () =>
            run(async () => {
              try {
                await store.remove(stored.id);
              } catch (error) {
                // Já não existe: avisa e sai para a lista do mesmo jeito.
                if (error instanceof RecipeNotFoundError) leaveToList();
                throw error;
              }
              leaveToList();
            }),
        },
      ],
    );
  };

  return (
    <View style={styles.screen}>
      {recipe !== undefined && (
        <RecipeEstimates estimates={estimateRecipe(recipe)} />
      )}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        {recipe === undefined ? (
          <Text style={styles.body}>
            {parsed.status === "newer"
              ? t("recipe.newerExplanation")
              : t("recipe.damagedExplanation")}
          </Text>
        ) : (
          <RecipeView recipe={recipe} />
        )}
        <View style={styles.actions}>
          {recipe !== undefined && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() =>
                  router.push({
                    pathname: "/recipes/edit",
                    params: { id: String(stored.id) },
                  })
                }
                style={styles.button}
              >
                <Text style={styles.buttonText}>{t("recipe.edit")}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={duplicate}
                style={styles.button}
              >
                <Text style={styles.buttonText}>{t("recipe.duplicate")}</Text>
              </Pressable>
              {/* Leva à aba Brassagem, no preparo; a brassagem só começa com outro toque, lá. */}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() =>
                  router.navigate({
                    pathname: BREW_ROUTE,
                    params: { recipeId: String(stored.id) },
                  })
                }
                style={styles.button}
              >
                <Text style={styles.buttonText}>{t("recipe.startBrew")}</Text>
              </Pressable>
            </>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={remove}
            style={styles.button}
          >
            <Text style={styles.buttonText}>{t("recipe.delete")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "bold",
  },
  section: {
    gap: spacing.sm,
  },
  heading: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  body: {
    color: colors.text,
    fontSize: 16,
  },
  actions: {
    gap: spacing.md,
  },
  button: {
    backgroundColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  buttonText: {
    color: colors.buttonText,
    fontSize: 16,
    fontWeight: "bold",
  },
});
