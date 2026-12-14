import { useEffect, useMemo, useState } from "react";

import { RECIPE_LIMITS, type OtherIngredient } from "@/brewing";
import { t } from "@/i18n";

import { ListItemCard } from "./list-item-card";
import { TextField } from "./text-field";
import { TimingField, useTimingField } from "./timing-field";

type OtherRowProps = {
  id: number;
  number: number;
  initial: OtherIngredient | undefined;
  boilMinutes: number | undefined;
  onRemove: (id: number) => void;
  onChange: (id: number, value: OtherIngredient | undefined) => void;
};

/** Outro ingrediente do editor de receita (tarefa 0016): nome, quantidade em texto livre e momento. */
export function OtherRow({
  id,
  number,
  initial,
  boilMinutes,
  onRemove,
  onChange,
}: OtherRowProps) {
  const title = t("recipe.otherTitle", { number });
  const label = (field: string) => t("recipe.itemField", { title, field });

  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(initial?.amount ?? "");
  const timing = useTimingField({
    title,
    initial: initial?.timing,
    boilMinutes,
  });

  const timingValue = timing.value;
  const value = useMemo(
    (): OtherIngredient | undefined =>
      timingValue === undefined
        ? undefined
        : { name: name.trim(), amount: amount.trim(), timing: timingValue },
    [name, amount, timingValue],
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
      <TextField
        label={label(t("recipe.amount"))}
        value={amount}
        onChangeText={setAmount}
        maxLength={RECIPE_LIMITS.text.amount}
      />
      <TimingField {...timing.fieldProps} />
    </ListItemCard>
  );
}
