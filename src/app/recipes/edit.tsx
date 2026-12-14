import {
  Stack,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  RECIPE_FORMAT_VERSION,
  RECIPE_LIMITS,
  estimateRecipe,
  newRecipe,
  sameRecipe,
  validateRecipe,
  type Fermentable,
  type MashStep,
  type OtherIngredient,
  type Recipe,
  type RecipeHop,
} from "@/brewing";
import { FermentableRow } from "@/components/fermentable-row";
import { MashStepRow } from "@/components/mash-step-row";
import { OtherRow } from "@/components/other-row";
import { QuantityField, useQuantityField } from "@/components/quantity-field";
import { RecipeEstimates } from "@/components/recipe-estimates";
import { RecipeHopRow } from "@/components/recipe-hop-row";
import { TextField } from "@/components/text-field";
import { useItemList } from "@/components/use-item-list";
import { t, type MessageKey } from "@/i18n";
import { useRecipeStore } from "@/storage/recipe-store-context";
import {
  InvalidRecipeError,
  RecipeNotFoundError,
  parseRecipeId,
  type RecipeStore,
} from "@/storage/recipes";
import { colors, spacing } from "@/theme";

type Load =
  | { readonly status: "loading" }
  | { readonly status: "notFound" }
  | { readonly status: "notEditable" }
  | { readonly status: "failed" }
  | {
      readonly status: "ready";
      /** Undefined = receita nova. */
      readonly id: number | undefined;
      readonly initial: Recipe;
      readonly fixes: readonly string[];
    };

function AddButton({
  labelKey,
  onPress,
}: {
  labelKey: MessageKey;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.add}>
      <Text style={styles.buttonText}>{t(labelKey)}</Text>
    </Pressable>
  );
}

function Heading({ labelKey }: { labelKey: MessageKey }) {
  return <Text style={styles.heading}>{t(labelKey)}</Text>;
}

type EditorProps = {
  store: RecipeStore;
  id: number | undefined;
  initial: Recipe;
  fixes: readonly string[];
};

function RecipeEditor({ store, id, initial, fixes }: EditorProps) {
  const router = useRouter();
  const L = RECIPE_LIMITS;

  const [name, setName] = useState(initial.name);
  const [style, setStyle] = useState(initial.style);
  const [notes, setNotes] = useState(initial.notes);
  const [yeastName, setYeastName] = useState(initial.yeast.name);
  const batch = useQuantityField("volume", {
    label: t("recipe.batch"),
    initialUnit: "L",
    initialBase: initial.batchLiters,
    range: L.batchLiters,
    decimals: 2,
  });
  const efficiency = useQuantityField("percent", {
    label: t("recipe.efficiency"),
    initialUnit: "pct",
    initialBase: initial.efficiencyPct,
    range: L.efficiencyPct,
    decimals: 0,
  });
  const boil = useQuantityField("time", {
    label: t("recipe.boil"),
    initialUnit: "min",
    initialBase: initial.boilMinutes,
    range: L.boilMinutes,
    decimals: 0,
  });
  const attenuation = useQuantityField("percent", {
    label: t("recipe.attenuation"),
    initialUnit: "pct",
    initialBase: initial.yeast.attenuationPct,
    range: L.attenuationPct,
    decimals: 0,
  });

  const fermentables = useItemList<Fermentable>(
    initial.fermentables.length,
    L.maxFermentables,
  );
  const hops = useItemList<RecipeHop>(initial.hops.length, L.maxHops);
  const others = useItemList<OtherIngredient>(
    initial.others.length,
    L.maxOthers,
  );
  const mashSteps = useItemList<MashStep>(
    initial.mashSteps.length,
    L.maxMashSteps,
  );

  const batchLiters = batch.base;
  const efficiencyPct = efficiency.base;
  const boilMinutes = boil.base;
  const attenuationPct = attenuation.base;
  const draft = useMemo((): Recipe | undefined => {
    if (
      batchLiters === undefined ||
      efficiencyPct === undefined ||
      boilMinutes === undefined ||
      attenuationPct === undefined ||
      fermentables.values === undefined ||
      hops.values === undefined ||
      others.values === undefined ||
      mashSteps.values === undefined
    ) {
      return undefined;
    }
    return {
      formatVersion: RECIPE_FORMAT_VERSION,
      name: name.trim(),
      style: style.trim(),
      batchLiters,
      efficiencyPct,
      boilMinutes,
      notes,
      fermentables: fermentables.values,
      hops: hops.values,
      yeast: { name: yeastName.trim(), attenuationPct },
      others: others.values,
      mashSteps: mashSteps.values,
    };
  }, [
    name,
    style,
    notes,
    yeastName,
    batchLiters,
    efficiencyPct,
    boilMinutes,
    attenuationPct,
    fermentables.values,
    hops.values,
    others.values,
    mashSteps.values,
  ]);

  // Fonte única de "pode salvar": a mesma validação do banco (parecer do paranoico, item 2).
  const errors = useMemo(
    () => (draft === undefined ? undefined : validateRecipe(draft)),
    [draft],
  );
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const canSave = errors !== undefined && errors.length === 0 && !saving;

  // Saída liberada (depois de salvar ou de descartar): a navegação roda depois de desligar o bloqueio.
  const [exit, setExit] = useState<(() => void) | null>(null);
  const dirty = draft === undefined || !sameRecipe(draft, initial);
  usePreventRemove(dirty && exit === null, ({ repeat }) => {
    Alert.alert(t("recipe.discardTitle"), t("recipe.discardMessage"), [
      { text: t("recipe.keepEditing"), style: "cancel" },
      {
        text: t("recipe.discard"),
        style: "destructive",
        onPress: () => setExit(() => repeat),
      },
    ]);
  });
  useEffect(() => {
    exit?.();
  }, [exit]);

  const doSave = async (recipe: Recipe) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      if (id === undefined) {
        const newId = await store.create(recipe);
        setExit(() => () => router.replace(`/recipes/${newId}`));
      } else {
        await store.update(id, recipe);
        setExit(() => () => {
          if (router.canGoBack()) router.back();
          else router.replace(`/recipes/${id}`);
        });
      }
    } catch (error) {
      setSaveError(
        error instanceof InvalidRecipeError
          ? t("recipe.saveInvalid")
          : error instanceof RecipeNotFoundError
            ? t("recipe.gone")
            : t("recipe.saveFailed"),
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const save = () => {
    if (!canSave || draft === undefined) return;
    if (fixes.length > 0) {
      Alert.alert(t("recipe.fixesTitle"), t("recipe.fixesMessage"), [
        { text: t("recipe.cancel"), style: "cancel" },
        { text: t("recipe.save"), onPress: () => void doSave(draft) },
      ]);
      return;
    }
    void doSave(draft);
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title:
            id === undefined ? t("recipe.createTitle") : t("recipe.editTitle"),
        }}
      />
      <RecipeEstimates
        estimates={draft === undefined ? undefined : estimateRecipe(draft)}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {fixes.length > 0 && (
          <Text accessibilityRole="alert" style={styles.warning}>
            {t("recipe.fixesWarning", { fields: fixes.join(", ") })}
          </Text>
        )}

        <Heading labelKey="recipe.section.general" />
        <TextField
          label={t("recipe.name")}
          value={name}
          onChangeText={setName}
          maxLength={L.text.name}
          error={name.trim() === "" ? t("recipe.nameRequired") : null}
        />
        <TextField
          label={t("recipe.style")}
          value={style}
          onChangeText={setStyle}
          maxLength={L.text.style}
        />
        <QuantityField {...batch.fieldProps} />
        <QuantityField {...efficiency.fieldProps} />
        <QuantityField {...boil.fieldProps} />

        <Heading labelKey="recipe.section.fermentables" />
        {fermentables.ids.map((rowId, index) => (
          <FermentableRow
            key={rowId}
            id={rowId}
            number={index + 1}
            initial={initial.fermentables[rowId]}
            onRemove={fermentables.remove}
            onChange={fermentables.onChange}
          />
        ))}
        {fermentables.canAdd && (
          <AddButton
            labelKey="recipe.add.fermentable"
            onPress={fermentables.add}
          />
        )}

        <Heading labelKey="recipe.section.hops" />
        {hops.ids.map((rowId, index) => (
          <RecipeHopRow
            key={rowId}
            id={rowId}
            number={index + 1}
            initial={initial.hops[rowId]}
            boilMinutes={boilMinutes}
            onRemove={hops.remove}
            onChange={hops.onChange}
          />
        ))}
        {hops.canAdd && (
          <AddButton labelKey="recipe.add.hop" onPress={hops.add} />
        )}

        <Heading labelKey="recipe.section.yeast" />
        <TextField
          label={t("recipe.yeastName")}
          value={yeastName}
          onChangeText={setYeastName}
          maxLength={L.text.ingredientName}
        />
        <QuantityField {...attenuation.fieldProps} />

        <Heading labelKey="recipe.section.others" />
        {others.ids.map((rowId, index) => (
          <OtherRow
            key={rowId}
            id={rowId}
            number={index + 1}
            initial={initial.others[rowId]}
            boilMinutes={boilMinutes}
            onRemove={others.remove}
            onChange={others.onChange}
          />
        ))}
        {others.canAdd && (
          <AddButton labelKey="recipe.add.other" onPress={others.add} />
        )}

        <Heading labelKey="recipe.section.mash" />
        {mashSteps.ids.map((rowId, index) => (
          <MashStepRow
            key={rowId}
            id={rowId}
            number={index + 1}
            initial={initial.mashSteps[rowId]}
            onRemove={mashSteps.remove}
            onChange={mashSteps.onChange}
          />
        ))}
        {mashSteps.canAdd && (
          <AddButton labelKey="recipe.add.mashStep" onPress={mashSteps.add} />
        )}

        <Heading labelKey="recipe.section.notes" />
        <TextField
          label={t("recipe.notes")}
          value={notes}
          onChangeText={setNotes}
          maxLength={L.text.notes}
          multiline
        />

        {saveError && (
          <Text accessibilityRole="alert" style={styles.warning}>
            {saveError}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          disabled={!canSave}
          onPress={save}
          style={[styles.save, !canSave && styles.disabled]}
        >
          <Text style={styles.buttonText}>
            {saving ? t("recipe.saving") : t("recipe.save")}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/**
 * Editor de receita (tarefa 0016). Sem o parâmetro `id`, cria uma receita nova. Com `id` (mesmo vazio ou
 * inválido), só edita uma receita que existe e pode ser editada; nunca cai no modo criar (parecer do
 * paranoico, item 1).
 */
export default function EditRecipeScreen() {
  const params = useLocalSearchParams();
  const store = useRecipeStore();
  const editing = "id" in params;
  const rawId = params.id;
  const id = parseRecipeId(typeof rawId === "string" ? rawId : undefined);
  const [load, setLoad] = useState<Load>(() => {
    if (!editing) {
      return {
        status: "ready",
        id: undefined,
        initial: newRecipe(),
        fixes: [],
      };
    }
    return id === undefined ? { status: "notFound" } : { status: "loading" };
  });

  useEffect(() => {
    if (id === undefined) return undefined;
    let active = true;
    store.get(id).then(
      (stored) => {
        if (!active) return;
        if (stored === undefined) setLoad({ status: "notFound" });
        else if (stored.parsed.status !== "ok") {
          setLoad({ status: "notEditable" });
        } else {
          setLoad({
            status: "ready",
            id,
            initial: stored.parsed.recipe,
            fixes: stored.parsed.fixes,
          });
        }
      },
      () => {
        if (active) setLoad({ status: "failed" });
      },
    );
    return () => {
      active = false;
    };
  }, [id, store]);

  if (load.status === "loading") return null;
  if (load.status !== "ready") {
    const key: MessageKey =
      load.status === "notFound"
        ? "recipe.notFound"
        : load.status === "notEditable"
          ? "recipe.notEditable"
          : "recipe.actionFailed";
    return (
      <View style={styles.content}>
        <Text accessibilityRole="alert" style={styles.body}>
          {t(key)}
        </Text>
      </View>
    );
  }
  return (
    <RecipeEditor
      store={store}
      id={load.id}
      initial={load.initial}
      fixes={load.fixes}
    />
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
  heading: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  body: {
    color: colors.text,
    fontSize: 16,
  },
  warning: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "bold",
  },
  add: {
    backgroundColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  save: {
    backgroundColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  disabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: colors.buttonText,
    fontSize: 16,
    fontWeight: "bold",
  },
});
