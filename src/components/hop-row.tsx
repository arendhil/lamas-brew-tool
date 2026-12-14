import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  HOP_FORMS,
  IBU_LIMITS,
  hopIbu,
  type HopForm,
  type Wort,
} from "@/brewing";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { colors, spacing } from "@/theme";

import { ListItemCard } from "./list-item-card";
import { OptionButtons } from "./option-buttons";
import { QuantityField, useQuantityField } from "./quantity-field";

const IBU_DECIMALS = 1;
const FORM_IDS: readonly string[] = HOP_FORMS;

type HopRowProps = {
  id: number;
  /** Posição atual na lista, a partir de 1 (muda quando um lúpulo é removido). */
  number: number;
  /** Mosto válido, ou undefined se o volume ou a OG estiverem vazios ou inválidos. */
  wort: Wort | undefined;
  canRemove: boolean;
  onRemove: (id: number) => void;
  onChange: (id: number, ibu: number | undefined) => void;
};

/**
 * Um lúpulo da calculadora de IBU (tarefa 0011). Cada lúpulo é um componente com os seus próprios campos,
 * para a lista crescer e encolher sem mudar a ordem dos hooks; o pai guarda só os ids e os IBUs.
 */
export function HopRow({
  id,
  number,
  wort,
  canRemove,
  onRemove,
  onChange,
}: HopRowProps) {
  const label = (key: "ibu.hopMass" | "ibu.hopAlpha" | "ibu.hopMinutes") =>
    t("ibu.hopField", { field: t(key), number });
  const mass = useQuantityField("mass", {
    label: label("ibu.hopMass"),
    initialUnit: "g",
    range: IBU_LIMITS.mass,
    decimals: 1,
  });
  const alpha = useQuantityField("percent", {
    label: label("ibu.hopAlpha"),
    initialUnit: "pct",
    range: IBU_LIMITS.alpha,
    decimals: 1,
  });
  const minutes = useQuantityField("time", {
    label: label("ibu.hopMinutes"),
    initialUnit: "min",
    range: IBU_LIMITS.minutes,
    decimals: 0,
  });
  const [form, setForm] = useState<HopForm>("pellet");

  const ibu =
    wort !== undefined &&
    mass.base !== undefined &&
    alpha.base !== undefined &&
    minutes.base !== undefined
      ? hopIbu(
          {
            massKg: mass.base,
            alphaPercent: alpha.base,
            minutes: minutes.base,
            form,
          },
          wort,
        )
      : undefined;

  useEffect(() => {
    onChange(id, ibu);
  }, [id, ibu, onChange]);

  const title = t("ibu.hopTitle", { number });
  const ibuLabel = t("ibu.hopIbu", { number });

  return (
    <ListItemCard
      title={title}
      removeText={t("ibu.remove")}
      removeLabel={t("ibu.removeHop", { number })}
      onRemove={canRemove ? () => onRemove(id) : undefined}
    >
      <QuantityField {...mass.fieldProps} />
      <QuantityField {...alpha.fieldProps} />
      <QuantityField {...minutes.fieldProps} />
      <View style={styles.row}>
        <OptionButtons
          options={HOP_FORMS.map((formId) => {
            const formLabel = t(`ibu.form.${formId}`);
            return {
              id: formId,
              label: formLabel,
              accessibilityLabel: t("ibu.formLabel", {
                form: formLabel,
                number,
              }),
            };
          })}
          selected={form}
          onSelect={(formId) => {
            if (FORM_IDS.includes(formId)) setForm(formId as HopForm);
          }}
        />
      </View>
      <Text style={styles.ibu}>
        {ibuLabel}:{" "}
        <Text accessibilityLabel={ibuLabel} style={styles.ibuValue}>
          {ibu === undefined ? "—" : formatDecimal(ibu, IBU_DECIMALS)}
        </Text>
      </Text>
    </ListItemCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  ibu: {
    color: colors.text,
    fontSize: 16,
  },
  ibuValue: {
    fontWeight: "bold",
  },
});
