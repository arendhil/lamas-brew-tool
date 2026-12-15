/** @jest-environment node */
import {
  brewReminders,
  buildBrewSteps,
  confirmAlarm,
  confirmStepStart,
  currentStep,
  dueAlarms,
  elapsedMs,
  futureAlarms,
  isBrewFinished,
  parseBrewSession,
  pauseBrew,
  remainingMs,
  resumeBrew,
  skipStep,
  startBrew,
  type BrewSession,
} from "./brew-session";
import { RECIPE_FORMAT_VERSION, newRecipe, type Recipe } from "./recipe";

const MIN = 60_000;
const T0 = 1_700_000_000_000;

function hop(name: string, minute: number, massKg = 0.03) {
  return {
    name,
    massKg,
    alphaPct: 10,
    form: "pellet" as const,
    timing: { stage: "boil" as const, minute },
  };
}

function recipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    ...newRecipe(),
    name: "Pale Ale",
    boilMinutes: 60,
    mashSteps: [
      { name: "Sacarificação", tempC: 67, minutes: 60 },
      { name: "Mash out", tempC: 76, minutes: 10 },
    ],
    hops: [hop("Magnum", 60), hop("Cascade", 10), hop("Citra", 0)],
    ...overrides,
  };
}

/** Sessão já na fervura, correndo desde `T0`. */
function boiling(r: Recipe = recipe({ mashSteps: [] })): BrewSession {
  return confirmStepStart(startBrew(r, 1, false), T0);
}

describe("buildBrewSteps", () => {
  it("monta uma rampa por passo de mostura e a fervura no fim", () => {
    const steps = buildBrewSteps(recipe());
    expect(steps.map((s) => [s.kind, s.title, s.targetC, s.minutes])).toEqual([
      ["mash", "Sacarificação", 67, 60],
      ["mash", "Mash out", 76, 10],
      ["boil", "", undefined, 60],
    ]);
    expect(steps[0]?.alarms).toEqual([
      { id: "0-0", atMinute: 60, items: [], isEnd: true },
    ]);
  });

  it("receita sem rampas começa na fervura", () => {
    const steps = buildBrewSteps(recipe({ mashSteps: [] }));
    expect(steps).toHaveLength(1);
    expect(steps[0]?.kind).toBe("boil");
  });

  it("na fervura, minuto igual ao tempo toca no início e minuto 0 entra no fim", () => {
    const boil = buildBrewSteps(recipe({ mashSteps: [] }))[0];
    expect(boil?.alarms.map((a) => [a.id, a.atMinute, a.isEnd])).toEqual([
      ["0-0", 0, false],
      ["0-1", 50, false],
      ["0-2", 60, true],
    ]);
    expect(boil?.alarms[0]?.items).toEqual([
      { kind: "hop", name: "Magnum", massKg: 0.03 },
    ]);
    expect(boil?.alarms[2]?.items).toEqual([
      { kind: "hop", name: "Citra", massKg: 0.03 },
    ]);
  });

  it("junta as adições do mesmo minuto num alarme só, lúpulos e outros", () => {
    const boil = buildBrewSteps(
      recipe({
        mashSteps: [],
        hops: [hop("Cascade", 15), hop("Centennial", 15)],
        others: [
          {
            name: "Whirlfloc",
            amount: "1 pastilha",
            timing: { stage: "boil", minute: 15 },
          },
        ],
      }),
    )[0];
    expect(boil?.alarms).toHaveLength(2);
    expect(boil?.alarms[0]?.atMinute).toBe(45);
    expect(boil?.alarms[0]?.items.map((i) => i.name)).toEqual([
      "Cascade",
      "Centennial",
      "Whirlfloc",
    ]);
  });

  it("aceita minutos fracionários", () => {
    const boil = buildBrewSteps(
      recipe({ mashSteps: [], hops: [hop("Cascade", 7.5)] }),
    )[0];
    expect(boil?.alarms[0]?.atMinute).toBe(52.5);
  });

  it("rampa de 0 min não tem alarme", () => {
    const steps = buildBrewSteps(
      recipe({ mashSteps: [{ name: "Rest", tempC: 50, minutes: 0 }] }),
    );
    expect(steps[0]?.alarms).toEqual([]);
  });

  it("fervura de 0 min não tem alarme e lista as adições para marcar", () => {
    const steps = buildBrewSteps(
      recipe({ mashSteps: [], boilMinutes: 0, hops: [hop("Citra", 0)] }),
    );
    expect(steps[0]?.alarms).toEqual([]);
    expect(steps[0]?.checklist.map((i) => i.name)).toEqual(["Citra"]);
  });

  it("as adições de mostura aparecem na primeira etapa", () => {
    const steps = buildBrewSteps(
      recipe({
        others: [
          {
            name: "Gesso",
            amount: "5 g",
            timing: { stage: "mash" },
          },
        ],
      }),
    );
    expect(steps[0]?.checklist).toEqual([
      { kind: "other", name: "Gesso", amount: "5 g" },
    ]);
    expect(steps[1]?.checklist).toEqual([]);
  });
});

describe("brewReminders", () => {
  it("lista whirlpool, fermentação por dia e envase, sem as de mostura e fervura", () => {
    const r = recipe({
      hops: [
        hop("Magnum", 60),
        {
          ...hop("Citra", 0),
          timing: { stage: "fermentation", day: 5 },
        },
        { ...hop("Mosaic", 0), timing: { stage: "whirlpool" } },
        {
          ...hop("Galaxy", 0),
          timing: { stage: "fermentation", day: 2 },
        },
      ],
      others: [
        {
          name: "Açúcar",
          amount: "120 g",
          timing: { stage: "packaging" },
        },
      ],
    });
    expect(brewReminders(r).map((x) => [x.stage, x.day, x.item.name])).toEqual([
      ["whirlpool", undefined, "Mosaic"],
      ["fermentation", 2, "Galaxy"],
      ["fermentation", 5, "Citra"],
      ["packaging", undefined, "Açúcar"],
    ]);
  });
});

describe("cronômetro", () => {
  it("espera a confirmação antes de correr", () => {
    const s = startBrew(recipe(), 1, true);
    expect(s.phase).toBe("waiting");
    expect(elapsedMs(s, T0 + 10 * MIN)).toBe(0);
    expect(remainingMs(s, T0)).toBe(60 * MIN);
    expect(futureAlarms(s, T0)).toEqual([]);
  });

  it("calcula o restante pelo relógio", () => {
    const s = confirmStepStart(startBrew(recipe(), 1, false), T0);
    expect(remainingMs(s, T0 + 15 * MIN + 30_000)).toBe(44 * MIN + 30_000);
  });

  it("relógio que volta não dá tempo negativo, e o que salta não passa do fim", () => {
    const s = confirmStepStart(startBrew(recipe(), 1, false), T0);
    expect(elapsedMs(s, T0 - 5 * MIN)).toBe(0);
    expect(remainingMs(s, T0 - 5 * MIN)).toBe(60 * MIN);
    expect(elapsedMs(s, T0 + 999 * MIN)).toBe(60 * MIN);
    expect(remainingMs(s, T0 + 999 * MIN)).toBe(0);
  });

  it("o tempo de pausa não conta", () => {
    let s = confirmStepStart(startBrew(recipe(), 1, false), T0);
    s = pauseBrew(s, T0 + 10 * MIN);
    expect(s.phase).toBe("paused");
    expect(elapsedMs(s, T0 + 40 * MIN)).toBe(10 * MIN);
    expect(futureAlarms(s, T0 + 40 * MIN)).toEqual([]);
    s = resumeBrew(s, T0 + 40 * MIN);
    expect(elapsedMs(s, T0 + 45 * MIN)).toBe(15 * MIN);
    expect(futureAlarms(s, T0 + 45 * MIN)[0]?.fireAt).toBe(T0 + 90 * MIN);
  });

  it("pausar e continuar fora do estado certo não muda nada", () => {
    const waiting = startBrew(recipe(), 1, false);
    expect(pauseBrew(waiting, T0)).toBe(waiting);
    expect(resumeBrew(waiting, T0)).toBe(waiting);
    const running = confirmStepStart(waiting, T0);
    expect(resumeBrew(running, T0)).toBe(running);
    expect(confirmStepStart(running, T0 + MIN)).toBe(running);
  });

  it("confirmar uma rampa de 0 min passa direto para a próxima", () => {
    const s = confirmStepStart(
      startBrew(
        recipe({ mashSteps: [{ name: "Rest", tempC: 50, minutes: 0 }] }),
        1,
        false,
      ),
      T0,
    );
    expect(s.stepIndex).toBe(1);
    expect(s.phase).toBe("waiting");
    expect(currentStep(s)?.kind).toBe("boil");
  });
});

describe("alarmes", () => {
  it("o alarme do minuto igual à fervura vence ao confirmar", () => {
    const s = boiling();
    expect(dueAlarms(s, T0).map((a) => a.id)).toEqual(["0-0"]);
    expect(futureAlarms(s, T0).map((a) => [a.alarm.id, a.fireAt])).toEqual([
      ["0-1", T0 + 50 * MIN],
      ["0-2", T0 + 60 * MIN],
    ]);
  });

  it("confirmados não tocam de novo nem são agendados", () => {
    let s = boiling();
    s = confirmAlarm(s, "0-0");
    expect(dueAlarms(s, T0 + 51 * MIN).map((a) => a.id)).toEqual(["0-1"]);
    s = confirmAlarm(s, "0-1");
    expect(dueAlarms(s, T0 + 51 * MIN)).toEqual([]);
    expect(futureAlarms(s, T0 + 51 * MIN).map((a) => a.alarm.id)).toEqual([
      "0-2",
    ]);
    // Confirmar de novo, ou um id desconhecido, não muda nada.
    expect(confirmAlarm(s, "0-1")).toBe(s);
    expect(confirmAlarm(s, "9-9")).toBe(s);
  });

  it("vencidos com o app fechado aparecem todos juntos ao reabrir", () => {
    const s = confirmAlarm(boiling(), "0-0");
    expect(dueAlarms(s, T0 + 2 * 60 * MIN).map((a) => a.id)).toEqual([
      "0-1",
      "0-2",
    ]);
    expect(futureAlarms(s, T0 + 2 * 60 * MIN)).toEqual([]);
  });

  it('o "Feito" do fim passa para a próxima etapa e dá os outros por feitos', () => {
    let s = confirmStepStart(startBrew(recipe(), 1, false), T0);
    expect(dueAlarms(s, T0 + 60 * MIN).map((a) => a.id)).toEqual(["0-0"]);
    s = confirmAlarm(s, "0-0");
    expect(s.stepIndex).toBe(1);
    expect(s.phase).toBe("waiting");
    expect(s.startedAt).toBeUndefined();
    expect(dueAlarms(s, T0 + 60 * MIN)).toEqual([]);
  });

  it("pular dá os alarmes da etapa por feitos", () => {
    let s = boiling();
    s = skipStep(s);
    expect(s.doneAlarms).toEqual(["0-0", "0-1", "0-2"]);
    expect(isBrewFinished(s)).toBe(true);
    expect(dueAlarms(s, T0 + 999 * MIN)).toEqual([]);
    expect(futureAlarms(s, T0)).toEqual([]);
    expect(skipStep(s)).toBe(s);
  });

  it("alarmes futuros só da etapa corrente", () => {
    const s = confirmStepStart(startBrew(recipe(), 1, false), T0);
    expect(futureAlarms(s, T0).map((a) => a.alarm.id)).toEqual(["0-0"]);
    expect(futureAlarms(s, T0)[0]?.step.kind).toBe("mash");
  });
});

describe("parseBrewSession", () => {
  const ok = () => confirmAlarm(boiling(), "0-0");

  it("lê a sessão gravada", () => {
    const s = ok();
    expect(parseBrewSession(JSON.stringify(s))).toEqual({
      status: "ok",
      session: s,
    });
  });

  it("lê uma sessão pausada ou esperando, sem instante de início", () => {
    const paused = pauseBrew(ok(), T0 + MIN);
    expect(parseBrewSession(JSON.stringify(paused))).toEqual({
      status: "ok",
      session: paused,
    });
  });

  it("descarta ids de alarme desconhecidos ou repetidos", () => {
    const json = JSON.stringify({ ...ok(), doneAlarms: ["0-0", "0-0", "x"] });
    const parsed = parseBrewSession(json);
    expect(parsed.status === "ok" && parsed.session.doneAlarms).toEqual([
      "0-0",
    ]);
  });

  it("versão mais nova da sessão ou da receita → newer", () => {
    expect(
      parseBrewSession(JSON.stringify({ ...ok(), formatVersion: 2 })),
    ).toEqual({ status: "newer", version: 2 });
    expect(
      parseBrewSession(
        JSON.stringify({
          ...ok(),
          recipe: { ...ok().recipe, formatVersion: RECIPE_FORMAT_VERSION + 1 },
        }),
      ),
    ).toEqual({ status: "newer", version: RECIPE_FORMAT_VERSION + 1 });
  });

  it.each<[string, unknown]>([
    ["JSON quebrado", "{"],
    ["não é objeto", "[]"],
    ["sem versão", { ...ok(), formatVersion: undefined }],
    ["receita danificada", { ...ok(), recipe: { formatVersion: 1 } }],
    ["etapa além do fim", { ...ok(), stepIndex: 5 }],
    ["etapa negativa", { ...ok(), stepIndex: -1 }],
    ["fase desconhecida", { ...ok(), phase: "boiling" }],
    ["correndo sem início", { ...ok(), startedAt: undefined }],
    ["esperando com início", { ...ok(), phase: "waiting" }],
    ["tempo negativo", { ...ok(), elapsedMs: -1 }],
    ["tela ligada não booleana", { ...ok(), keepAwake: "sim" }],
    ["alarmes não texto", { ...ok(), doneAlarms: [1] }],
    ["receita sem id", { ...ok(), recipeId: 0 }],
  ])("%s → damaged", (_name, value) => {
    const json = typeof value === "string" ? value : JSON.stringify(value);
    expect(parseBrewSession(json)).toEqual({ status: "damaged" });
  });
});
