// Modo brassagem (tarefa 0017): etapas montadas a partir da receita, estado da brassagem e transições.
//
// O cronômetro não conta segundos: guarda o instante em que a etapa começou a correr (epoch ms) e o tempo já
// corrido antes de uma pausa, e calcula o resto pelo relógio. Toda função recebe o instante `now`, então a
// regra de tempo é testada sem relógio real. O tempo corrido fica sempre em [0, duração da etapa]: um relógio
// que volta não dá tempo negativo, e um que salta não passa do fim.
//
// Regras (plano v2):
// - uma rampa por passo de mostura; as adições de mostura aparecem como lista na primeira etapa;
// - fervura: um alarme por minuto de adição (minutos antes do fim). O minuto 0 entra no alarme do fim; o
//   minuto igual ao tempo de fervura toca ao confirmar o início. Adições do mesmo minuto formam um alarme só;
// - etapa de 0 min não tem cronômetro nem alarme: confirmar passa direto para a próxima;
// - depois da fervura, só os lembretes (whirlpool, fermentação e envase), sem cronômetro.
import {
  parseRecipeValue,
  type AdditionStage,
  type Recipe,
  type Timing,
} from "./recipe";

export const BREW_SESSION_FORMAT_VERSION = 1;

const MINUTE_MS = 60_000;

/** Uma adição: lúpulo (massa em kg) ou outro ingrediente (quantidade em texto). */
export type BrewItem =
  | { readonly kind: "hop"; readonly name: string; readonly massKg: number }
  | { readonly kind: "other"; readonly name: string; readonly amount: string };

export type BrewAlarm = {
  /** Estável para a mesma receita: "<etapa>-<alarme>". */
  readonly id: string;
  /** Minutos corridos desde o início da etapa. */
  readonly atMinute: number;
  readonly items: readonly BrewItem[];
  /** Alarme de fim da etapa. */
  readonly isEnd: boolean;
};

export type BrewStep = {
  readonly kind: "mash" | "boil";
  /** Nome do passo de mostura (vazio na fervura). */
  readonly title: string;
  /** Temperatura alvo da rampa. */
  readonly targetC?: number;
  readonly minutes: number;
  /** Adições para marcar ao começar a etapa (mostura, ou todas numa etapa de 0 min). */
  readonly checklist: readonly BrewItem[];
  readonly alarms: readonly BrewAlarm[];
};

export type BrewReminder = {
  readonly stage: Extract<
    AdditionStage,
    "whirlpool" | "fermentation" | "packaging"
  >;
  readonly day?: number;
  readonly item: BrewItem;
};

export type BrewPhase = "waiting" | "running" | "paused";

export type BrewSession = {
  readonly formatVersion: typeof BREW_SESSION_FORMAT_VERSION;
  readonly recipeId: number;
  /** Cópia da receita no início: editar ou excluir a receita não muda a brassagem. */
  readonly recipe: Recipe;
  /** Etapa corrente; igual ao número de etapas quando só faltam os lembretes. */
  readonly stepIndex: number;
  readonly phase: BrewPhase;
  /** Instante em que a etapa voltou a correr (só em "running"). */
  readonly startedAt?: number;
  /** Tempo corrido antes do último "continuar". */
  readonly elapsedMs: number;
  /** Ids dos alarmes já confirmados com "Feito". */
  readonly doneAlarms: readonly string[];
  readonly keepAwake: boolean;
};

type Addition = { readonly timing: Timing; readonly item: BrewItem };

function additions(recipe: Recipe): Addition[] {
  return [
    ...recipe.hops.map((hop) => ({
      timing: hop.timing,
      item: { kind: "hop", name: hop.name, massKg: hop.massKg } as const,
    })),
    ...recipe.others.map((other) => ({
      timing: other.timing,
      item: { kind: "other", name: other.name, amount: other.amount } as const,
    })),
  ];
}

function boilAlarms(
  recipe: Recipe,
  stepIndex: number,
  boilItems: readonly Addition[],
): BrewAlarm[] {
  const byMinute = new Map<number, BrewItem[]>();
  for (const { timing, item } of boilItems) {
    // Minutos antes do fim → minutos corridos. Minuto 0 cai no fim da fervura.
    const minute = Math.min(timing.minute ?? 0, recipe.boilMinutes);
    const at = recipe.boilMinutes - minute;
    byMinute.set(at, [...(byMinute.get(at) ?? []), item]);
  }
  const endItems = byMinute.get(recipe.boilMinutes) ?? [];
  byMinute.delete(recipe.boilMinutes);
  const timed = [...byMinute.entries()]
    .sort(([a], [b]) => a - b)
    .map(([atMinute, items]) => ({ atMinute, items, isEnd: false }));
  return [
    ...timed,
    { atMinute: recipe.boilMinutes, items: endItems, isEnd: true },
  ].map((alarm, index) => ({ ...alarm, id: `${stepIndex}-${index}` }));
}

/** Etapas da brassagem: as rampas de mostura (se houver) e a fervura. */
export function buildBrewSteps(recipe: Recipe): BrewStep[] {
  const all = additions(recipe);
  const mashItems = all
    .filter((a) => a.timing.stage === "mash")
    .map((a) => a.item);
  const boilItems = all.filter((a) => a.timing.stage === "boil");
  const steps: BrewStep[] = recipe.mashSteps.map((step, index) => ({
    kind: "mash",
    title: step.name,
    targetC: step.tempC,
    minutes: step.minutes,
    checklist: [],
    alarms:
      step.minutes > 0
        ? [
            {
              id: `${index}-0`,
              atMinute: step.minutes,
              items: [],
              isEnd: true,
            },
          ]
        : [],
  }));
  const boilIndex = steps.length;
  steps.push(
    recipe.boilMinutes > 0
      ? {
          kind: "boil",
          title: "",
          minutes: recipe.boilMinutes,
          checklist: [],
          alarms: boilAlarms(recipe, boilIndex, boilItems),
        }
      : {
          kind: "boil",
          title: "",
          minutes: 0,
          checklist: boilItems.map((a) => a.item),
          alarms: [],
        },
  );
  const first = steps[0];
  if (first !== undefined && mashItems.length > 0) {
    steps[0] = { ...first, checklist: [...mashItems, ...first.checklist] };
  }
  return steps;
}

/** Lembretes do fim: adições de whirlpool, fermentação e envase, na ordem da receita. */
export function brewReminders(recipe: Recipe): BrewReminder[] {
  const result: BrewReminder[] = [];
  for (const { timing, item } of additions(recipe)) {
    if (
      timing.stage === "whirlpool" ||
      timing.stage === "fermentation" ||
      timing.stage === "packaging"
    ) {
      result.push(
        timing.day === undefined
          ? { stage: timing.stage, item }
          : { stage: timing.stage, day: timing.day, item },
      );
    }
  }
  // Fermentação em ordem de dia; o resto mantém a ordem (sort estável).
  const order = { whirlpool: 0, fermentation: 1, packaging: 2 } as const;
  return result.sort(
    (a, b) => order[a.stage] - order[b.stage] || (a.day ?? 0) - (b.day ?? 0),
  );
}

/** Começa uma brassagem na primeira etapa, esperando a confirmação. */
export function startBrew(
  recipe: Recipe,
  recipeId: number,
  keepAwake: boolean,
): BrewSession {
  return {
    formatVersion: BREW_SESSION_FORMAT_VERSION,
    recipeId,
    recipe,
    stepIndex: 0,
    phase: "waiting",
    elapsedMs: 0,
    doneAlarms: [],
    keepAwake,
  };
}

export function currentStep(session: BrewSession): BrewStep | undefined {
  return buildBrewSteps(session.recipe)[session.stepIndex];
}

/** Só faltam os lembretes. */
export function isBrewFinished(session: BrewSession): boolean {
  return currentStep(session) === undefined;
}

function durationMs(step: BrewStep): number {
  return step.minutes * MINUTE_MS;
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}

/** Tempo corrido da etapa corrente, em [0, duração]. */
export function elapsedMs(session: BrewSession, now: number): number {
  const step = currentStep(session);
  if (step === undefined) return 0;
  const running =
    session.phase === "running" && session.startedAt !== undefined
      ? Math.max(now - session.startedAt, 0)
      : 0;
  return clamp(session.elapsedMs + running, durationMs(step));
}

/** Tempo que falta na etapa corrente, em [0, duração]. */
export function remainingMs(session: BrewSession, now: number): number {
  const step = currentStep(session);
  if (step === undefined) return 0;
  return durationMs(step) - elapsedMs(session, now);
}

/** Passa para a próxima etapa, esperando a confirmação. Os alarmes da etapa deixada contam como feitos. */
function advance(session: BrewSession): BrewSession {
  const step = currentStep(session);
  const ids = step?.alarms.map((alarm) => alarm.id) ?? [];
  const done = [...new Set([...session.doneAlarms, ...ids])];
  const { startedAt: _dropped, ...rest } = session;
  return {
    ...rest,
    stepIndex: session.stepIndex + 1,
    phase: "waiting",
    elapsedMs: 0,
    doneAlarms: done,
  };
}

/** "Temperatura atingida" / "Começou a ferver". Etapa de 0 min passa direto para a próxima. */
export function confirmStepStart(
  session: BrewSession,
  now: number,
): BrewSession {
  const step = currentStep(session);
  if (step === undefined || session.phase !== "waiting") return session;
  if (step.minutes <= 0) return advance(session);
  return { ...session, phase: "running", startedAt: now, elapsedMs: 0 };
}

export function pauseBrew(session: BrewSession, now: number): BrewSession {
  if (session.phase !== "running") return session;
  const { startedAt: _dropped, ...rest } = session;
  return { ...rest, phase: "paused", elapsedMs: elapsedMs(session, now) };
}

export function resumeBrew(session: BrewSession, now: number): BrewSession {
  if (session.phase !== "paused") return session;
  return { ...session, phase: "running", startedAt: now };
}

/** "Pular etapa": os alarmes da etapa contam como feitos. */
export function skipStep(session: BrewSession): BrewSession {
  if (isBrewFinished(session)) return session;
  return advance(session);
}

/** "Feito" num alarme. O "Feito" do alarme de fim passa para a próxima etapa. */
export function confirmAlarm(
  session: BrewSession,
  alarmId: string,
): BrewSession {
  const alarm = currentStep(session)?.alarms.find((a) => a.id === alarmId);
  if (alarm === undefined || session.doneAlarms.includes(alarmId)) {
    return session;
  }
  if (alarm.isEnd) return advance(session);
  return { ...session, doneAlarms: [...session.doneAlarms, alarmId] };
}

/** Alarmes vencidos e ainda não confirmados da etapa corrente (também os que venceram com o app fechado). */
export function dueAlarms(session: BrewSession, now: number): BrewAlarm[] {
  const step = currentStep(session);
  if (step === undefined || session.phase === "waiting") return [];
  const elapsed = elapsedMs(session, now);
  return step.alarms.filter(
    (alarm) =>
      alarm.atMinute * MINUTE_MS <= elapsed &&
      !session.doneAlarms.includes(alarm.id),
  );
}

export type ScheduledBrewAlarm = {
  readonly alarm: BrewAlarm;
  readonly step: BrewStep;
  /** Instante do alarme, em epoch ms. */
  readonly fireAt: number;
};

/** Alarmes a agendar como notificação: só os da etapa corrente, correndo, depois de agora. */
export function futureAlarms(
  session: BrewSession,
  now: number,
): ScheduledBrewAlarm[] {
  const step = currentStep(session);
  if (step === undefined || session.phase !== "running") return [];
  const elapsed = elapsedMs(session, now);
  return step.alarms
    .filter(
      (alarm) =>
        alarm.atMinute * MINUTE_MS > elapsed &&
        !session.doneAlarms.includes(alarm.id),
    )
    .map((alarm) => ({
      alarm,
      step,
      fireAt: now + alarm.atMinute * MINUTE_MS - elapsed,
    }));
}

// ---------------------------------------------------------------------------------------------------
// Leitura do JSON salvo. Diferente da receita, a sessão não é corrigida campo a campo: qualquer campo
// inválido a torna "damaged" (a tela oferece só "Descartar").

export type ParsedBrewSession =
  | { readonly status: "ok"; readonly session: BrewSession }
  | { readonly status: "newer"; readonly version: number }
  | { readonly status: "damaged" };

type Fields = Readonly<Record<string, unknown>>;

function isObject(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

const PHASES: readonly BrewPhase[] = ["waiting", "running", "paused"];

/** Lê a sessão salva. JSON quebrado ou fora do formato → "damaged"; versão futura (dela ou da receita) → "newer". */
export function parseBrewSession(json: string): ParsedBrewSession {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { status: "damaged" };
  }
  if (!isObject(value)) return { status: "damaged" };
  const version = value.formatVersion;
  if (!isCount(version) || version < 1) return { status: "damaged" };
  if (version > BREW_SESSION_FORMAT_VERSION) {
    return { status: "newer", version };
  }
  const parsedRecipe = parseRecipeValue(value.recipe);
  if (parsedRecipe.status !== "ok") return parsedRecipe;
  const recipe = parsedRecipe.recipe;
  const { recipeId, stepIndex, phase, startedAt, elapsedMs, doneAlarms } =
    value;
  const steps = buildBrewSteps(recipe);
  if (
    !isCount(recipeId) ||
    recipeId < 1 ||
    !isCount(stepIndex) ||
    stepIndex > steps.length ||
    typeof phase !== "string" ||
    !(PHASES as readonly string[]).includes(phase) ||
    !isTime(elapsedMs) ||
    typeof value.keepAwake !== "boolean" ||
    !Array.isArray(doneAlarms) ||
    !doneAlarms.every((id) => typeof id === "string")
  ) {
    return { status: "damaged" };
  }
  if (phase === "running" ? !isTime(startedAt) : startedAt !== undefined) {
    return { status: "damaged" };
  }
  const known = new Set(steps.flatMap((s) => s.alarms.map((a) => a.id)));
  const session: BrewSession = {
    formatVersion: BREW_SESSION_FORMAT_VERSION,
    recipeId,
    recipe,
    stepIndex,
    phase: phase as BrewPhase,
    elapsedMs,
    doneAlarms: [...new Set(doneAlarms as string[])].filter((id) =>
      known.has(id),
    ),
    keepAwake: value.keepAwake,
  };
  return {
    status: "ok",
    session:
      phase === "running"
        ? { ...session, startedAt: startedAt as number }
        : session,
  };
}
