# 0017 — Modo brassagem

- **Status:** fechada
- **Aberta em:** 2026-12-14

## 1. Contexto
Fatia 3 da Fase 2 (`docs/escopo.md`). A pessoa abre uma receita salva (0016) e acompanha o dia de brassagem
pelo app: cada etapa começa quando ela confirma, o cronômetro corre pelo relógio, e um alarme avisa o fim de
cada etapa e cada adição. A brassagem dura horas e a pessoa fica longe do celular, então:
- o aviso tem de chegar com o app em segundo plano ou fechado;
- com o app aberto, o alarme toca até a pessoa tocar em "Feito";
- a tela pode ficar ligada, com a concordância da pessoa, para ela ler os avisos de longe.

Requisitos decididos na 0015 (`docs/backlog.md`, 2026-12-14):
- a etapa só começa quando a pessoa confirma ("temperatura atingida", "começou a ferver");
- com o app aberto, som contínuo até "Feito" (`expo-audio` e um som próprio, nada do legado);
- em segundo plano, notificação local agendada (`expo-notifications`), que toca uma vez;
- tela ligada (`expo-keep-awake`) com a concordância da pessoa ao iniciar.

## 2. Discussão

### Decisões do usuário (2026-12-14)
| Pergunta | Resposta |
|---|---|
| Etapas acompanhadas | Primeira resposta: mostura, fervura, whirlpool e resfriamento. Revista antes da validação da v1: **só mostura e fervura** no cronômetro; whirlpool e resfriamento ficam para depois. |
| Alarme exato no Android 14+ | **Pedir a permissão** ao iniciar, explicando; se negada, seguir com o aviso aproximado e dizer isso na tela. |
| Som do alarme | **O usuário fornece o arquivo**, com licença de uso. |
| Abas | **Numa tarefa própria (0018).** A brassagem começa pela tela da receita. |

### O que a documentação do Expo SDK 58 diz (consultada em 2026-12-14)
Fontes: [expo-notifications](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/),
[expo-keep-awake](https://docs.expo.dev/versions/v58.0.0/sdk/keep-awake/),
[expo-audio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/).
- **Notificações locais** funcionam no Expo Go; o que saiu do Expo Go no Android foi o push remoto, que não
  usamos. Gatilho por data (`date`), cancelamento por id (`cancelScheduledNotificationAsync`).
- **Android 8+:** toda notificação precisa de um canal, e o som e a importância ficam no canal, que não muda
  depois de criado. O pedido de permissão de notificação do Android 13+ só aparece depois de criar um canal.
- **Alarme exato:** do Android 12 em diante o horário exato exige `SCHEDULE_EXACT_ALARM`; no Android 14+ ela
  vem negada para apps recém-instalados. O módulo tem `getExactAlarmPermissionsAsync` e
  `requestExactAlarmPermissionsAsync`. Sem ela, o aviso pode atrasar. (`USE_EXACT_ALARM` é restrita pela
  Google Play a apps de alarme e calendário; não usamos.)
- **Som da notificação:** um `.wav` listado no plugin; só vale num build nativo, não no Expo Go. O som da
  notificação respeita o modo silencioso e o "não perturbe".
- **Notificação com o app aberto:** `setNotificationHandler` decide se mostra e se toca. Com o app aberto o
  alarme é o nosso som em repetição, então a notificação aparece sem som.
- **Tela ligada:** `activateKeepAwakeAsync` / `deactivateKeepAwake`, sem permissão do sistema. Está no Expo Go.
- **Som com o app aberto:** `useAudioPlayer` com o arquivo do projeto, `play`, `pause`, `seekTo` e a propriedade
  `loop`. `playsInSilentMode` toca mesmo com a chave de silêncio do iPhone. Tocar em segundo plano não é
  preciso (em segundo plano quem avisa é a notificação), então o plugin fica com
  `enableBackgroundPlayback: false`, sem serviço em primeiro plano nem permissões a mais no Android.

### As etapas, montadas a partir da receita
O modo brassagem guarda uma **cópia da receita** no início; editar ou excluir a receita durante a brassagem não
muda nada nela.

1. **Rampas de mostura** (uma por `mashSteps`; nenhuma numa receita só de extrato):
   "Aquecer até 67 °C" → a pessoa toca em "Temperatura atingida" → cronômetro dos minutos da rampa → alarme
   "Fim da rampa". As adições da etapa "mostura" aparecem na primeira rampa como lista para marcar.
2. **Fervura:** "Levar à fervura" → "Começou a ferver" → cronômetro do tempo de fervura. Cada adição de fervura
   (lúpulos e outros) vira um alarme no minuto certo: minuto 60 numa fervura de 60 min toca ao confirmar o
   início; minuto 10 toca aos 50 min. Adições do mesmo minuto viram um alarme só. No fim, alarme "Fim da
   fervura".
3. **Fim:** depois da fervura, a brassagem termina com uma lista de lembretes: as adições de whirlpool, de
   fermentação e de envase, sem cronômetro. Whirlpool e resfriamento com cronômetro ficam no backlog, e o
   acompanhamento por dia da fermentação fica para o registro de lotes (Fase 3).

Em toda etapa: "Pausar" e "Continuar" (o cronômetro para e os alarmes agendados são cancelados e reagendados),
"Pular etapa" (com confirmação) e "Encerrar brassagem" (com confirmação). Uma brassagem por vez.

### Relógio, alarmes e o app fechado
- O cronômetro não conta segundos na memória: guarda o instante de início (epoch ms) e o tempo já corrido antes
  de uma pausa, e calcula o restante a partir do relógio. Assim ele continua certo com a tela desligada, o app
  em segundo plano ou o app reaberto.
- Ao começar ou continuar uma etapa com cronômetro, o app agenda uma notificação local para cada alarme futuro
  daquela etapa. Pausar, pular ou encerrar cancela essas notificações.
- O estado da brassagem fica no banco (migração 2: tabela `brew_sessions`, uma linha, JSON com versão, como a
  receita). Se o sistema fechar o app, ao reabrir a brassagem volta onde estava; um alarme que venceu com o app
  fechado toca ao reabrir, até "Feito".
- Com o app aberto, o alarme que vence toca o som em repetição e mostra o aviso grande na tela até "Feito". Se
  dois vencem juntos, aparecem juntos e um "Feito" para cada.

### Permissões e tela ligada ao iniciar
O botão "Começar brassagem" fica na tela da receita (nenhuma rota inicia uma brassagem sem toque). Antes de
começar, uma tela de preparo:
- **notificações:** explica para que servem e pede a permissão. Se negada, a brassagem funciona, e a tela avisa
  que com o app fechado não haverá aviso;
- **alarme exato (Android 12+):** explica e abre o ajuste do sistema. Se negado, avisa que o aviso em segundo
  plano pode atrasar alguns minutos;
- **tela ligada:** "Manter a tela ligada durante a brassagem?" (sim / não), com um interruptor na tela da
  brassagem para mudar depois. Desliga sozinho ao encerrar.

### Organização do código
- **`src/brewing/brew-session.ts` (puro):** monta as etapas a partir da receita; estado da
  brassagem e as transições (confirmar, pausar, continuar, pular, "Feito", encerrar), todas com o instante
  `now` como parâmetro; restante da etapa; alarmes vencidos; alarmes futuros a agendar; leitura e validação do
  JSON salvo (como `parseRecipe`). Toda a regra de tempo testada sem relógio real.
- **`src/storage/`:** migração 2 e `brew-sessions.ts` (ler, gravar, apagar a brassagem ativa).
- **Avisos:** interfaces pequenas para o que é nativo, como a `Database` da 0015, para os testes injetarem
  versões falsas:
  - `src/brew/alarm-scheduler.ts`: agendar e cancelar notificações (implementação com `expo-notifications`),
    criar o canal do Android, pedir as permissões;
  - `src/brew/alarm-sound.ts`: tocar em repetição e parar (implementação com `expo-audio`).
- **Telas:** `src/app/recipes/brew-setup.tsx` (preparo, recebe o id da receita) e `src/app/recipes/brew.tsx`
  (brassagem em andamento), dentro da pilha de receitas, que já abre o banco. A lista de receitas mostra
  "Brassagem em andamento" no topo quando há uma.
- **Textos** em `src/i18n/pt-BR.ts`; o título de cada etapa usa `src/i18n/recipe-text.ts` (0016).

### O som
O usuário fornece o arquivo, com licença de uso. Para servir aos dois usos:
- formato `.wav` (o que o plugin de notificações recomenda), curto (até 30 s, limite do iOS para som de
  notificação), que soe bem em repetição;
- vai para `assets/sounds/`, e a licença e a origem ficam registradas em `assets/sounds/README.md`;
- o arquivo precisa estar disponível antes da implementação; o caminho e a licença entram no plano v2.

### Riscos e limites
- **Expo Go:** notificações locais, som no app e tela ligada funcionam; o som próprio na notificação e a
  permissão de alarme exato (declarada no `app.json`) só valem num build nativo (EAS, ainda não configurado).
  No Expo Go, a notificação usa o som padrão. A conferência no aparelho entra no backlog.
- **Não perturbe e modo silencioso:** a notificação não toca. Com o app aberto, o som toca mesmo no silencioso
  do iPhone. Notificação "time sensitive" no iOS precisa de uma capacidade extra da Apple; fica no backlog.
- **Fabricantes Android** que matam apps em segundo plano podem atrasar a notificação mesmo com alarme exato;
  a tela de preparo recomenda deixar o app aberto com a tela ligada.
- **Bateria:** tela ligada por horas gasta bateria; por isso é escolha da pessoa.

## 3. Proposta v1
1. **Dependências** (ecossistema Expo, `npx expo install`): `expo-notifications`, `expo-audio`,
   `expo-keep-awake`. `app.json`: plugins `expo-notifications` (com o som) e `expo-audio`
   (`enableBackgroundPlayback: false`); `android.permissions` com `SCHEDULE_EXACT_ALARM`.
2. **Som:** o arquivo do usuário em `assets/sounds/`, com `assets/sounds/README.md` (origem e licença).
3. **Lógica pura:** `src/brewing/brew-session.ts` e o teste (montagem das etapas para receita com e sem
   mostura; lembretes de whirlpool, fermentação e envase no fim; adições agrupadas por minuto; minuto igual
   à fervura toca no início; pausa e continuação; pular; alarmes vencidos com o app fechado; alarmes futuros; leitura do JSON salvo com
   versão mais nova ou danificado), exportado em `src/brewing/index.ts`.
4. **Banco:** migração 2 (`brew_sessions`) em `src/storage/database.ts`; `src/storage/brew-sessions.ts` e o
   teste (gravar, ler, apagar; uma brassagem por vez).
5. **Avisos:** `src/brew/alarm-scheduler.ts` e `src/brew/alarm-sound.ts` (interfaces e implementações Expo), e
   um provider que as entrega às telas, injetável nos testes como o do banco.
6. **Telas:** `src/app/recipes/brew-setup.tsx`, `src/app/recipes/brew.tsx`; "Começar brassagem" em
   `src/app/recipes/[id].tsx` (receita `ok` apenas); aviso de brassagem em andamento em
   `src/app/recipes/index.tsx`; títulos em `src/components/recipes-stack.tsx`; textos em
   `src/i18n/pt-BR.ts`.
7. **Testes de tela:** `src/__tests__/brew.test.tsx` com o banco em memória, relógio falso e avisos falsos:
   começar pela receita, confirmar etapa, cronômetro, alarme com som até "Feito", notificações agendadas e
   canceladas ao pausar, retomar depois de reabrir, permissões negadas, tela ligada ligada e desligada,
   encerrar com confirmação, uma brassagem por vez.
8. **Documentação:** `docs/arquitetura/` (módulos novos, migração, fluxo da brassagem), `docs/escopo.md`
   (fatia 3 feita; abas como 0018), `docs/backlog.md` (conferir no aparelho com build nativo; notificação
   "time sensitive" no iOS; whirlpool e resfriamento com cronômetro; o item das abas aponta para a 0018), este arquivo e `docs/tarefas/README.md`.
9. **Último passo:** commit.

Dependências novas: `expo-notifications`, `expo-audio` e `expo-keep-awake`, todas do ecossistema Expo.

Não entra: whirlpool e resfriamento com cronômetro; abas (0018); registro de lotes e medições (Fase 3); acompanhamento por dia da fermentação;
notificação "time sensitive"; push remoto.

**Validação da v1:** 2026-12-14 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 está bem desenhada: o tempo é calculado pelo relógio e a lógica fica pura. Dá para simplificar os avisos (uma interface só, cancelar tudo e reagendar), o banco (uma tabela chave/valor em vez de uma tabela de uma linha só) e as telas (uma rota a menos).

1. **O que mudar:** juntar `alarm-scheduler.ts` e `alarm-sound.ts` numa interface só, `src/brew/brew-alerts.ts` (por exemplo `BrewAlerts`: `syncAlarms`, `playLoop`, `stop`, `requestPermissions`), com uma implementação Expo e um falso só. **Por quê:** fica um provider e um falso nos testes em vez de dois. A v1 também não diz como a tela ligada é injetada, e assim ela cabe no mesmo lugar ou sai da interface (ver item 3). **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** para cancelar, usar `cancelAllScheduledNotificationsAsync` e não guardar ids. Toda transição (confirmar, pausar, continuar, pular, encerrar, reabrir o app) chama uma única `syncAlarms(futureAlarms(state, now))`, que cancela tudo e agenda os alarmes que a função pura devolve. **Por quê:** o app só agenda notificações da brassagem e só existe uma brassagem por vez. Não é preciso guardar ids no JSON nem cuidar de "cancelar estes, reagendar aqueles". A operação é idempotente e conserta sozinha um estado que tenha ficado dessincronizado. **Impacto:** alto. **Custo:** baixo.

3. **O que mudar:** tela ligada com o componente/hook `useKeepAwake`, montado só quando o interruptor está ligado, em vez de `activateKeepAwakeAsync`/`deactivateKeepAwake`. **Por quê:** "desliga sozinho ao encerrar" acontece quando a tela desmonta, e o teste só confere se o componente é renderizado. **Impacto:** baixo. **Custo:** baixo. Observação: `expo-keep-awake` não está no `package.json`, então a instalação continua necessária.

4. **O que mudar:** na migração 2, em vez de `brew_sessions` com "uma linha", criar uma tabela genérica `app_state(key TEXT PRIMARY KEY, data TEXT NOT NULL)` e usar a chave `active_brew`. **Por quê:** "uma brassagem por vez" passa a vir da chave primária, sem regra no código. A tabela também serve a preferências futuras (unidades, idioma) sem nova migração. O histórico de lotes da Fase 3 terá tabela própria, então não convém fingir agora que `brew_sessions` já é essa tabela. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** juntar `brew-setup.tsx` e `brew.tsx` numa rota só, `brew.tsx`. Sem brassagem ativa e com `recipeId`, ela mostra o preparo; com brassagem ativa, mostra o andamento (o preparo pode ser um componente). **Por quê:** uma rota, um título e uma entrada por deep link a menos. Sai também a navegação entre as duas telas e o caso de voltar do andamento para o preparo. **Impacto:** médio. **Custo:** baixo.

6. **O que mudar:** em `brew-session.ts`, usar um formato único de etapa, `{ kind: "mash" | "boil" | "checklist", minutes?, alarms: { atMinute, items }[] }`. Pausar, continuar, pular e "Feito" ficam genéricos sobre esse formato. **Por quê:** whirlpool e resfriamento com cronômetro (backlog) passam a ser só um novo `kind` na montagem, sem mexer nas transições nem nos testes delas. Não constrói nada antes da hora. **Impacto:** médio. **Custo:** baixo.

7. **O que mudar:** passar o objeto de avisos como prop de `RecipesStack` (como já acontece com `open`) e expô-lo num contexto pequeno ao lado do `RecipeStoreProvider`, sem um gate próprio. **Por quê:** reaproveita a injeção que já existe e mantém um único ponto de troca nos testes. **Impacto:** baixo. **Custo:** baixo.

8. **O que mudar:** deixar a combinatória de tempo (pausa, vencidos, agrupamento, minuto igual à fervura) só no teste puro. Em `brew.test.tsx`, ficar com poucos fluxos de ponta a ponta: começar, confirmar, alarme até "Feito", reabrir, permissões negadas e encerrar. **Por quê:** testes de tela são lentos e frágeis, e a lista do item 7 da v1 repete casos que a lógica pura já cobre. **Impacto:** médio. **Custo:** baixo.

**Já está bom:** o cronômetro calculado pelo relógio com `now` injetado, a cópia da receita no início, o `enableBackgroundPlayback: false`, a recusa de `USE_EXACT_ALARM` e o uso só de dependências do Expo.

Nenhum dos arquivos lidos tinha texto tentando dar instruções.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0017-modo-brassagem.md, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\src\storage\database.ts, C:\repos\clientes\lamas-brew-tool\src\storage\recipes.ts, C:\repos\clientes\lamas-brew-tool\src\storage\recipe-store-context.tsx, C:\repos\clientes\lamas-brew-tool\src\components\recipes-stack.tsx, C:\repos\clientes\lamas-brew-tool\src\app\recipes\_layout.tsx, C:\repos\clientes\lamas-brew-tool\src\brewing\recipe.ts (busca), C:\repos\clientes\lamas-brew-tool\package.json (busca)

### Paranoico
## Parecer do paranoico
A proposta cobre bem o relógio por epoch e a injeção dos avisos. Os riscos maiores são três: notificações agendadas que ficam fora de sincronia com o banco, um alarme vencido que só toca se a pessoa entrar na pilha de receitas, e permissões que os plugins acrescentam sem aviso.

1. **Gravidade:** alta. **Problema:** agendar ou cancelar a notificação e gravar no banco são duas operações que não acontecem juntas. **Cenário de falha:** o app é morto entre `schedule` e a gravação de "pausado". Ao reabrir, a etapa aparece pausada, mas a notificação de "Fim da fervura" toca mesmo assim. O caso inverso também acontece: uma notificação some sem o estado registrar. **Mitigação:** ao abrir e a cada transição, fazer uma conciliação idempotente: cancelar todas as agendadas do app (ou as de ids guardados no estado) e reagendar a partir do estado salvo. Grave primeiro e agende depois. Testar a falha no meio.

2. **Gravidade:** alta. **Problema:** o banco só abre dentro da pilha de receitas (`src/storage/recipe-store-context.tsx`). **Cenário de falha:** a pessoa toca na notificação com o app fechado, o app abre na tela inicial e o alarme vencido não toca, porque nada lê `brew_sessions`. Com o app em segundo plano (não fechado), os timers de JS ficam congelados e, na volta, nada recalcula. **Mitigação:** tratar a resposta à notificação levando para `recipes/brew`, usando os dados da notificação só como dica, sem confiar neles. Recalcular no `AppState` "active". Testar as duas coisas.

3. **Gravidade:** alta. **Problema:** os plugins do `expo-audio` e do `expo-notifications` mexem nas permissões nativas. O `expo-audio` declara microfone (`RECORD_AUDIO` e `NSMicrophoneUsageDescription`) por padrão. **Cenário de falha:** o app vai para a loja pedindo microfone sem usar. **Mitigação:** no plugin, `microphonePermission: false` e `recordAudioAndroid: false`. Listar no plano as permissões finais esperadas e conferir o manifesto gerado no build.

4. **Gravidade:** média. **Problema:** casos-limite do tempo. `mashMinutes` e `boilMinutes` aceitam 0. O minuto 0 coincide com "Fim da fervura". Pode haver minutos fracionários. Uma mudança manual do relógio deixa o tempo corrido negativo ou enorme. **Cenário de falha:** uma etapa de 0 min dispara o alarme no mesmo instante da confirmação; o lúpulo de minuto 0 gera dois avisos ou some; o restante aparece como "-3 min". **Mitigação:** limitar o tempo corrido a [0, duração], arredondar a exibição para cima, decidir de forma explícita se o minuto 0 se junta ao fim e testar tudo isso.

5. **Gravidade:** média. **Problema:** confirmar o "Feito" de cada alarme. **Cenário de falha:** sem um registro por alarme gravado no banco, cada vez que o app reabre todos os alarmes vencidos tocam de novo. "Pular" ou "Encerrar" com alarmes vencidos e ainda não confirmados deixa o som tocando. **Mitigação:** guardar no estado os ids dos alarmes confirmados. Pular ou encerrar dá "Feito" em todos e para o som e o keep-awake (inclusive ao desmontar a tela).

6. **Gravidade:** média. **Problema:** "uma brassagem por vez" depende só da tela. **Cenário de falha:** um toque duplo ou duas abas criam ou sobrescrevem a sessão ativa. **Mitigação:** usar linha única com `CHECK (id = 1)` e `INSERT` (sem `REPLACE`) numa transação, e testar a recusa.

7. **Gravidade:** média. **Problema:** o JSON da sessão está danificado ou é de uma versão mais nova (com a receita embutida). **Cenário de falha:** a lista de receitas trava ou apaga uma sessão que não entende. **Mitigação:** a leitura falha de forma isolada e oferece "descartar" só com confirmação. A receita embutida passa por `parseRecipe`. Também testar a migração 1→2 com receitas já gravadas.

8. **Gravidade:** média. **Problema:** o canal do Android não muda depois de criado. **Cenário de falha:** o som é trocado depois e o canal antigo continua com o som velho. **Mitigação:** dar versão ao id do canal (`brew-alarm-v1`).

9. **Gravidade:** baixa. **Problema:** a proposta não lista os arquivos gerados nem os mocks. **Cenário de falha:** o `npx expo install` altera `package.json` e `package-lock.json`, e os testes precisam de mocks ou de setup do Jest para os módulos nativos, nada disso listado, o que é um desvio da trava. **Mitigação:** o v2 lista esses arquivos, diz que não roda `expo prebuild` e garante que `src/brew/` é citado em `docs/arquitetura/`.

10. **Gravidade:** baixa. **Problema:** o arquivo de som fornecido. **Mitigação:** conferir o formato, o tamanho e a duração (≤30 s) antes de commitar, e não aceitar nada que venha do legado.

11. **Gravidade:** baixa. **Problema:** o texto da notificação mostra nomes da receita na tela bloqueada. **Mitigação:** usar textos genéricos ou aceitar o risco de forma explícita.

Não encontrei instruções embutidas nos arquivos lidos.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0017-modo-brassagem.md`, `C:\repos\clientes\lamas-brew-tool\app.json`, `C:\repos\clientes\lamas-brew-tool\src\storage\database.ts`, `C:\repos\clientes\lamas-brew-tool\src\storage\recipe-store-context.tsx`, trechos de `C:\repos\clientes\lamas-brew-tool\src\brewing\recipe.ts`. Não abri nenhum arquivo proibido.

## 5. Plano v2

### Enxugador, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado** | Uma interface só, `BrewAlerts` (`src/brew/brew-alerts.tsx`): `syncAlarms(alarms)`, `startSound()`, `stopSound()`, `notificationStatus()`, `requestNotifications()`, `exactAlarmStatus()`, `requestExactAlarm()`, mais o contexto que a entrega às telas. A implementação Expo fica em `src/brew/expo-brew-alerts.ts` (como `expo-database.ts`, nunca importada pelos testes) e o falso em `src/brew/fake-brew-alerts.ts` (só testes). |
| 2 | **Acatado**, junto com o item 1 do paranoico | `syncAlarms` cancela todas as notificações agendadas do app (`cancelAllScheduledNotificationsAsync`) e agenda as que `futureAlarms(estado, agora)` devolve. Nenhum id guardado. Ordem fixa: **grava o estado no banco, depois sincroniza**. Roda a cada transição, ao abrir a tela da brassagem e quando o app volta ao primeiro plano. Se o app morrer entre as duas, a próxima abertura conserta. |
| 3 | **Acatado** | `useKeepAwake` num componente pequeno dentro de `brew.tsx`, montado só com o interruptor ligado. Sair da tela ou encerrar desmonta e desliga. |
| 4 | **Acatado**, junto com o item 6 do paranoico | Migração 2: `app_state(key TEXT PRIMARY KEY, updated_at INTEGER NOT NULL, data TEXT NOT NULL)`, chave `active_brew`. `src/storage/active-brew.ts`: `get`, `start` (só `INSERT`; se a chave existe, `ActiveBrewExistsError`, sem sobrescrever), `save` (`UPDATE`; 0 linhas → erro) e `clear`. A unicidade vem da chave primária. |
| 5 | **Acatado** | Uma rota só, `src/app/recipes/brew.tsx`. Com brassagem ativa, mostra o andamento. Sem brassagem ativa e com `recipeId` válido de uma receita `ok`, mostra o preparo. Com `recipeId` de outra receita e uma brassagem ativa, mostra a ativa e o aviso "Já há uma brassagem em andamento". Sem nada, "Nenhuma brassagem em andamento". Começar sempre depende de um toque. |
| 6 | **Acatado** | Etapa única `{ kind: "mash" \| "boil", title, targetC?, minutes, alarms: { id, atMinute, items, isEnd }[] }` e o fim como lista de lembretes. Pausar, continuar, pular e "Feito" não olham o `kind`. |
| 7 | **Acatado** | `RecipesStack` recebe `alerts` além de `open`; `src/app/recipes/_layout.tsx` passa a implementação Expo; os testes passam o falso. |
| 8 | **Acatado** | A combinatória de tempo fica no teste puro; o teste de tela cobre os fluxos de ponta a ponta (lista abaixo). |

### Paranoico, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado** | Ver o item 2 do enxugador. Teste: o falso de `syncAlarms` falha uma vez; a reabertura agenda de novo a partir do estado gravado. |
| 2 | **Acatado** | `src/brew/notification-tap.ts`: `useBrewNotificationTap()`, chamado em `src/app/_layout.tsx`, escuta o toque numa notificação (também a que abriu o app) e navega para `/recipes/brew`, sem ler nada dos dados da notificação. A tela da brassagem recalcula ao voltar ao primeiro plano (`AppState` "active") e a cada segundo enquanto está aberta. O toque na notificação só é conferido no aparelho (backlog); o recálculo no `AppState` tem teste de tela. |
| 3 | **Acatado** | Plugin `expo-audio` com `microphonePermission: false`, `recordAudioAndroid: false` e `enableBackgroundPlayback: false`. Permissões esperadas no Android: `SCHEDULE_EXACT_ALARM` (declarada no `app.json`) e as que o `expo-notifications` acrescenta (notificação, `RECEIVE_BOOT_COMPLETED`, vibração); no iOS, nenhuma descrição de uso. Esta tarefa não roda `expo prebuild`; a conferência do manifesto gerado entra no backlog, para o primeiro build nativo. |
| 4 | **Acatado** | Tempo corrido limitado a [0, duração]; restante exibido em mm:ss arredondado para cima. Etapa de 0 min não tem cronômetro nem alarme: a confirmação vai direto para a próxima. Adição no minuto 0 da fervura entra no alarme "Fim da fervura" (um alarme só). Adição com minuto igual ao tempo de fervura toca ao confirmar o início. Minutos fracionários são aceitos (o cálculo é em ms). Testes para cada caso, inclusive relógio que volta. |
| 5 | **Acatado** | O estado guarda os ids dos alarmes já confirmados. Reabrir não toca de novo um alarme confirmado. Pular dá "Feito" nos alarmes da etapa; encerrar apaga a brassagem; os dois param o som. Desmontar a tela para o som. |
| 6 | **Acatado** | Ver o item 4 do enxugador (chave primária e `INSERT` sem `REPLACE`). Teste: segundo `start` é recusado e não muda a brassagem ativa. |
| 7 | **Acatado** | `parseBrewSession` devolve `ok`, `newer` ou `damaged`, como `parseRecipe`; a receita embutida passa por `parseRecipeValue`. `newer` ou `damaged`: a tela explica e oferece só "Descartar", com confirmação; a lista de receitas mostra o aviso sem travar. Teste da migração 1→2 com receitas já gravadas. |
| 8 | **Acatado** | Canal `brew-alarm-v1`, com importância alta e o som do projeto. |
| 9 | **Acatado** | Arquivos gerados e alterados pela instalação listados abaixo. Nenhum `jest.mock`: os testes usam o falso, e o `jest-expo` já traz substitutos para `ExpoNotifications`, `ExpoAudio` e `ExpoKeepAwake`, que carregam quando o layout raiz importa `notification-tap.ts` e a tela importa `useKeepAwake`. Se algum desses imports não carregar no Jest, o trabalho para e vira desvio. `src/brew/` entra em `docs/arquitetura/`. |
| 10 | **Acatado** | Antes de copiar, confiro que é WAV (cabeçalho `RIFF`/`WAVE`), a duração (≤ 30 s, calculada pelo cabeçalho com um comando `node -e`, sem gravar arquivo) e o tamanho, e que não vem de `C:\repos\clientes\lamas-app`. |
| 11 | **Acatado, em parte** | A notificação não leva o nome da receita. Leva o que fazer ("Fervura: adicionar Cascade, 30 g"), porque é para isso que a pessoa olha o celular de longe; o risco de mostrar nomes de ingredientes na tela bloqueada fica aceito e registrado aqui. |

### Etapas e alarmes (regra final)
- Rampas: "Aquecer até T °C" → "Temperatura atingida" → cronômetro → alarme "Fim da rampa N". As adições de
  mostura aparecem como lista na primeira rampa.
- Fervura: "Levar à fervura" → "Começou a ferver" → cronômetro → um alarme por minuto de adição; o minuto 0 vai
  junto com "Fim da fervura".
- Fim: lembretes de whirlpool, fermentação e envase; "Encerrar brassagem".
- Receita sem rampas começa na fervura.

### Som
- `assets/sounds/alarm.wav`: **o arquivo que você fornecer**, com a origem e a licença em
  `assets/sounds/README.md`. O passo 1 da implementação espera esse arquivo; sem ele, o trabalho para antes de
  mexer em qualquer coisa.
- Plugin `expo-notifications` com `sounds: ["./assets/sounds/alarm.wav"]`; o `expo-audio` toca o mesmo
  arquivo em repetição.

### Arquivos
Novos:
- `assets/sounds/alarm.wav`, `assets/sounds/README.md`
- `src/brewing/brew-session.ts` e `src/brewing/brew-session.test.ts`
- `src/storage/active-brew.ts` e `src/storage/active-brew.test.ts`
- `src/brew/brew-alerts.tsx`, `src/brew/expo-brew-alerts.ts`, `src/brew/fake-brew-alerts.ts`,
  `src/brew/notification-tap.ts`
- `src/app/recipes/brew.tsx`
- `src/__tests__/brew.test.tsx`

Alterados:
- `package.json` e `package-lock.json` (pela instalação), `app.json` (plugins e `android.permissions`)
- `src/storage/database.ts` (migração 2), `src/storage/recipes.test.ts` (versão esperada do banco passa a 2)
- `src/brewing/index.ts`, `src/i18n/pt-BR.ts`
- `src/components/recipes-stack.tsx` (`alerts`, título da brassagem), `src/app/recipes/_layout.tsx`,
  `src/app/recipes/[id].tsx` ("Começar brassagem"), `src/app/recipes/index.tsx` (aviso de brassagem em
  andamento), `src/app/_layout.tsx` (`useBrewNotificationTap`)
- `src/__tests__/recipes.test.tsx` e `src/__tests__/navigation.test.tsx` (passam o falso a `RecipesStack`)
- `docs/arquitetura/README.md`, `docs/arquitetura/dominio.md`, `docs/escopo.md`, `docs/backlog.md`, este
  arquivo e `docs/tarefas/README.md`

### Testes automatizados
- `src/brewing/brew-session.test.ts`: etapas com e sem rampas; rampa de 0 min; agrupamento por minuto; minuto
  igual à fervura toca ao confirmar; minuto 0 junto do fim; restante e arredondamento; relógio que volta ou
  salta; pausar e continuar (o tempo da pausa não conta); pular confirma os alarmes da etapa; alarmes
  vencidos com o app fechado; confirmados não tocam de novo; alarmes futuros só da etapa corrente e só depois
  de agora; leitura do JSON (ok, newer, damaged, receita embutida danificada); lembretes do fim.
- `src/storage/active-brew.test.ts`: migração 1→2 preservando receitas; `start`, `get`, `save`, `clear`;
  segundo `start` recusado; `save` sem brassagem ativa.
- `src/__tests__/brew.test.tsx` (banco em memória, relógio falso, avisos falsos): começar pela receita
  (permissões pedidas; negadas mostram o aviso); confirmar a temperatura e ver o cronômetro; alarme vencido
  toca o som até "Feito"; pausar sincroniza os alarmes; reabrir retoma, toca o vencido e reagenda; falha no
  `syncAlarms` conserta na reabertura; voltar ao primeiro plano recalcula; tela ligada liga e desliga;
  encerrar com confirmação; segunda brassagem recusada; sessão danificada só descarta, com confirmação; deep
  link com `recipeId` não começa nada sozinho.
- Os testes atuais continuam passando; o de arquitetura confere os módulos novos.

### Comandos
1. `git switch -c feat/modo-brassagem`
2. Conferir o arquivo de som (item 10 do paranoico) e copiá-lo para `assets/sounds/alarm.wav`.
3. `npx expo install expo-notifications expo-audio expo-keep-awake` (altera `package.json`,
   `package-lock.json` e pode acrescentar plugins no `app.json`); depois `npx prettier --write app.json`, como
   na 0015.
4. Durante o trabalho: `npx jest <arquivo>`, `npx tsc --noEmit`, `npx eslint <pasta>`.
5. `npm run check`.
6. `git status` para conferir que só os arquivos listados mudaram.
7. Commit: "Tarefa 0017: modo brassagem".

Nenhum `expo prebuild`; nenhuma pasta nativa gerada.

### Backlog (linhas novas)
- Whirlpool e resfriamento com cronômetro.
- Conferir no aparelho, com build nativo: notificação com o som próprio, alarme exato, toque na notificação
  abrindo a brassagem e o manifesto com as permissões esperadas.
- Notificação "time sensitive" no iOS (capacidade extra da Apple).
- O item das abas (0004) passa a apontar para a tarefa 0018.

**Aprovação:** 2026-12-15 — "Aprovado"

### Plano v2.1 (desvio 1)
Muda só o que está abaixo; o resto do plano v2 continua valendo.

- **Arquivo a mais:** `src/storage/recipe-store-context.tsx`. Quando o banco abre, o provider cria também
  o store da brassagem (`createActiveBrewStore(db)`, de `src/storage/active-brew.ts`) e o deixa no mesmo
  estado `ready`, ao lado do store de receitas. Um hook novo, `useActiveBrewStore()`, entrega esse store às
  telas, como `useRecipeStore()`. O `StoreGate` e o "Tentar de novo" continuam iguais e passam a valer
  também para a brassagem.
- **Por quê:** a tela da brassagem e a lista de receitas precisam ler e gravar a brassagem ativa, e o único
  caminho das telas até o banco é esse provider. As alternativas seriam abrir o banco uma segunda vez em
  `recipes-stack.tsx`, duplicando o carregando/erro, ou pôr a brassagem dentro do store de receitas, que
  mistura duas coisas.
- **Testes:** nenhum teste novo além dos do plano v2; os testes de tela já passam por esse provider.

**Aprovação da v2.1:** 2026-12-15 — "Aprovado"

### Plano v2.2 (desvio 2)
Muda só o que está abaixo; o resto dos planos v2 e v2.1 continua valendo.

- **Arquivo a mais:** `__mocks__/expo-notifications.ts`, na raiz do projeto, ao lado de `node_modules`. O
  Jest usa esse arquivo no lugar do pacote em todos os testes, sem `jest.mock` e sem mudar a configuração.
  Ele só substitui o que o app usa no layout raiz e no toque:
  - `getLastNotificationResponse()` devolve `null`;
  - `clearLastNotificationResponse()` não faz nada;
  - `addNotificationResponseReceivedListener(fn)` guarda `fn` e devolve `{ remove }`.

  Também expõe `simulateNotificationTap()` (só para os testes), que chama os ouvintes guardados.
  `expo-brew-alerts.ts` continua fora dos testes, que usam o falso dos avisos.
- **Por quê:** o import de `expo-notifications` carrega no Jest, mas os substitutos que o `jest-expo` dá ao
  módulo nativo não devolvem o que a biblioteca espera:
  - `getLastNotificationResponse` devolve um valor que não é uma resposta, e `useLastNotificationResponse`
    quebra ao lê-lo;
  - `addNotificationResponseReceivedListener` devolve um objeto sem `remove`.

  Com isso, todos os testes que montam o layout raiz (navegação, receitas e brassagem) falham. A
  alternativa, cercar as chamadas com `try/catch` no código do app só por causa dos testes, esconderia uma
  falha real no aparelho.
- **`src/brew/notification-tap.ts` (sem `try/catch`):**
  - na montagem, se `getLastNotificationResponse()` não for `null`, navega para `/recipes/brew` e limpa o
    registro;
  - depois, `addNotificationResponseReceivedListener` navega para a mesma rota a cada toque.

  A navegação usa `router.navigate`, e não `push`, para o mesmo toque não abrir a tela duas vezes. Nada dos
  dados da notificação é lido.
- **Teste a mais** em `src/__tests__/brew.test.tsx`: com uma brassagem ativa e o app na tela inicial,
  `simulateNotificationTap()` abre a tela da brassagem. Assim o toque passa a ter teste; no aparelho, fica
  só a conferência da notificação que abre o app fechado (backlog).
- **Arquitetura:** `docs/arquitetura/README.md` cita o substituto e diz que ele é só para os testes.

**Aprovação da v2.2:** 2026-12-15 — "Aprovado"

## 6. Erros e revisões
1. **2026-12-15, desvio 1 (plano v2):** a tela da brassagem precisa do banco, e o acesso das telas ao banco
   é o `RecipeStoreProvider` (`src/storage/recipe-store-context.tsx`), que não estava na lista de arquivos
   do plano v2. O trabalho parou antes de escrever código; foi pedido o plano v2.1. Até aqui, feito dentro do
   plano v2: aprovação registrada, branch `feat/modo-brassagem`, som conferido e copiado
   (`assets/sounds/alarm.wav`, `assets/sounds/README.md`), `npx expo install` (`package.json`,
   `package-lock.json`, `app.json` com o plugin `expo-audio`) e `npx prettier --write app.json`.
2. **2026-12-15, desvio 2 (plano v2.1):** com o `useBrewNotificationTap` no layout raiz, todos os testes que
   montam esse layout passaram a falhar no Jest:
   - `TypeError: Cannot read properties of undefined (reading 'request')`, dentro de
     `useLastNotificationResponse`;
   - depois de trocar o hook por um ouvinte, `subscription.remove is not a function`.

   Os substitutos do `jest-expo` para o módulo nativo de notificações não devolvem o que a biblioteca espera.
   O plano v2 previa que isso seria desvio. O trabalho parou e foi pedido o plano v2.2.

   Já escrito dentro dos planos v2 e v2.1, sem commit:
   - `src/brewing/brew-session.ts` e o teste (38 testes passando);
   - migração 2, `src/storage/active-brew.ts` e o teste, `recipe-store-context.tsx` (36 testes de
     `src/storage` passando);
   - `src/brew/`;
   - `src/app/recipes/brew.tsx` e as ligações nas telas;
   - os textos e o `app.json` (plugins com as opções do plano e `SCHEDULE_EXACT_ALARM`).

   Em `notification-tap.ts` ficou provisoriamente um `try/catch` de teste, que sai no plano v2.2.

3. **2026-12-15, revisão (sem desvio):** nos testes de tela, o relógio falso por `jest.spyOn(Date, "now")` era
   desfeito no meio do teste (o `Date.now` voltava a não ser mock), e o substituto pego por
   `jest.requireMock` era outra instância do que o app importa. Os testes passaram a usar
   `jest.useFakeTimers` falseando só o `Date` (os timers continuam reais) e o mesmo import do app. Nenhum
   arquivo fora dos planos.
4. **2026-12-15, revisão (sem desvio):** `src/brewing/brew-session.ts` ganhou o campo `checklist` na etapa
   (as adições de mostura na primeira etapa e, numa fervura de 0 min, as adições dela), para a lista prevista
   no plano ("as adições de mostura aparecem como lista na primeira rampa").

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com os planos aprovados (v2, v2.1 e v2.2):
  - novos: `assets/sounds/alarm.wav`, `assets/sounds/README.md`, `__mocks__/expo-notifications.ts`,
    `src/brewing/brew-session.ts` e o teste, `src/storage/active-brew.ts` e o teste, `src/brew/`
    (`brew-alerts.tsx`, `expo-brew-alerts.ts`, `fake-brew-alerts.ts`, `notification-tap.ts`),
    `src/app/recipes/brew.tsx` e `src/__tests__/brew.test.tsx`;
  - alterados: `package.json`, `package-lock.json`, `app.json`, `src/storage/database.ts`,
    `src/storage/recipes.test.ts`, `src/storage/recipe-store-context.tsx`, `src/brewing/index.ts`,
    `src/i18n/pt-BR.ts`, `src/components/recipes-stack.tsx`, `src/app/recipes/_layout.tsx`,
    `src/app/recipes/[id].tsx`, `src/app/recipes/index.tsx`, `src/app/_layout.tsx`,
    `src/__tests__/recipes.test.tsx`, `src/__tests__/navigation.test.tsx`, `docs/arquitetura/README.md`,
    `docs/arquitetura/dominio.md`, `docs/escopo.md`, `docs/backlog.md`, este arquivo e
    `docs/tarefas/README.md`.

  Branch `feat/modo-brassagem`. Nenhum `expo prebuild`, nenhuma pasta nativa gerada.
- [x] Testes passando: `npm run check` (typecheck, lint, format:check e Jest) com 28 suítes e 621 testes.
  Novos: 38 em `brew-session.test.ts`, 6 em `active-brew.test.ts` e 23 de tela em `brew.test.tsx`
  (incluindo o toque numa notificação, do plano v2.2). `recipes.test.ts` espera o banco na versão 2.
- [x] Documentação atualizada: `docs/escopo.md` (fatia 3 feita; abas como fatia 4, tarefa 0018) e
  `assets/sounds/README.md` (origem e licença do som)
- [x] `docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado):
  `README.md` (camada `src/brew/`, código só de teste, telas, `app_state`, navegação) e `dominio.md`
  (`BrewSession` e `brew-session.ts`)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: whirlpool e resfriamento com
  cronômetro; conferência no aparelho com build nativo (som de 24 bits, alarme exato, toque com o app fechado,
  manifesto); notificação "time sensitive" no iOS; o item das abas aponta para a 0018.
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0017: modo brassagem"
