import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import {
  brewReminders,
  buildBrewSteps,
  confirmAlarm,
  confirmStepStart,
  currentStep,
  dueAlarms,
  futureAlarms,
  pauseBrew,
  remainingMs,
  resumeBrew,
  skipStep,
  startBrew,
  type BrewAlarm,
  type BrewItem,
  type BrewReminder,
  type BrewSession,
  type BrewStep,
  type Recipe,
} from "@/brewing";
import { BREW_ROUTE } from "@/brew/notification-tap";
import {
  useBrewAlerts,
  type AlarmNotification,
  type BrewAlerts,
  type ExactAlarmState,
  type PermissionState,
} from "@/brew/brew-alerts";
import { t } from "@/i18n";
import { formatDecimal } from "@/i18n/number";
import { ActiveBrewExistsError } from "@/storage/active-brew";
import {
  useActiveBrewStore,
  useRecipeStore,
} from "@/storage/recipe-store-context";
import { parseRecipeId } from "@/storage/recipes";
import { colors, spacing } from "@/theme";

type Load =
  | { readonly status: "loading" }
  | { readonly status: "failed" }
  | { readonly status: "none" }
  | { readonly status: "unreadable"; readonly newer: boolean }
  | { readonly status: "active"; readonly session: BrewSession }
  | {
      readonly status: "setup";
      readonly recipeId: number;
      readonly recipe: Recipe;
    }
  | { readonly status: "recipeUnavailable" };

const KG_TO_G = 1000;
const TICK_MS = 1000;

// ---------------------------------------------------------------------------------------------------
// Textos

function itemText(item: BrewItem): string {
  const name = item.name === "" ? t("recipe.view.unnamed") : item.name;
  if (item.kind === "hop") {
    return t("brew.item.hop", {
      name,
      mass: formatDecimal(item.massKg * KG_TO_G, 0),
    });
  }
  return item.amount === ""
    ? name
    : t("brew.item.other", { name, amount: item.amount });
}

function itemsText(items: readonly BrewItem[]): string {
  return items.map(itemText).join("; ");
}

/** "Fim da rampa 2", "Adicionar Cascade, 30 g", "Fim da fervura. Adicionar Citra, 20 g". */
function alarmText(alarm: BrewAlarm, step: BrewStep, number: number): string {
  if (step.kind === "mash") return t("brew.alarm.mashEnd", { number });
  if (!alarm.isEnd) {
    return t("brew.alarm.add", { items: itemsText(alarm.items) });
  }
  return alarm.items.length === 0
    ? t("brew.alarm.boilEnd")
    : t("brew.alarm.boilEndAdd", { items: itemsText(alarm.items) });
}

function reminderText(reminder: BrewReminder): string {
  const stage = t(`recipe.stage.${reminder.stage}`);
  const item = itemText(reminder.item);
  return reminder.day === undefined
    ? t("brew.reminder", { stage, item })
    : t("brew.reminder.day", {
        stage,
        day: formatDecimal(reminder.day, 0),
        item,
      });
}

/** mm:ss, arredondado para cima (os minutos passam de 59 em etapas longas). */
function clockText(ms: number): string {
  const total = Math.ceil(Math.max(ms, 0) / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Número da rampa (1, 2…) para os textos. */
function stepNumber(session: BrewSession): number {
  return session.stepIndex + 1;
}

/** Notificações a agendar. Sem o nome da receita (plano v2, item 11 do paranoico). */
function notificationsFor(
  session: BrewSession,
  now: number,
): AlarmNotification[] {
  return futureAlarms(session, now).map(({ alarm, step, fireAt }) => ({
    id: alarm.id,
    fireAt,
    title: t("brew.notification.title"),
    body: t("brew.notification.body", {
      stage: t(`recipe.stage.${step.kind}`),
      text: alarmText(alarm, step, stepNumber(session)),
    }),
  }));
}

/** Sincroniza sem deixar a falha subir: a próxima abertura ou volta ao primeiro plano conserta. */
async function syncQuietly(
  alerts: BrewAlerts,
  session: BrewSession | undefined,
): Promise<void> {
  try {
    await alerts.syncAlarms(
      session === undefined ? [] : notificationsFor(session, Date.now()),
    );
  } catch {
    // Nada: o estado gravado é a fonte; a próxima sincronização agenda de novo.
  }
}

// ---------------------------------------------------------------------------------------------------
// Peças da tela

/**
 * Tela ligada enquanto montado. Com as abas (tarefa 0018) a tela da brassagem fica montada em qualquer aba, então
 * a tela fica ligada do começo ao fim da brassagem; desligar o interruptor ou encerrar a libera.
 */
function KeepAwake() {
  useKeepAwake();
  return <View testID="keep-awake" />;
}

function Button({
  label,
  onPress,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.button}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function KeepAwakeSwitch({
  value,
  onChange,
  disabled,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled: boolean;
}) {
  return (
    <View style={styles.switchRow}>
      <Text style={styles.body}>{t("brew.keepAwake")}</Text>
      <Switch
        accessibilityLabel={t("brew.keepAwake")}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
      />
    </View>
  );
}

function PermissionWarnings({
  notification,
  exactAlarm,
}: {
  notification: PermissionState | undefined;
  exactAlarm: ExactAlarmState | undefined;
}) {
  return (
    <>
      {notification === "denied" && (
        <Text accessibilityRole="alert" style={styles.body}>
          {t("brew.notificationsDenied")}
        </Text>
      )}
      {exactAlarm === "denied" && (
        <Text style={styles.body}>{t("brew.exactAlarmDenied")}</Text>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------
// Tela

/**
 * Modo brassagem (tarefa 0017). Uma rota só: com brassagem ativa, mostra o andamento; sem ela e com o
 * `recipeId` de uma receita legível, mostra o preparo. Começar sempre depende de um toque.
 *
 * Na aba Brassagem (tarefa 0018) a tela fica montada o tempo todo, mesmo com outra aba na frente: o som toca em
 * qualquer aba, e um alarme que vence leva o app para esta aba (uma vez por alarme). O `recipeId` é limpo ao
 * começar e ao encerrar, para uma volta ao primeiro plano não reabrir um preparo antigo.
 */
export default function BrewScreen() {
  const { recipeId: rawRecipeId } = useLocalSearchParams();
  const recipeId = parseRecipeId(
    typeof rawRecipeId === "string" ? rawRecipeId : undefined,
  );
  const recipes = useRecipeStore();
  const brews = useActiveBrewStore();
  const alerts = useBrewAlerts();

  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [keepAwakeChoice, setKeepAwakeChoice] = useState(false);
  const [notification, setNotification] = useState<PermissionState>();
  const [exactAlarm, setExactAlarm] = useState<ExactAlarmState>();
  const [reloadCount, setReloadCount] = useState(0);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  // Lê a brassagem do banco e sincroniza os alarmes. Roda ao abrir e quando o app volta ao primeiro plano.
  useEffect(() => {
    let active = true;
    const run = async () => {
      const parsed = await brews.get();
      if (parsed === undefined) {
        if (recipeId === undefined) return { status: "none" } as const;
        const stored = await recipes.get(recipeId);
        return stored?.parsed.status === "ok"
          ? ({
              status: "setup",
              recipeId,
              recipe: stored.parsed.recipe,
            } as const)
          : ({ status: "recipeUnavailable" } as const);
      }
      if (parsed.status !== "ok") {
        return {
          status: "unreadable",
          newer: parsed.status === "newer",
        } as const;
      }
      return { status: "active", session: parsed.session } as const;
    };
    run().then(
      async (next) => {
        if (!active) return;
        setNow(Date.now());
        setLoad(next);
        if (next.status === "active") await syncQuietly(alerts, next.session);
      },
      () => {
        if (active) setLoad({ status: "failed" });
      },
    );
    Promise.all([alerts.notificationStatus(), alerts.exactAlarmStatus()]).then(
      ([n, e]) => {
        if (active) {
          setNotification(n);
          setExactAlarm(e);
        }
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [brews, recipes, alerts, recipeId, reloadCount]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") reload();
    });
    return () => subscription.remove();
  }, [reload]);

  // O relógio da tela: o restante é sempre recalculado a partir do instante gravado.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const session = load.status === "active" ? load.session : undefined;
  const due = session === undefined ? [] : dueAlarms(session, now);
  const ringing = due.length > 0;

  // Som em repetição enquanto houver alarme vencido sem "Feito", em qualquer aba.
  useEffect(() => {
    if (ringing) alerts.startSound();
    else alerts.stopSound();
  }, [ringing, alerts]);

  // Um alarme que vence pela primeira vez traz o app para esta aba (decisão do usuário, 0018). Se a pessoa sair
  // da aba com ele tocando, o app só volta a trazê-la no próximo alarme.
  const announced = useRef(new Set<string>());
  const dueKey = due.map((alarm) => alarm.id).join(",");
  useEffect(() => {
    if (dueKey === "") return;
    const fresh = dueKey.split(",").filter((id) => !announced.current.has(id));
    if (fresh.length === 0) return;
    for (const id of fresh) announced.current.add(id);
    router.navigate(BREW_ROUTE);
  }, [dueKey]);
  useEffect(() => () => alerts.stopSound(), [alerts]);

  const run = async (task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
    } catch {
      Alert.alert(t("brew.actionFailed"));
      reload();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  /** Grava primeiro, depois sincroniza os alarmes (plano v2, item 2 do enxugador). */
  const apply = (change: (s: BrewSession, at: number) => BrewSession) => {
    void run(async () => {
      if (session === undefined) return;
      const at = Date.now();
      const next = change(session, at);
      if (next === session) return;
      await brews.save(next);
      setNow(at);
      setLoad({ status: "active", session: next });
      await syncQuietly(alerts, next);
    });
  };

  const clearBrew = () => {
    void run(async () => {
      await brews.clear();
      alerts.stopSound();
      await syncQuietly(alerts, undefined);
      setLoad({ status: "none" });
      router.setParams({ recipeId: undefined });
    });
  };

  const confirm = (
    title: string,
    message: string,
    action: string,
    onConfirm: () => void,
  ) => {
    if (busyRef.current) return;
    Alert.alert(title, message, [
      { text: t("brew.cancel"), style: "cancel" },
      { text: action, style: "destructive", onPress: onConfirm },
    ]);
  };

  if (load.status === "loading") {
    return (
      <View style={styles.content}>
        <Text style={styles.body}>{t("brew.loading")}</Text>
      </View>
    );
  }

  if (
    load.status === "failed" ||
    load.status === "none" ||
    load.status === "recipeUnavailable"
  ) {
    const key =
      load.status === "failed"
        ? "brew.loadFailed"
        : load.status === "none"
          ? "brew.none"
          : "brew.recipeUnavailable";
    return (
      <View style={styles.content}>
        <Text accessibilityRole="alert" style={styles.body}>
          {t(key)}
        </Text>
        {load.status === "none" && (
          <Text style={styles.body}>{t("brew.noneHint")}</Text>
        )}
        {load.status === "failed" && (
          <Button label={t("recipes.retry")} onPress={reload} />
        )}
      </View>
    );
  }

  if (load.status === "unreadable") {
    return (
      <View style={styles.content}>
        <Text accessibilityRole="alert" style={styles.body}>
          {load.newer ? t("brew.newer") : t("brew.damaged")}
        </Text>
        <Button
          label={t("brew.discard")}
          disabled={busy}
          onPress={() =>
            confirm(
              t("brew.discardTitle"),
              t("brew.discardMessage"),
              t("brew.discard"),
              clearBrew,
            )
          }
        />
      </View>
    );
  }

  if (load.status === "setup") {
    const { recipe } = load;
    const begin = () => {
      void run(async () => {
        if (notification === "undetermined") {
          setNotification(await alerts.requestNotifications());
        }
        const fresh = startBrew(recipe, load.recipeId, keepAwakeChoice);
        try {
          await brews.start(fresh);
        } catch (error) {
          // Outra brassagem começou antes (outro toque, outra tela): mostra a que está ativa.
          if (error instanceof ActiveBrewExistsError) {
            reload();
            return;
          }
          throw error;
        }
        setNow(Date.now());
        setLoad({ status: "active", session: fresh });
        router.setParams({ recipeId: undefined });
        await syncQuietly(alerts, fresh);
      });
    };
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{recipe.name}</Text>
        <Text style={styles.body}>{t("brew.setup.intro")}</Text>
        <Text style={styles.body}>{t("brew.setup.notifications")}</Text>
        <PermissionWarnings
          notification={notification}
          exactAlarm={undefined}
        />
        {exactAlarm === "denied" && (
          <>
            <Text style={styles.body}>{t("brew.setup.exactAlarm")}</Text>
            <Button
              label={t("brew.setup.allowExactAlarm")}
              disabled={busy}
              onPress={() => {
                void run(async () => {
                  setExactAlarm(await alerts.requestExactAlarm());
                });
              }}
            />
          </>
        )}
        <Text style={styles.body}>{t("brew.setup.tip")}</Text>
        <KeepAwakeSwitch
          value={keepAwakeChoice}
          onChange={setKeepAwakeChoice}
          disabled={busy}
        />
        <Button label={t("brew.start")} disabled={busy} onPress={begin} />
      </ScrollView>
    );
  }

  const active = load.session;
  const step = currentStep(active);
  const steps = buildBrewSteps(active.recipe);
  const mashTotal = steps.filter((s) => s.kind === "mash").length;
  const number = stepNumber(active);
  const otherRecipe = recipeId !== undefined && recipeId !== active.recipeId;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {active.keepAwake && <KeepAwake />}
      {otherRecipe && (
        <Text accessibilityRole="alert" style={styles.body}>
          {t("brew.otherActive")}
        </Text>
      )}
      <Text style={styles.title}>{active.recipe.name}</Text>
      <PermissionWarnings notification={notification} exactAlarm={exactAlarm} />

      {step !== undefined &&
        due.map((alarm) => {
          const text = alarmText(alarm, step, number);
          return (
            <View key={alarm.id} accessibilityRole="alert" style={styles.alarm}>
              <Text style={styles.alarmText}>{text}</Text>
              <Button
                label={t("brew.done")}
                accessibilityLabel={t("brew.doneLabel", { text })}
                disabled={busy}
                onPress={() => apply((s) => confirmAlarm(s, alarm.id))}
              />
            </View>
          );
        })}

      {step === undefined ? (
        <>
          <Text style={styles.heading}>{t("brew.finished")}</Text>
          {brewReminders(active.recipe).length === 0 ? (
            <Text style={styles.body}>{t("brew.noReminders")}</Text>
          ) : (
            brewReminders(active.recipe).map((reminder, index) => (
              <Text key={index} style={styles.body}>
                {reminderText(reminder)}
              </Text>
            ))
          )}
        </>
      ) : (
        <>
          <Text style={styles.heading}>
            {step.kind === "mash"
              ? t("brew.stepMash", {
                  number,
                  total: mashTotal,
                  name:
                    step.title === "" ? t("recipe.view.unnamed") : step.title,
                })
              : t("brew.stepBoil")}
          </Text>
          {step.checklist.length > 0 && (
            <>
              <Text style={styles.body}>{t("brew.checklist")}</Text>
              {step.checklist.map((item, index) => (
                <Text key={index} style={styles.body}>
                  {itemText(item)}
                </Text>
              ))}
            </>
          )}
          {active.phase === "waiting" ? (
            <>
              <Text style={styles.body}>
                {step.kind === "mash"
                  ? t("brew.heatTo", {
                      temp: formatDecimal(step.targetC ?? 0, 1),
                    })
                  : t("brew.bringToBoil")}
              </Text>
              <Button
                label={
                  step.kind === "mash"
                    ? t("brew.tempReached")
                    : t("brew.boilStarted")
                }
                disabled={busy}
                onPress={() => apply(confirmStepStart)}
              />
            </>
          ) : (
            <>
              <Text accessibilityRole="timer" style={styles.timer}>
                {t("brew.remaining", {
                  time: clockText(remainingMs(active, now)),
                })}
              </Text>
              {active.phase === "paused" && (
                <Text style={styles.body}>{t("brew.paused")}</Text>
              )}
              {futureAlarms(active, now).length > 0 && (
                <>
                  <Text style={styles.body}>{t("brew.next")}</Text>
                  {futureAlarms(active, now).map(({ alarm }) => (
                    <Text key={alarm.id} style={styles.body}>
                      {t("brew.alarmAt", {
                        time: clockText(
                          (step.minutes - alarm.atMinute) * 60_000,
                        ),
                        text: alarmText(alarm, step, number),
                      })}
                    </Text>
                  ))}
                </>
              )}
              {active.phase === "running" ? (
                <Button
                  label={t("brew.pause")}
                  disabled={busy}
                  onPress={() => apply(pauseBrew)}
                />
              ) : (
                <Button
                  label={t("brew.resume")}
                  disabled={busy}
                  onPress={() => apply(resumeBrew)}
                />
              )}
            </>
          )}
          <Button
            label={t("brew.skip")}
            disabled={busy}
            onPress={() =>
              confirm(
                t("brew.skipTitle"),
                t("brew.skipMessage"),
                t("brew.skip"),
                () => apply(skipStep),
              )
            }
          />
        </>
      )}

      <KeepAwakeSwitch
        value={active.keepAwake}
        onChange={(value) => apply((s) => ({ ...s, keepAwake: value }))}
        disabled={busy}
      />
      <Button
        label={t("brew.end")}
        disabled={busy}
        onPress={() =>
          confirm(
            t("brew.endTitle"),
            t("brew.endMessage"),
            t("brew.end"),
            clearBrew,
          )
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "bold",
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
  timer: {
    color: colors.text,
    fontSize: 40,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  alarm: {
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: spacing.sm,
    padding: spacing.md,
    gap: spacing.md,
  },
  alarmText: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "bold",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
