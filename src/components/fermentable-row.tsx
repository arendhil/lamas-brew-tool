import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  FERMENTABLE_KINDS,
  RECIPE_LIMITS,
  SUGGESTED_EXTRACT_PCT,
  type Fermentable,
  type FermentableKind,
} from "@/brewing";
import { t } from "@/i18n";
import { fermentableKindText } from "@/i18n/recipe-text";
import { colors, spacing } from "@/theme";

import { ListItemCard } from "./list-item-card";
import { OptionButtons } from "./option-buttons";
import { QuantityField, useQuantityField } from "./quantity-field";
import { TextField } from "./text-field";

const KIND_IDS: readonly string[] = FERMENTABLE_KINDS;

type ExtractFieldProps = {
  label: string;
  initial: number | undefined;
  onValue: (value: number | undefined) => void;
};

/** Campo do % de extrato. Recriado (por `key`) quando a sugestão do tipo substitui o valor. */
function ExtractField({ label, initial, onValue }: ExtractFieldProps) {
  const field = useQuantityField("percent", {
    label,
    initialUnit: "pct",
    initialBase: initial,
    range: RECIPE_LIMITS.extractPct,
    decimals: 1,
  });
  const { base } = field;
  useEffect(() => {
    onValue(base);
  }, [base, onValue]);
  return <QuantityField {...field.fieldProps} />;
}

type FermentableRowProps = {
  id: number;
  number: number;
  initial: Fermentable | undefined;
  onRemove: (id: number) => void;
  onChange: (id: number, value: Fermentable | undefined) => void;
};

/** Um fermentável do editor de receita (tarefa 0016). */
export function FermentableRow({
  id,
  number,
  initial,
  onRemove,
  onChange,
}: FermentableRowProps) {
  const title = t("recipe.fermentableTitle", { number });
  const label = (field: string) => t("recipe.itemField", { title, field });

  const [name, setName] = useState(initial?.name ?? "");
  const [kind, setKind] = useState<FermentableKind>(initial?.kind ?? "mash");
  const mass = useQuantityField("mass", {
    label: label(t("recipe.mass")),
    initialUnit: "kg",
    initialBase: initial?.massKg,
    range: RECIPE_LIMITS.fermentableMassKg,
    decimals: 3,
  });
  const color = useQuantityField("color", {
    label: label(t("recipe.colorField")),
    initialUnit: "EBC",
    initialBase: initial?.colorEbc,
    range: RECIPE_LIMITS.colorEbc,
    decimals: 1,
  });
  const firstExtract = initial?.extractPct ?? SUGGESTED_EXTRACT_PCT.mash;
  const [extractSeed, setExtractSeed] = useState({
    key: 0,
    initial: firstExtract,
  });
  const [extract, setExtract] = useState<number | undefined>(firstExtract);

  const selectKind = (next: string) => {
    if (!KIND_IDS.includes(next) || next === kind) return;
    const nextKind = next as FermentableKind;
    // Troca o % só se ele ainda é a sugestão do tipo anterior (parecer do enxugador, item 5).
    if (extract === SUGGESTED_EXTRACT_PCT[kind]) {
      const suggestion = SUGGESTED_EXTRACT_PCT[nextKind];
      setExtractSeed(({ key }) => ({ key: key + 1, initial: suggestion }));
      setExtract(suggestion);
    }
    setKind(nextKind);
  };

  const massKg = mass.base;
  const colorEbc = color.base;
  const value = useMemo(
    (): Fermentable | undefined =>
      massKg === undefined || colorEbc === undefined || extract === undefined
        ? undefined
        : { name: name.trim(), kind, massKg, colorEbc, extractPct: extract },
    [name, kind, massKg, colorEbc, extract],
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
      <Text style={styles.label}>{t("recipe.kind")}</Text>
      <View style={styles.options}>
        <OptionButtons
          options={FERMENTABLE_KINDS.map((kindId) => {
            const kindLabel = fermentableKindText(kindId);
            return {
              id: kindId,
              label: kindLabel,
              accessibilityLabel: label(kindLabel),
            };
          })}
          selected={kind}
          onSelect={selectKind}
        />
      </View>
      <QuantityField {...mass.fieldProps} />
      <QuantityField {...color.fieldProps} />
      <ExtractField
        key={extractSeed.key}
        label={label(t("recipe.extract"))}
        initial={extractSeed.initial}
        onValue={setExtract}
      />
      <Text style={styles.hint}>{t("recipe.extractHint")}</Text>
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
