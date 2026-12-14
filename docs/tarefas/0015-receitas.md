# 0015 — Receitas salvas no aparelho

- **Status:** fechada
- **Aberta em:** 2026-12-14

## 1. Contexto
Primeira tarefa depois da Fase 1. O usuário pediu (2026-12-14) para salvar receitas no aplicativo e
acompanhar a brassagem com alarme e cronômetro, ainda sem PDF. O alarme tem que tocar com o app em segundo
plano, e o app tem que poder manter a tela ligada para quem está no equipamento ler os avisos (mudar a
temperatura, pôr lúpulo).

Isso junta a Fase 2 (Receitas) e parte da Fase 3 (Modo brassagem) de `docs/escopo.md`. O PDF (Fase 4)
fica para depois.

## 2. Discussão

### Pontos técnicos apresentados ao usuário (2026-12-14)
- **Alarme em segundo plano:** o cronômetro em JavaScript para quando o app sai da tela. O caminho que
  funciona é agendar notificações locais (`expo-notifications`) para a hora exata de cada aviso, no
  momento em que a etapa começa; o sistema dispara mesmo com o app fechado. Numa pausa, os avisos são
  cancelados e reagendados. O tempo na tela é calculado pelo relógio, a partir da hora de início gravada,
  e não se perde se o app for fechado. Android 13+ e iOS pedem permissão de notificação.
- **Tela ligada:** não existe permissão do sistema para isso, nem no Android nem no iOS; o app só pede
  para a tela não apagar enquanto ele estiver aberto (`expo-keep-awake`). Para atender ao pedido, o app
  pergunta ao iniciar a brassagem, e um botão liga e desliga.
- Tudo do ecossistema Expo (`expo-sqlite`, `expo-notifications`, `expo-keep-awake`), e funciona no Expo Go
  (notificação local, sim; push remoto, não, mas não é usado).

### Decisões do usuário (2026-12-14)
| Pergunta | Resposta |
|---|---|
| Como dividir | **Receitas, depois brassagem:** esta tarefa (0015) salva, edita, duplica e exclui receitas; a próxima (0016) faz o modo brassagem com cronômetro, alarmes e tela ligada. |
| O que a receita guarda | **Receita completa:** maltes/fermentáveis, lúpulos, fermento, outros ingredientes, rampas, fervura e as estimativas de OG, FG, ABV, IBU e cor. |
| Avanço das etapas (0016) | **A pessoa confirma:** a rampa só conta depois de "temperatura atingida"; a fervura, depois de "começou a ferver". As adições contam dentro da fervura. |
| Alarme (0016) | **Som contínuo até confirmar:** com o app aberto, o som repete até "feito" (precisa de `expo-audio` e de um arquivo de som próprio, sem copiar do legado). Em segundo plano é a notificação, que toca uma vez. |

As duas últimas respostas ficam registradas aqui e são o ponto de partida da 0016. A receita desta tarefa
já guarda o que a 0016 vai usar (rampas, fervura, minuto de cada adição).

### O que a receita guarda
- **Geral:** nome (obrigatório), estilo (texto livre), volume no fermentador (L), eficiência da brassagem
  (%), tempo de fervura (min), notas.
- **Fermentáveis** (até 20): nome, tipo (malte de mostura, extrato seco, extrato líquido, açúcar), massa
  (kg), cor (EBC) e potencial em % de extrato. O % de extrato é o que as fichas das maltarias trazem
  (ex.: "extrato, base seca"). Valores sugeridos por tipo, editáveis.
- **Lúpulos** (até 20, como o IBU): nome, massa, alfa-ácido (%), formato (pellet/flor), uso (fervura,
  whirlpool, dry hop) e minuto (minutos antes do fim da fervura; no dry hop, o dia da fermentação).
- **Fermento:** um produto da lista da inoculação (tarefa 0014) ou nome livre, e a atenuação aparente
  (%), que dá a FG.
- **Outros ingredientes** (até 20): nome, quantidade com unidade em texto livre ("5 g", "1 pastilha"),
  etapa (mostura, fervura, fermentação, envase) e minuto, quando for na fervura.
- **Rampas de mostura** (até 10): nome, temperatura (°C) e duração (min).

Estilo BJCP com faixas (escopo, item com ❓) não entra; o estilo é texto livre.

### Estimativas (lógica pura, em `src/brewing/`)
- **OG:** pontos = Σ(massa × potencial) / volume, com a eficiência aplicada só aos maltes de mostura
  (extratos e açúcares dissolvem inteiros). Potencial em pontos·L/kg = % de extrato × 385,6 / 100, onde
  385,6 ≈ 46,21 PPG da sacarose × 8,3454 (conversão de lb/gal para kg/L). Fonte: J. Palmer, "How to
  Brew", tabela de rendimento dos fermentáveis. Os números exatos serão conferidos no plano v2.
- **FG:** pontos da OG × (1 − atenuação).
- **ABV:** `abvFromGravity` (tarefa 0009), fórmula de Hall.
- **IBU:** `totalIbu` (tarefa 0011), só para lúpulos de fervura, com o volume da receita e a OG como
  densidade do mosto. Simplificações: Tinseth usa a densidade da fervura, que é menor que a OG; whirlpool
  e dry hop entram com 0 IBU. As duas aparecem numa nota na tela.
- **Cor:** Morey, SRM = 1,4922 × MCU^0,6859, com MCU = Σ(lb × °L) / gal, e °L ≈ SRM = EBC / 1,97 (a
  mesma aproximação das calculadoras de mercado). Exibida em EBC e SRM.
- **BU:GU:** IBU / pontos da OG (indica o equilíbrio entre amargor e doçura, item "doçura" do escopo).

Cada estimativa só aparece quando os campos de que ela depende são válidos; senão mostra "—".

### Armazenamento
- `expo-sqlite`, uma tabela `recipes` com `id` (inteiro), `name`, `updated_at` e `data` (JSON com a
  receita inteira, com versão de formato). Uma receita é um documento; guardar em JSON evita seis tabelas
  e migrações a cada campo novo.
- Versão do banco em `PRAGMA user_version`, com migrações numeradas.
- O JSON lido do banco passa por uma função pura que confere tipo e faixa de cada campo. Um campo
  inválido volta ao padrão, e uma receita ilegível aparece na lista como "receita danificada", sem
  derrubar o app.
- O acesso ao banco passa por uma interface pequena (executar, listar, ler um). No app ela usa
  `expo-sqlite`; nos testes, o `node:sqlite` do próprio Node (SQLite 3.54 nesta máquina, conferido em
  2026-12-14), sem dependência nova. Assim o SQL é testado de verdade.

### Telas e navegação
- "Receitas" entra no menu inicial, acima das calculadoras. A troca da pilha por abas (backlog, 0004)
  fica para a 0016, quando houver a brassagem.
- `src/app/recipes/index.tsx`: lista (nome, estilo, data da última edição) e "Nova receita".
- `src/app/recipes/[id].tsx`: a receita com as estimativas, e os botões Editar, Duplicar e Excluir.
  Excluir pede confirmação.
- `src/app/recipes/edit.tsx`: o editor, em seções (geral, fermentáveis, lúpulos, fermento, outros,
  rampas), com as estimativas atualizadas enquanto se digita. Sem `id`, cria; com `id`, edita. Salva só
  ao tocar "Salvar"; ao sair com mudanças não salvas, pergunta se quer descartar.
- Regra do backlog (0004, paranoico item 7): nenhuma rota exclui ou altera a partir de parâmetros; o
  `id` na rota só escolhe o que mostrar.
- Os campos usam `QuantityField` (unidade escolhível, interno métrico) e `OptionButtons`.

### Riscos e limites
- As receitas ficam só no aparelho; desinstalar o app apaga tudo. Exportar/backup é a decisão em aberto
  4 do escopo e entra no backlog.
- É a maior tarefa até aqui, principalmente pelo editor. Se os revisores sugerirem dividir (ex.: modelo e
  estimativas numa tarefa, banco e telas em outra), a divisão entra no plano v2.

## 3. Proposta v1
1. **Dependência:** `npx expo install expo-sqlite` (ecossistema Expo). Muda `package.json`,
   `package-lock.json` e, se o instalador acrescentar o plugin, `app.json`.
2. **Lógica pura:** `src/brewing/recipe.ts` (tipos da receita, padrões, limites, `parseRecipe` do JSON e
   `estimateRecipe` com OG, FG, ABV, IBU, cor e BU:GU), exportado em `src/brewing/index.ts`, com
   `src/brewing/recipe.test.ts`.
3. **Banco:** módulo novo `src/storage/`:
   - `database.ts`: a interface de acesso, a abertura com `expo-sqlite` e as migrações;
   - `recipes.ts`: listar, ler, criar, atualizar, duplicar e excluir;
   - `recipes.test.ts`: os mesmos casos sobre `node:sqlite` em memória.
4. **Telas:** `src/app/recipes/index.tsx`, `src/app/recipes/[id].tsx` e `src/app/recipes/edit.tsx`;
   linhas do editor como componentes em `src/components/` (fermentável, lúpulo da receita, outro
   ingrediente, rampa), no padrão do `hop-row.tsx`; entrada "Receitas" em `src/app/index.tsx`; títulos em
   `src/app/_layout.tsx`; textos em `src/i18n/pt-BR.ts`.
5. **Testes de tela:** `src/__tests__/recipes.test.tsx` (lista vazia, criar, editar, duplicar, excluir
   com confirmação, sair sem salvar, estimativas na tela, receita danificada), com o banco trocado pelo
   `node:sqlite`; atualizar `navigation.test.tsx`.
6. **Documentação:** `docs/arquitetura/` (módulo `src/storage/`, diagrama e domínio), `docs/escopo.md`
   (Fase 2 e Fase 3 reorganizadas conforme a decisão de 2026-12-14), `docs/backlog.md` (backup/exportação
   e os itens que surgirem), este arquivo e `docs/tarefas/README.md`.
7. **Último passo:** commit.

Não entra: modo brassagem, notificações, tela ligada, som (0016); PDF (Fase 4); estilos BJCP; nuvem.

**Validação da v1:** 2026-12-14 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta é coerente e usa só o ecossistema Expo. Dá para enxugar em três frentes: dividir a tarefa, ter uma única fonte de verdade no banco e montar o editor sem quatro componentes de linha quase iguais.

1. **O que mudar:** dividir em 0015 (`recipe.ts` com `parseRecipe`/`estimateRecipe`, mais `src/storage/` e os testes) e 0016 (as três telas e os testes de tela). A brassagem passa para 0017. **Por quê:** a própria tarefa já admite essa divisão, e o editor é a parte mais arriscada. Separado, o modelo e o SQL ficam fechados e testados antes da interface. **Impacto:** alto. **Custo:** baixo.

2. **O que mudar:** a tabela fica só com `id`, `updated_at` e `data`, sem a coluna `name`. **Por quê:** a lista também mostra o estilo, então já precisa ler o JSON. Com `name` fora do JSON, existem duas fontes de verdade, que podem divergir ao editar ou duplicar. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** tirar "duplicar" do `recipes.ts`. A função vira pura em `recipe.ts` (`copyRecipe`, que acrescenta "(cópia)" ao nome) e é seguida de `create`. **Por quê:** fica uma operação de banco a menos para testar, e a regra fica na lógica pura. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** migrações como um array simples de SQL indexado pela `user_version`, sem estrutura extra. Os campos novos da receita são tratados pela versão do formato no JSON e pelos padrões do `parseRecipe`, não por migração. **Por quê:** com o documento em JSON, o banco quase nunca muda. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** extrair do `src/components/hop-row.tsx` um cartão genérico (título numerado e botão "remover"), usado pelo HopRow e pelas quatro linhas novas. Cada linha recebe o item inicial (via `initialBase` do `useQuantityField`) e devolve o item lido, ou `undefined`, por `onChange(id, item)`, no mesmo padrão em que o HopRow devolve o IBU. **Por quê:** evita copiar quatro vezes os estilos `header`, `remove` e `title`, como já aconteceu com os estilos de resultado (backlog, 0013 item 7). Também resolve carregar e salvar sem levar o estado de cada campo para o pai. **Impacto:** médio. **Custo:** baixo.

6. **O que mudar:** o fermento fica só com nome livre e atenuação, sem o vínculo com `YEAST_PRODUCTS`. **Por quê:** aquela lista é de marcas com contagem de células e não traz atenuação, então o vínculo exige validar um `productId` sem ganho nesta tarefa. Isso só vale se o vínculo não foi um pedido do usuário. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** dar o mesmo formato ao momento de adição em lúpulos e outros ingredientes (etapa + `minute`), e guardar o dia do dry hop num campo próprio (`day`) em vez de dar dois sentidos a `minute`. Só o formato fica pronto para a linha do tempo da brassagem; a linha do tempo em si fica para depois. **Por quê:** a brassagem vai percorrer as duas listas, e um campo com dois significados dá erro de unidade. **Impacto:** médio. **Custo:** baixo.

8. **O que mudar:** os limites da receita (`RECIPE_LIMITS`) reaproveitam `IBU_LIMITS`, `BATCH_VOLUME` e `WORT_GRAVITY`. O 385,6 vira uma conta nomeada (`SUCROSE_PPG × PPG_TO_POINTS_L_PER_KG`), não um número solto. **Por quê:** evita uma segunda tabela de faixas e deixa a fonte visível no código. **Impacto:** baixo. **Custo:** baixo.

9. **O que mudar:** confirmar no plano v2 que o `node:sqlite` carrega no ambiente do `jest-expo` (Jest 30). Se não carregar, os testes de tela usam um banco falso em memória atrás da mesma interface, e o SQL continua testado em `recipes.test.ts`. **Por quê:** evita descobrir isso no meio da implementação, o que seria um desvio do plano. **Impacto:** médio. **Custo:** baixo.

**Já está bom:** receita como documento JSON, interface pequena de banco que pode ser trocada nos testes, `estimateRecipe` puro reaproveitando `totalIbu` e `abvFromGravity`, rotas sem ação destrutiva. Não encontrei instruções embutidas nos arquivos lidos.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0015-receitas.md, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\docs\backlog.md, C:\repos\clientes\lamas-brew-tool\package.json, C:\repos\clientes\lamas-brew-tool\src\brewing\index.ts, C:\repos\clientes\lamas-brew-tool\src\brewing\ibu.ts, C:\repos\clientes\lamas-brew-tool\src\brewing\yeast.ts (início), C:\repos\clientes\lamas-brew-tool\src\components\hop-row.tsx, C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx, C:\repos\clientes\lamas-brew-tool\src\app\_layout.tsx

### Paranoico
## Parecer do paranoico
Resumo: o desenho (JSON versionado, migrações, rota sem ação destrutiva) é sólido. Os maiores riscos são reescrever dados em silêncio ao salvar uma receita que foi "consertada" na leitura, a infraestrutura de testes (`node:sqlite`, mock do módulo nativo) e arquivos que o plano não lista.

1. **Gravidade:** alta. **Problema:** "um campo inválido volta ao padrão" vale na leitura. Se a pessoa salvar, o padrão vai para o banco. Uma receita com versão de formato maior que a do app (backup restaurado, downgrade) perde os campos desconhecidos. **Cenário de falha:** a pessoa abre e salva, e o banco perde dados sem nenhum aviso. **Mitigação:** `parseRecipe` devolve também a lista de campos corrigidos. A tela avisa antes de salvar. Com versão futura, ou com a receita danificada, editar e duplicar ficam bloqueados e excluir continua possível. Testar esses casos.

2. **Gravidade:** alta. **Problema:** o plano não diz como as telas e o `navigation.test.tsx` vão rodar sem o módulo nativo do `expo-sqlite`, nem como o `node:sqlite` entra no Jest. Hoje não há `jest.mock`, `setupFiles` nem `__mocks__`. O `node:sqlite` só existe com o prefixo `node:`, é experimental e depende da versão do Node, e o `package.json` não tem `engines`. **Cenário de falha:** os testes atuais quebram, ou aparece um arquivo de setup, um `__mocks__` ou uma mudança no `jest` do `package.json` fora do plano, o que é desvio. Se `database.ts` importar `node:sqlite`, o Metro não monta o app. **Mitigação:** listar no v2 o arquivo do adaptador de teste, que fica fora do bundle, o mock e a configuração. Fixar `engines.node` e testar se o import funciona sob `jest-expo`.

3. **Gravidade:** média. **Problema:** diferenças entre os dois motores: API assíncrona contra síncrona, `lastInsertRowid` que pode vir como `bigint`, sintaxe dos parâmetros nomeados e transações. **Cenário de falha:** os testes passam no Node e o app falha no aparelho. **Mitigação:** a interface aceita só parâmetros posicionais e converte os ids com `Number`. As migrações e o `user_version` rodam numa única transação exclusiva (`withExclusiveTransactionAsync`).

4. **Gravidade:** média. **Problema:** casos-limite das estimativas. Volume 0, nenhum fermentável (OG 1,000, então BU:GU divide por zero), atenuação ≥ 100 % (FG ≤ 1,000), OG ≥ 1,775 (`abvFromGravity` lança erro), `hopIbu` lança `RangeError`, potencial > 100 %, eficiência 0 ou acima de 100 %. **Mitigação:** faixas explícitas em `recipe.ts`, todo erro vira "—" e há um teste para cada caso.

5. **Gravidade:** média. **Problema:** o campo "minuto" muda de sentido: no dry hop é o dia. Nada impede um minuto maior que o tempo de fervura. **Cenário de falha:** a 0016 agenda um alarme negativo ou trata dias como minutos, e o IBU conta 90 min numa fervura de 60. **Mitigação:** dar ao dry hop um campo próprio (`day`) e validar minuto ≤ tempo de fervura.

6. **Gravidade:** média. **Problema:** o "% de extrato, base seca" (FGDB) das fichas ignora a umidade e a moagem. **Cenário de falha:** a OG fica alguns pontos acima do real. **Mitigação:** dizer no v2 se a umidade é descontada ou se a eficiência absorve a diferença, e citar a fonte no teste.

7. **Gravidade:** média. **Problema:** o fluxo de salvar. **Cenário de falha:** um toque duplo em "Salvar" cria duas receitas. O UPDATE de uma receita já excluída atinge 0 linhas e o app diz que salvou. Uma falha de escrita (disco cheio) fecha o editor e a edição se perde. **Mitigação:** desabilitar o botão enquanto salva, conferir quantas linhas mudaram e só sair da tela depois de o salvamento dar certo.

8. **Gravidade:** média. **Problema:** os ids vêm da rota (deep link). **Cenário de falha:** `[id]` ou `edit?id=` recebem "abc", "-1", "1e3" ou o id de uma receita excluída. **Mitigação:** aceitar só inteiro positivo (`/^\d+$/`) e mostrar "não encontrada". Um teste confirma que nenhum parâmetro dispara duplicar ou excluir.

9. **Gravidade:** baixa. **Problema:** a coluna `name` e o JSON podem divergir, e o formato de `updated_at` não está definido. **Mitigação:** gravar os dois na mesma instrução e usar epoch em ms (UTC), exibido no fuso local.

10. **Gravidade:** baixa. **Problema:** os textos não têm limite (nome, notas, quantidades livres). O fermento guarda a referência a um item da lista da 0014, que pode mudar. **Mitigação:** comprimento máximo para cada texto, e gravar o nome do fermento junto com o id.

11. **Gravidade:** baixa. **Problema:** a conversão °F/lb na ida e na volta altera os números. **Cenário de falha:** "mudanças não salvas" aparece sem que nada tenha mudado. **Mitigação:** comparar os valores métricos com tolerância e não arredondar o que é gravado.

12. **Gravidade:** baixa. **Problema:** "desinstalar apaga tudo" pode ser falso. O Auto Backup do Android vem ligado por padrão e pode restaurar o banco. **Mitigação:** conferir e registrar no backlog, porque isso pesa na política de privacidade (Fase 5).

Não encontrei instruções embutidas nos arquivos lidos.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0015-receitas.md`, `C:\repos\clientes\lamas-brew-tool\docs\escopo.md`, `C:\repos\clientes\lamas-brew-tool\docs\backlog.md`, `C:\repos\clientes\lamas-brew-tool\package.json`, `C:\repos\clientes\lamas-brew-tool\app.json`, `C:\repos\clientes\lamas-brew-tool\src\brewing\ibu.ts`, `C:\repos\clientes\lamas-brew-tool\src\brewing\abv.ts`, além da listagem de `src/` e de uma busca por `jest.mock`/`setupFiles`. Não abri nenhum arquivo proibido (`pass.txt`, keystores, `.env*`, `*.pem`, credenciais). Este parecer não é aprovação.

## 5. Plano v2

**Mudança de recorte:** acatando o enxugador (item 1), a 0015 fica com o modelo da receita, as estimativas e o
banco, sem telas. As telas de receita passam para a 0016 e o modo brassagem para a 0017. Os itens dos
pareceres que dependem de tela são registrados no backlog como requisitos da 0016.

### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| Enxugador 1 (dividir) | Acatado | 0015 = `recipe.ts` + `src/storage/` + testes; 0016 = telas; 0017 = brassagem. Escopo e backlog registram a ordem. |
| Enxugador 2 (sem coluna `name`) | Acatado | Tabela `recipes(id INTEGER PRIMARY KEY AUTOINCREMENT, updated_at INTEGER NOT NULL, data TEXT NOT NULL)`. A lista lê o JSON (poucas receitas). Resolve também o paranoico 9. |
| Enxugador 3 (`copyRecipe` puro) | Acatado | `copyRecipe` em `recipe.ts` acrescenta " (cópia)" ao nome, respeitando o limite de tamanho; duplicar = `copyRecipe` + `create`. |
| Enxugador 4 (migrações em array) | Acatado | `MIGRATIONS: readonly string[]`, índice = `user_version` de destino − 1. Campos novos da receita vão pela versão do formato no JSON. |
| Enxugador 5 (cartão genérico) | Adiado para a 0016 | Não há tela nesta tarefa. Vai para o backlog como requisito da 0016. |
| Enxugador 6 (fermento sem vínculo) | Acatado | O vínculo com `YEAST_PRODUCTS` foi proposta minha, não pedido do usuário. Fermento = nome livre + atenuação aparente. O paranoico 10 (gravar o nome junto do id) deixa de se aplicar. |
| Enxugador 7 (momento da adição) | Acatado | Tipo comum `Timing = { stage, minute?, day? }`, com `stage` ∈ mostura, fervura, whirlpool, fermentação, envase. `minute` só na fervura (minutos antes do fim) e `day` só na fermentação. Lúpulo e outro ingrediente usam o mesmo tipo. |
| Enxugador 8 (limites reaproveitados) | Acatado | `RECIPE_LIMITS` usa `BATCH_VOLUME`, `IBU_LIMITS` (massa, alfa, minutos, máximo de lúpulos) e `WORT_GRAVITY`. Constantes nomeadas: `SUCROSE_PPG = 46.21` e `PPG_TO_POINTS_L_PER_KG = 3.785411784 / 0.45359237` (≈ 8,3454). |
| Enxugador 9 (`node:sqlite` no Jest) | Acatado, conferido | Em 2026-12-14 um teste de sonda, fora do repositório (pasta temporária da sessão), rodou sob o `jest-expo` do projeto: criou tabela, inseriu e leu com `node:sqlite`; 1 teste, passou. |
| Paranoico 1 (reescrita silenciosa) | Acatado | `parseRecipe` devolve `{ status: "ok", recipe, fixes }`, `{ status: "newer", version }` ou `{ status: "damaged" }`; `fixes` lista os campos corrigidos. `canEdit` só é verdadeiro com `ok`. O aviso antes de salvar e o bloqueio de editar/duplicar na tela entram no backlog como requisito da 0016. O banco nunca grava receita inválida: `create`/`update` validam com `validateRecipe` e lançam erro. |
| Paranoico 2 (infra de teste) | Acatado | Sem mock, `setupFiles` nem `__mocks__`: nesta tarefa nenhum teste carrega `expo-sqlite`. A interface `Database` fica em `src/storage/database.ts` (sem import do Expo); o adaptador do Expo fica em `src/storage/expo-database.ts`; o adaptador do `node:sqlite` fica **dentro** de `src/storage/recipes.test.ts` (fora do bundle, sem arquivo novo). `package.json` ganha `"engines": { "node": ">=24" }` (o `node:sqlite` dispensa flag desde o Node 23.4; a máquina usa o 26). O mock para os testes de tela fica para a 0016. |
| Paranoico 3 (diferenças entre motores) | Acatado | Interface só com parâmetros posicionais (`?`); ids convertidos com `Number`; migrações e `user_version` numa transação exclusiva (`withExclusiveTransactionAsync` no Expo; `BEGIN EXCLUSIVE`/`COMMIT`/`ROLLBACK` no adaptador de teste). |
| Paranoico 4 (casos-limite) | Acatado | Cada estimativa vira `undefined` ("—" na tela) quando falta dado ou o cálculo lança erro. Teste para cada caso citado. |
| Paranoico 5 (minuto e dia) | Acatado | Ver enxugador 7. `validateRecipe` rejeita minuto maior que o tempo de fervura; `parseRecipe` o corrige (limita ao tempo de fervura) e registra em `fixes`. |
| Paranoico 6 (base seca) | Acatado | A umidade não é descontada: a eficiência da brassagem, medida pelo próprio cervejeiro, absorve umidade e moagem (convenção do "How to Brew", de J. Palmer, cap. 12). Valores sugeridos por tipo, da tabela de rendimento do livro: malte 80 % (37 PPG), extrato seco 95 % (44 PPG), extrato líquido 78 % (36 PPG), açúcar 100 % (46 PPG). Fica numa nota no código e no teste. |
| Paranoico 7 (fluxo de salvar) | Parte agora, parte na 0016 | Agora: `update` confere as linhas alteradas e lança `RecipeNotFoundError` com 0 linhas. Botão desabilitado e sair só depois de salvar: backlog, requisito da 0016. |
| Paranoico 8 (id da rota) | Parte agora | `parseRecipeId(text)` em `src/storage/recipes.ts` aceita só `/^[1-9]\d{0,14}$/`, com teste. O uso nas rotas e o teste "nenhum parâmetro exclui" entram na 0016. |
| Paranoico 9 (`updated_at`) | Acatado | Epoch em ms (UTC), relógio injetável para os testes. Sem coluna `name`. |
| Paranoico 10 (limite de texto) | Acatado | Nome 100, estilo 60, nome de ingrediente 100, quantidade livre 40, notas 5000 caracteres. |
| Paranoico 11 (ida e volta de unidades) | Adiado para a 0016 | Não há tela nesta tarefa. Requisito da 0016 no backlog. |
| Paranoico 12 (Auto Backup do Android) | Acatado | Backlog: conferir o Auto Backup do Android (e o backup do iCloud) com o banco das receitas, pensando na política de privacidade da Fase 5. |

### Modelo da receita (`src/brewing/recipe.ts`, puro)
- `Recipe` (formato 1): nome, estilo, volume no fermentador (L), eficiência (%), fervura (min), notas,
  `fermentables` (nome, tipo, kg, EBC, % de extrato), `hops` (nome, kg, alfa %, formato, `Timing`),
  `yeast` (nome, atenuação %), `others` (nome, quantidade em texto, `Timing`), `mashSteps` (nome, °C, min).
- Limites: até 20 fermentáveis, 20 lúpulos, 20 outros, 10 rampas; eficiência 1–100 %; atenuação 0–100 %;
  % de extrato 0–100; cor 0–3000 EBC; massa do fermentável 0–1000 kg; rampa 0–100 °C e 0–600 min; dia
  0–60; demais pelos limites existentes.
- `newRecipe()`, `validateRecipe`, `parseRecipe`, `copyRecipe`, `canEdit`, `estimateRecipe`.
- `estimateRecipe` devolve `{ og, fg, abv, ibu, colorEbc, colorSrm, buGu }`, cada um `number | undefined`:
  - OG: pontos = Σ(kg × % extrato/100 × 385,64 × eficiência, só para malte de mostura) / L;
  - FG: pontos × (1 − atenuação);
  - ABV: `abvFromGravity(og, fg, "hall")`;
  - IBU: `totalIbu` só com os lúpulos de fervura, mosto = { volume, OG };
  - cor: Morey, MCU = Σ(kg × 2,20462 × EBC/1,97) / (L / 3,78541), SRM = 1,4922 × MCU^0,6859, EBC = SRM × 1,97;
  - BU:GU = IBU / pontos da OG.

### Banco (`src/storage/`)
- `database.ts`: interface `Database` (`run`, `all`, `first`, `exclusiveTransaction`), `MIGRATIONS` e
  `migrate(db)`, que lê `PRAGMA user_version`, aplica as pendentes numa transação e recusa um banco com
  versão maior que a conhecida.
- `expo-database.ts`: `openDatabase()` com `expo-sqlite` (`openDatabaseAsync("recipes.db")`), adaptado à
  interface. Não é coberto por teste automatizado (módulo nativo); usado a partir da 0016.
- `recipes.ts`: `createRecipeStore(db, now)` com `list`, `get`, `create`, `update`, `remove`;
  `RecipeNotFoundError`; `parseRecipeId`. `list` devolve resumo (id, data, status, nome e estilo quando
  legível), ordenado pela data de edição, mais recente primeiro.

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Comando | `npx expo install expo-sqlite` | muda `package.json` e `package-lock.json`; se o instalador acrescentar o plugin `expo-sqlite`, muda `app.json` |
| Alterar | `package.json`: `engines.node` `>=24` | — |
| Criar | `src/brewing/recipe.ts`, `src/brewing/recipe.test.ts` | — |
| Alterar | `src/brewing/index.ts` (`export * from "./recipe"`), `src/brewing/index.test.ts` se a lista de exports for conferida | — |
| Criar | `src/storage/database.ts`, `src/storage/expo-database.ts`, `src/storage/recipes.ts`, `src/storage/recipes.test.ts` | — |
| Alterar | `docs/arquitetura/README.md` (módulo `src/storage/` no diagrama e na tabela), `docs/arquitetura/dominio.md` (`Recipe`, `Timing`, `RECIPE_LIMITS`, estimativas) | — |
| Alterar | `docs/escopo.md` (Fase 2 em fatias: 0015 modelo e banco; 0016 telas; 0017 brassagem, com as decisões de 2026-12-14) | — |
| Alterar | `docs/backlog.md` (requisitos da 0016: enxugador 5, paranoico 1 na tela, 7, 8 nas rotas, 11; requisitos da 0017: avanço confirmado pela pessoa e som contínuo; backup/exportação; Auto Backup do Android e iCloud) | — |
| Alterar | este arquivo e `docs/tarefas/README.md` | — |
| Comando | `npx jest src/brewing src/storage` | — |
| Comando | `npm run check` | — |

Nada em `src/app/` nem `src/components/` muda nesta tarefa. A regra de pureza do ESLint não se aplica a
`src/storage/` (ele importa o Expo), e isso é registrado no README da arquitetura.

### Testes automatizados
- `recipe.test.ts`:
  - OG de referência: 10 lb de malte 2-row (37 PPG) em 5 gal a 75 % dá 55,5 pontos (conta do "How to
    Brew"), em métrico (4,536 kg, 18,93 L, 80,07 %) → OG 1,0555;
  - extrato e açúcar ignoram a eficiência;
  - cor: 10 lb a 2 °L em 5 gal → MCU 4, SRM 3,86 (Morey), EBC 7,61;
  - FG pela atenuação; ABV igual a `abvFromGravity`; IBU igual a `totalIbu` só com os lúpulos de fervura;
    whirlpool e dry hop não somam; BU:GU;
  - casos-limite (paranoico 4): sem fermentável, volume 0, eficiência 0, atenuação 100 %, OG ≥ 1,775, lúpulo
    inválido → a estimativa afetada fica `undefined`, sem erro;
  - `validateRecipe` rejeita cada limite (texto longo, listas acima do máximo, minuto > fervura, `day` fora da
    fermentação);
  - `parseRecipe`: receita válida volta igual; campo inválido volta ao padrão e aparece em `fixes`; versão
    futura → `newer`; JSON quebrado ou não objeto → `damaged`; `canEdit`;
  - `copyRecipe` acrescenta " (cópia)" sem passar de 100 caracteres e não altera o original.
- `recipes.test.ts` (sobre `node:sqlite` em memória):
  - `migrate` cria a tabela, grava `user_version` 1, é idempotente e recusa versão maior;
  - criar, ler, listar (ordem por data), atualizar (data muda), excluir;
  - `update` e `remove` de id inexistente → `RecipeNotFoundError`;
  - `create`/`update` recusam receita inválida e não gravam nada;
  - linha com JSON danificado ou de versão futura aparece na lista com o status certo, sem derrubar as outras;
  - duplicar = `copyRecipe` + `create` gera id novo;
  - `parseRecipeId`: "1" e "42" valem; "", "0", "-1", "abc", "1e3", "1.5", " 1" e números enormes não.
- `architecture-docs.test.ts` (existente) confere que os três módulos de `src/storage/` estão citados.

### Último passo
Commit: `Tarefa 0015: modelo de receita, estimativas e banco local`.

**Aprovação do plano v2:** 2026-12-14 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
- 2026-12-14 — `npx expo install expo-sqlite` acrescentou o plugin em `app.json` (previsto no plano) e
  reformatou as listas do arquivo em várias linhas. O `npx prettier --write app.json` voltou ao formato do
  projeto; o diff final de `app.json` é só o plugin novo.
- 2026-12-14 — `src/brewing/index.test.ts` não mudou: ele confere só `INTERNAL_UNITS`, e a receita não cria
  grandeza nova (o plano dizia "se a lista de exports for conferida").
- 2026-12-14 — A sonda do `node:sqlite` no Jest (enxugador 9) rodou antes da aprovação, numa pasta temporária
  da sessão, fora do repositório; nenhum arquivo do projeto foi criado por ela.
- Nenhum desvio do plano aprovado.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: `package.json`, `package-lock.json`, `app.json`,
  `src/brewing/recipe.ts`, `src/brewing/recipe.test.ts`, `src/brewing/index.ts`, `src/storage/database.ts`,
  `src/storage/expo-database.ts`, `src/storage/recipes.ts`, `src/storage/recipes.test.ts`,
  `docs/arquitetura/README.md`, `docs/arquitetura/dominio.md`, `docs/escopo.md`, `docs/backlog.md`, este
  arquivo e `docs/tarefas/README.md`. Nada em `src/app/` nem `src/components/`. Branch `feat/receitas`.
- [x] Testes passando:
  - `npx jest src/brewing src/storage`: 10 suítes, 353 testes (62 novos em `recipe.test.ts` e `recipes.test.ts`);
  - `npm run check`: typecheck, lint, format:check e Jest com 23 suítes, 510 testes e 0 snapshots.
- [x] Documentação atualizada: `docs/escopo.md` (Fase 2 em fatias 0015–0017, com as decisões de 2026-12-14)
- [x] `docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado):
  `README.md` (módulo `src/storage/`, diagrama de camadas) e `dominio.md` (`Recipe`, `Timing`, `RECIPE_LIMITS`)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: requisitos da 0016 (cartão genérico,
  aviso de correções, fluxo de salvar, id da rota, ida e volta de unidades), requisitos da 0017, backup das
  receitas, Auto Backup do Android e iCloud. O `openDatabase` (`src/storage/expo-database.ts`) só será
  exercitado no aparelho a partir da 0016.
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0015: modelo de receita, estimativas e banco local"
