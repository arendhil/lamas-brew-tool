import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  HOP_FORMS,
  RECIPE_LIMITS,
  type HopForm,
  type RecipeHop,
} from "@/brewing";
import { t } from "@/i18n";
import { colors, spacing } from "@/theme";

import { ListItemCard } from "./list-item-card";
import { OptionButtons } from "./option-buttons";
import { QuantityField, useQuantityField } from "./quantity-field";
import { TextField } from "./text-field";
import { TimingField, useTimingField } from "./timing-field";

const FORM_IDS: readonly string[] = HOP_FORMS;

type RecipeHopRowProps = {
  id: number;
  number: number;
  initial: RecipeHop | undefined;
  boilMinutes: number | undefined;
  onRemove: (id: number) => void;
  onChange: (id: number, value: RecipeHop | undefined) => void;
};

/** Um lúpulo do editor de receita (tarefa 0016). O alfa é o do pacote: não há valor sugerido. */
export function RecipeHopRow({
  id,
  number,
  initial,
  boilMinutes,
  onRemove,
  onChange,
}: RecipeHopRowProps) {
  const title = t("recipe.hopTitle", { number });
  const label = (field: string) => t("recipe.itemField", { title, field });

  const [name, setName] = useState(initial?.name ?? "");
  const [form, setForm] = useState<HopForm>(initial?.form ?? "pellet");
  const mass = useQuantityField("mass", {
    label: label(t("recipe.mass")),
    initialUnit: "g",
    initialBase: initial?.massKg,
    range: RECIPE_LIMITS.hopMassKg,
    decimals: 1,
  });
  const alpha = useQuantityField("percent", {
    label: label(t("recipe.alpha")),
    initialUnit: "pct",
    initialBase: initial?.alphaPct,
    range: RECIPE_LIMITS.alphaPct,
    decimals: 1,
  });
  const timing = useTimingField({
    title,
    initial: initial?.timing,
    boilMinutes,
  });

  const massKg = mass.base;
  const alphaPct = alpha.base;
  const timingValue = timing.value;
  const value = useMemo(
    (): RecipeHop | undefined =>
      massKg === undefined ||
      alphaPct === undefined ||
      timingValue === undefined
        ? undefined
        : { name: name.trim(), massKg, alphaPct, form, timing: timingValue },
    [name, massKg, alphaPct, form, timingValue],
  );
  useEffect(() => {
    onChange(id, value);
  }, [id, value, onChange]);

  return (
    <ListItemCard
      title={title}
      removeText={t("recipe.remove")}
      removeLabel={t("recipe.removeLabel", { title })}
      onRemove={() => onRemove(id)}
    >
      <TextField
        label={label(t("recipe.ingredientName"))}
        value={name}
        onChangeText={setName}
        maxLength={RECIPE_LIMITS.text.ingredientName}
      />
      <QuantityField {...mass.fieldProps} />
      <QuantityField {...alpha.fieldProps} />
      <Text style={styles.hint}>{t("recipe.alphaHint")}</Text>
      <Text style={styles.label}>{t("recipe.form")}</Text>
      <View style={styles.options}>
        <OptionButtons
          options={HOP_FORMS.map((formId) => {
            const formLabel = t(`ibu.form.${formId}`);
            return {
              id: formId,
              label: formLabel,
              accessibilityLabel: label(formLabel),
            };
          })}
          selected={form}
          onSelect={(formId) => {
            if (FORM_IDS.includes(formId)) setForm(formId as HopForm);
          }}
        />
      </View>
      <TimingField {...timing.fieldProps} />
    </ListItemCard>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "bold",
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  hint: {
    color: colors.text,
    fontSize: 14,
  },
});
