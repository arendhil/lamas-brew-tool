import { useEffect, useMemo, useState } from "react";

import { RECIPE_LIMITS, type MashStep } from "@/brewing";
import { t } from "@/i18n";

import { ListItemCard } from "./list-item-card";
import { QuantityField, useQuantityField } from "./quantity-field";
import { TextField } from "./text-field";

type MashStepRowProps = {
  id: number;
  number: number;
  initial: MashStep | undefined;
  onRemove: (id: number) => void;
  onChange: (id: number, value: MashStep | undefined) => void;
};

/** Uma rampa de mostura do editor de receita (tarefa 0016). */
export function MashStepRow({
  id,
  number,
  initial,
  onRemove,
  onChange,
}: MashStepRowProps) {
  const title = t("recipe.mashStepTitle", { number });
  const label = (field: string) => t("recipe.itemField", { title, field });

  const [name, setName] = useState(initial?.name ?? "");
  const temp = useQuantityField("temperature", {
    label: label(t("recipe.mashTemp")),
    initialUnit: "C",
    initialBase: initial?.tempC,
    range: RECIPE_LIMITS.mashTempC,
    decimals: 1,
  });
  const minutes = useQuantityField("time", {
    label: label(t("recipe.mashMinutes")),
    initialUnit: "min",
    initialBase: initial?.minutes,
    range: RECIPE_LIMITS.mashMinutes,
    decimals: 0,
  });

  const tempC = temp.base;
  const minutesValue = minutes.base;
  const value = useMemo(
    (): MashStep | undefined =>
      tempC === undefined || minutesValue === undefined
        ? undefined
        : { name: name.trim(), tempC, minutes: minutesValue },
    [name, tempC, minutesValue],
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
      <QuantityField {...temp.fieldProps} />
      <QuantityField {...minutes.fieldProps} />
    </ListItemCard>
  );
}
