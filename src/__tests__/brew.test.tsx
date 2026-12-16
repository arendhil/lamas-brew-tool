// Modo brassagem (tarefas 0017 e 0018), de ponta a ponta, com o app inteiro (as quatro abas): banco em memória, relógio falso (só o Date) e avisos falsos.
// A combinatória de tempo fica em src/brewing/brew-session.test.ts; aqui ficam os fluxos da tela.
import { act, fireEvent, waitFor, within } from "@testing-library/react-native";
import * as notifications from "expo-notifications";
import { router } from "expo-router";
import { screen } from "expo-router/testing-library";
import {
  Alert,
  AppState,
  type AlertButton,
  type AppStateStatus,
} from "react-native";

import {
  confirmStepStart,
  newRecipe,
  startBrew,
  type BrewSession,
  type Recipe,
} from "../brewing";
import { fakeBrewAlerts, type FakeBrewAlerts } from "../brew/fake-brew-alerts";
import { t } from "../i18n";
import { focusedTab, freshDatabase, renderApp } from "../testing/render-app";
import { createActiveBrewStore } from "../storage/active-brew";
import type { Database } from "../storage/database";
import { createRecipeStore } from "../storage/recipes";

// O Jest troca expo-notifications pelo substituto de __mocks__/ (plano v2.2).
const { setLastNotificationResponse, simulateNotificationTap } =
  notifications as unknown as typeof import("../../__mocks__/expo-notifications");

const MIN = 60_000;
const T0 = 1_700_000_000_000;

const appStateListeners = new Set<(state: AppStateStatus) => void>();

/** Relógio falso: só o Date é falseado; os timers continuam reais. */
function setClock(ms: number): void {
  jest.setSystemTime(ms);
}

function hop(name: string, minute: number) {
  return {
    name,
    massKg: 0.03,
    alphaPct: 10,
    form: "pellet" as const,
    timing: { stage: "boil" as const, minute },
  };
}

function sample(overrides: Partial<Recipe> = {}): Recipe {
  return {
    ...newRecipe(),
    name: "Pale Ale",
    boilMinutes: 60,
    mashSteps: [{ name: "Sacarificação", tempC: 67, minutes: 60 }],
    hops: [hop("Magnum", 60), hop("Cascade", 10)],
    ...overrides,
  };
}

/** Receita só de fervura: começa direto na fervura. */
const boilOnly = () => sample({ mashSteps: [] });

async function setup(recipes: Recipe[] = [sample()]) {
  const db = await freshDatabase();
  const store = createRecipeStore(db);
  for (const recipe of recipes) await store.create(recipe);
  return { db, brews: createActiveBrewStore(db) };
}

/** O app inteiro (tarefa 0018), aberto em `initialUrl`, com o banco `db` e os avisos `alerts`. */
async function renderBrew(
  initialUrl: string,
  db: Database,
  alerts: FakeBrewAlerts = fakeBrewAlerts(),
): Promise<FakeBrewAlerts> {
  await renderApp(initialUrl, { db, alerts });
  return alerts;
}

/** Botões só da aba em foco: "Começar brassagem" existe na receita e na aba Brassagem. */
const button = (text: string) =>
  within(focusedTab()).getByRole("button", { name: text });

async function press(text: string): Promise<void> {
  await fireEvent.press(
    await waitFor(() =>
      within(focusedTab()).getByRole("button", { name: text }),
    ),
  );
}

/** Aperta o botão `text` do último Alert mostrado (um botão sem `onPress`, como Cancelar, só fecha). */
async function pressAlert(text: string): Promise<void> {
  const calls = jest.mocked(Alert.alert).mock.calls;
  const buttons = (calls.at(-1)?.[2] ?? []) as AlertButton[];
  const target = buttons.find((b) => b.text === text);
  if (target === undefined) throw new Error(`botão ${text} ausente`);
  await act(async () => {
    target.onPress?.();
  });
}

/** O app volta ao primeiro plano depois de `ms`. */
async function comeBackAfter(ms: number): Promise<void> {
  setClock(Date.now() + ms);
  await act(async () => {
    for (const listener of [...appStateListeners]) listener("active");
  });
}

const doneLabel = (text: string) => t("brew.doneLabel", { text });

beforeEach(() => {
  jest.useFakeTimers({
    now: T0,
    doNotFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "setImmediate",
      "clearImmediate",
      "nextTick",
      "queueMicrotask",
      "hrtime",
      "performance",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "requestIdleCallback",
      "cancelIdleCallback",
    ],
  });
  appStateListeners.clear();
  jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  jest.spyOn(AppState, "addEventListener").mockImplementation((type, fn) => {
    const listener = fn as (state: AppStateStatus) => void;
    if (type === "change") appStateListeners.add(listener);
    return { remove: () => appStateListeners.delete(listener) } as ReturnType<
      typeof AppState.addEventListener
    >;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("começar", () => {
  it("pela receita: preparo, permissão pedida e a primeira etapa esperando a confirmação", async () => {
    const { db, brews } = await setup();
    const alerts = await renderBrew("/recipes/1", db);

    await press(t("recipe.startBrew"));
    await waitFor(() => expect(screen).toHavePathname("/brew"));
    expect(await screen.findByText(t("brew.setup.intro"))).toBeTruthy();
    // Abrir o preparo não começa nada.
    expect(await brews.get()).toBeUndefined();

    await press(t("brew.start"));
    expect(
      await screen.findByText(
        t("brew.stepMash", { number: 1, total: 1, name: "Sacarificação" }),
      ),
    ).toBeTruthy();
    expect(screen.getByText(t("brew.heatTo", { temp: "67,0" }))).toBeTruthy();
    expect(alerts.notification).toBe("granted");
    expect((await brews.get())?.status).toBe("ok");
    expect(alerts.scheduled).toEqual([]);
  });

  it("com as notificações negadas, começa do mesmo jeito e mostra o aviso", async () => {
    const { db } = await setup();
    await renderBrew(
      "/brew?recipeId=1",
      db,
      fakeBrewAlerts({ notificationAnswer: "denied", exactAlarm: "denied" }),
    );
    expect(await screen.findByText(t("brew.setup.exactAlarm"))).toBeTruthy();
    await press(t("brew.start"));
    expect(await screen.findByText(t("brew.notificationsDenied"))).toBeTruthy();
    expect(screen.getByText(t("brew.exactAlarmDenied"))).toBeTruthy();
    expect(button(t("brew.tempReached"))).toBeTruthy();
  });

  it("o alarme exato negado pode ser pedido no preparo", async () => {
    const { db } = await setup();
    const alerts = await renderBrew(
      "/brew?recipeId=1",
      db,
      fakeBrewAlerts({ exactAlarm: "denied", exactAlarmAnswer: "granted" }),
    );
    await press(t("brew.setup.allowExactAlarm"));
    await waitFor(() =>
      expect(screen.queryByText(t("brew.setup.exactAlarm"))).toBeNull(),
    );
    expect(alerts.exactAlarm).toBe("granted");
  });

  it("um link com recipeId não começa nada sozinho", async () => {
    const { db, brews } = await setup();
    await renderBrew("/brew?recipeId=1", db);
    expect(await screen.findByText(t("brew.start"))).toBeTruthy();
    expect(await brews.get()).toBeUndefined();
  });

  it("sem brassagem nem receita, avisa que não há brassagem", async () => {
    const { db } = await setup();
    await renderBrew("/brew", db);
    expect(await screen.findByText(t("brew.none"))).toBeTruthy();
  });

  it("com outra brassagem ativa, mostra a ativa e o aviso, sem preparo", async () => {
    const { db, brews } = await setup([sample(), sample({ name: "Stout" })]);
    await brews.start(startBrew(sample(), 1, false));
    await renderBrew("/brew?recipeId=2", db);
    expect(await screen.findByText(t("brew.otherActive"))).toBeTruthy();
    expect(screen.getByText("Pale Ale")).toBeTruthy();
    expect(screen.queryByText(t("brew.start"))).toBeNull();
  });

  it("uma brassagem que começou enquanto o preparo estava aberto não é sobrescrita", async () => {
    const { db, brews } = await setup([sample(), sample({ name: "Stout" })]);
    await renderBrew("/brew?recipeId=2", db);
    await screen.findByText(t("brew.start"));
    await brews.start(startBrew(sample(), 1, false));
    await press(t("brew.start"));
    expect(await screen.findByText(t("brew.otherActive"))).toBeTruthy();
    const active = await brews.get();
    expect(active?.status === "ok" && active.session.recipe.name).toBe(
      "Pale Ale",
    );
  });
});

describe("andamento", () => {
  it("confirmar a temperatura liga o cronômetro e agenda o fim da rampa", async () => {
    const { db, brews } = await setup();
    await brews.start(startBrew(sample(), 1, false));
    const alerts = await renderBrew("/brew", db);

    await press(t("brew.tempReached"));
    expect(
      await screen.findByText(t("brew.remaining", { time: "60:00" })),
    ).toBeTruthy();
    expect(alerts.scheduled).toEqual([
      {
        id: "0-0",
        fireAt: T0 + 60 * MIN,
        title: t("brew.notification.title"),
        body: t("brew.notification.body", {
          stage: t("recipe.stage.mash"),
          text: t("brew.alarm.mashEnd", { number: 1 }),
        }),
      },
    ]);
  });

  it('o alarme vencido toca até o "Feito"; a notificação não leva o nome da receita', async () => {
    const { db, brews } = await setup([boilOnly()]);
    await brews.start(startBrew(boilOnly(), 1, false));
    const alerts = await renderBrew("/brew", db);

    await press(t("brew.boilStarted"));
    const magnum = t("brew.alarm.add", {
      items: t("brew.item.hop", { name: "Magnum", mass: "30" }),
    });
    expect(await screen.findByText(magnum)).toBeTruthy();
    await waitFor(() => expect(alerts.soundPlaying).toBe(true));
    expect(alerts.scheduled.map((n) => [n.id, n.fireAt])).toEqual([
      ["0-1", T0 + 50 * MIN],
      ["0-2", T0 + 60 * MIN],
    ]);
    expect(alerts.scheduled[0]?.body).toBe(
      t("brew.notification.body", {
        stage: t("recipe.stage.boil"),
        text: t("brew.alarm.add", {
          items: t("brew.item.hop", { name: "Cascade", mass: "30" }),
        }),
      }),
    );
    expect(alerts.scheduled.some((n) => n.body.includes("Pale Ale"))).toBe(
      false,
    );

    await fireEvent.press(button(doneLabel(magnum)));
    await waitFor(() => expect(screen.queryByText(magnum)).toBeNull());
    expect(alerts.soundPlaying).toBe(false);
  });

  it("pausar cancela os alarmes e continuar agenda de novo, sem contar a pausa", async () => {
    const { db, brews } = await setup();
    await brews.start(confirmStepStart(startBrew(sample(), 1, false), T0));
    const alerts = await renderBrew("/brew", db);

    setClock(T0 + 10 * MIN);
    await press(t("brew.pause"));
    expect(await screen.findByText(t("brew.paused"))).toBeTruthy();
    expect(alerts.scheduled).toEqual([]);

    setClock(T0 + 40 * MIN);
    await press(t("brew.resume"));
    await waitFor(() =>
      expect(alerts.scheduled.map((n) => n.fireAt)).toEqual([T0 + 90 * MIN]),
    );
    expect(
      await screen.findByText(t("brew.remaining", { time: "50:00" })),
    ).toBeTruthy();
  });

  it("pular a etapa pede confirmação e vai para a fervura", async () => {
    const { db, brews } = await setup();
    await brews.start(confirmStepStart(startBrew(sample(), 1, false), T0));
    await renderBrew("/brew", db);

    await press(t("brew.skip"));
    await pressAlert(t("brew.cancel"));
    expect(screen.getByText(t("brew.pause"))).toBeTruthy();

    await press(t("brew.skip"));
    await pressAlert(t("brew.skip"));
    expect(await screen.findByText(t("brew.stepBoil"))).toBeTruthy();
    expect(screen.getByText(t("brew.bringToBoil"))).toBeTruthy();
  });

  it('o "Feito" do fim da fervura leva aos lembretes', async () => {
    const recipe = sample({
      mashSteps: [],
      hops: [{ ...hop("Citra", 0), timing: { stage: "whirlpool" as const } }],
    });
    const { db, brews } = await setup([recipe]);
    await brews.start(confirmStepStart(startBrew(recipe, 1, false), T0));
    setClock(T0 + 60 * MIN);
    const alerts = await renderBrew("/brew", db);

    const end = t("brew.alarm.boilEnd");
    await fireEvent.press(
      await screen.findByRole("button", { name: doneLabel(end) }),
    );
    expect(await screen.findByText(t("brew.finished"))).toBeTruthy();
    expect(
      screen.getByText(
        t("brew.reminder", {
          stage: t("recipe.stage.whirlpool"),
          item: t("brew.item.hop", { name: "Citra", mass: "30" }),
        }),
      ),
    ).toBeTruthy();
    expect(alerts.soundPlaying).toBe(false);
    expect(alerts.scheduled).toEqual([]);
  });
});

describe("reabrir e voltar ao primeiro plano", () => {
  it("reabrir retoma, toca o alarme vencido com o app fechado e reagenda o resto", async () => {
    const { db, brews } = await setup([boilOnly()]);
    const running: BrewSession = {
      ...confirmStepStart(startBrew(boilOnly(), 1, false), T0),
      doneAlarms: ["0-0"],
    };
    await brews.start(running);
    setClock(T0 + 55 * MIN);
    const alerts = await renderBrew("/brew", db);

    const cascade = t("brew.alarm.add", {
      items: t("brew.item.hop", { name: "Cascade", mass: "30" }),
    });
    expect(await screen.findByText(cascade)).toBeTruthy();
    expect(
      screen.getByText(t("brew.remaining", { time: "05:00" })),
    ).toBeTruthy();
    await waitFor(() => expect(alerts.soundPlaying).toBe(true));
    expect(alerts.scheduled.map((n) => [n.id, n.fireAt])).toEqual([
      ["0-2", T0 + 60 * MIN],
    ]);
  });

  it("uma falha ao agendar é consertada quando o app volta ao primeiro plano", async () => {
    const { db, brews } = await setup();
    await brews.start(startBrew(sample(), 1, false));
    const alerts = fakeBrewAlerts();
    await renderBrew("/brew", db, alerts);

    alerts.failNextSyncs = 1;
    await press(t("brew.tempReached"));
    expect(
      await screen.findByText(t("brew.remaining", { time: "60:00" })),
    ).toBeTruthy();
    expect(alerts.scheduled).toEqual([]);
    // O estado foi gravado antes de agendar.
    const saved = await brews.get();
    expect(saved?.status === "ok" && saved.session.phase).toBe("running");

    await comeBackAfter(MIN);
    await waitFor(() =>
      expect(alerts.scheduled.map((n) => n.fireAt)).toEqual([T0 + 60 * MIN]),
    );
  });

  it("voltar ao primeiro plano recalcula o restante e mostra o alarme vencido", async () => {
    const { db, brews } = await setup();
    await brews.start(confirmStepStart(startBrew(sample(), 1, false), T0));
    const alerts = await renderBrew("/brew", db);
    expect(
      await screen.findByText(t("brew.remaining", { time: "60:00" })),
    ).toBeTruthy();

    await comeBackAfter(61 * MIN);
    const end = t("brew.alarm.mashEnd", { number: 1 });
    expect(await screen.findByText(end)).toBeTruthy();
    expect(
      screen.getByText(t("brew.remaining", { time: "00:00" })),
    ).toBeTruthy();
    await waitFor(() => expect(alerts.soundPlaying).toBe(true));
  });

  it("o toque numa notificação abre a tela da brassagem", async () => {
    const { db, brews } = await setup();
    await brews.start(startBrew(sample(), 1, false));
    await renderBrew("/", db);
    expect(screen).toHavePathname("/");

    await act(async () => {
      simulateNotificationTap();
    });
    await waitFor(() => expect(screen).toHavePathname("/brew"));
    expect(await screen.findByText(t("brew.tempReached"))).toBeTruthy();
  });

  it("a lista de receitas mostra a brassagem em andamento", async () => {
    const { db, brews } = await setup();
    await brews.start(startBrew(sample(), 1, false));
    await renderBrew("/recipes", db);
    await fireEvent.press(
      await screen.findByText(t("recipes.activeBrew", { name: "Pale Ale" })),
    );
    await waitFor(() => expect(screen).toHavePathname("/brew"));
  });
});

describe("na aba Brassagem (tarefa 0018)", () => {
  it("a tela da brassagem já está montada com o app na aba Calculadoras, com a tela ligada", async () => {
    const { db, brews } = await setup();
    await brews.start(startBrew(sample(), 1, true));
    await renderBrew("/", db);
    expect(screen).toHavePathname("/");
    expect(await screen.findByTestId("keep-awake")).toBeTruthy();
    expect(screen.getByText(t("brew.tempReached"))).toBeTruthy();
  });

  it("começar pela receita duas vezes, por receitas diferentes, deixa uma tela de brassagem só", async () => {
    const { db } = await setup([sample(), sample({ name: "Stout" })]);
    await renderBrew("/recipes/1", db);
    await press(t("recipe.startBrew"));
    await waitFor(() => expect(screen).toHavePathname("/brew"));

    await act(async () => router.navigate("/recipes/2"));
    await press(t("recipe.startBrew"));
    await waitFor(() => expect(screen).toHavePathname("/brew"));
    expect(await screen.findAllByText(t("brew.setup.intro"))).toHaveLength(1);
    // O preparo é o da segunda receita.
    expect(within(focusedTab()).getByText("Stout")).toBeTruthy();
  });

  it("encerrar e voltar ao primeiro plano mostra que não há brassagem, sem reabrir o preparo", async () => {
    const { db } = await setup();
    await renderBrew("/brew?recipeId=1", db);
    await press(t("brew.start"));
    await press(t("brew.end"));
    await pressAlert(t("brew.end"));
    expect(await screen.findByText(t("brew.none"))).toBeTruthy();

    await comeBackAfter(MIN);
    expect(await screen.findByText(t("brew.none"))).toBeTruthy();
    expect(screen.queryByText(t("brew.setup.intro"))).toBeNull();
  });

  it("um alarme que vence em outra aba toca e leva o app para a aba Brassagem, uma vez por alarme", async () => {
    const recipe = sample({ mashSteps: [], hops: [hop("Cascade", 10)] });
    const { db, brews } = await setup([recipe]);
    await brews.start(confirmStepStart(startBrew(recipe, 1, false), T0));
    const alerts = await renderBrew("/", db);
    await screen.findByText(t("brew.end"));
    expect(screen).toHavePathname("/");
    expect(alerts.soundPlaying).toBe(false);

    await comeBackAfter(51 * MIN);
    await waitFor(() => expect(screen).toHavePathname("/brew"));
    expect(alerts.soundPlaying).toBe(true);

    // Saindo da aba com o alarme tocando, o app não puxa de volta.
    await act(async () => router.navigate("/"));
    await comeBackAfter(MIN);
    expect(screen).toHavePathname("/");
    expect(alerts.soundPlaying).toBe(true);
  });

  it("o toque numa notificação que abriu o app (partida a frio) abre a aba Brassagem", async () => {
    const { db, brews } = await setup();
    await brews.start(startBrew(sample(), 1, false));
    setLastNotificationResponse({});
    await renderBrew("/", db);
    await waitFor(() => expect(screen).toHavePathname("/brew"));
    expect(await screen.findByText(t("brew.tempReached"))).toBeTruthy();
  });
});

describe("tela ligada", () => {
  it("escolhida no preparo, liga; desligada no interruptor, solta", async () => {
    const { db } = await setup();
    await renderBrew("/brew?recipeId=1", db);
    await fireEvent(
      await screen.findByLabelText(t("brew.keepAwake")),
      "valueChange",
      true,
    );
    await press(t("brew.start"));
    expect(await screen.findByTestId("keep-awake")).toBeTruthy();

    await fireEvent(
      screen.getByLabelText(t("brew.keepAwake")),
      "valueChange",
      false,
    );
    await waitFor(() => expect(screen.queryByTestId("keep-awake")).toBeNull());
  });

  it("sem a escolha, não liga", async () => {
    const { db } = await setup();
    await renderBrew("/brew?recipeId=1", db);
    await press(t("brew.start"));
    await screen.findByText(t("brew.tempReached"));
    expect(screen.queryByTestId("keep-awake")).toBeNull();
  });
});

describe("encerrar e descartar", () => {
  it("encerrar pede confirmação, apaga a brassagem e cancela os alarmes", async () => {
    const { db, brews } = await setup();
    await brews.start(confirmStepStart(startBrew(sample(), 1, true), T0));
    const alerts = await renderBrew("/brew", db);
    await screen.findByTestId("keep-awake");

    await press(t("brew.end"));
    await pressAlert(t("brew.cancel"));
    expect((await brews.get())?.status).toBe("ok");

    await press(t("brew.end"));
    await pressAlert(t("brew.end"));
    expect(await screen.findByText(t("brew.none"))).toBeTruthy();
    expect(await brews.get()).toBeUndefined();
    expect(alerts.scheduled).toEqual([]);
    expect(screen.queryByTestId("keep-awake")).toBeNull();
  });

  it.each([
    ["danificada", "{", "brew.damaged"],
    [
      "de versão mais nova",
      JSON.stringify({ formatVersion: 99 }),
      "brew.newer",
    ],
  ] as const)(
    "sessão %s só pode ser descartada, com confirmação",
    async (_name, data, key) => {
      const { db, brews } = await setup();
      await db.run(
        "INSERT INTO app_state (key, updated_at, data) VALUES ('active_brew', 1, ?)",
        [data],
      );
      await renderBrew("/brew?recipeId=1", db);
      expect(await screen.findByText(t(key))).toBeTruthy();
      expect(screen.queryByText(t("brew.start"))).toBeNull();

      await press(t("brew.discard"));
      await pressAlert(t("brew.cancel"));
      expect(await brews.get()).toBeDefined();

      await press(t("brew.discard"));
      await pressAlert(t("brew.discard"));
      expect(await screen.findByText(t("brew.none"))).toBeTruthy();
      expect(await brews.get()).toBeUndefined();
    },
  );

  it("a lista de receitas não trava com uma sessão danificada", async () => {
    const { db } = await setup();
    await db.run(
      "INSERT INTO app_state (key, updated_at, data) VALUES ('active_brew', 1, '{')",
    );
    await renderBrew("/recipes", db);
    expect(
      await screen.findByText(t("recipes.activeBrewUnreadable")),
    ).toBeTruthy();
    expect(screen.getByText("Pale Ale")).toBeTruthy();
  });
});
