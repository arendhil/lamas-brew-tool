# 0006 — Conversor de unidades e leitura de números

- **Status:** fechada
- **Aberta em:** 2026-12-10

## 1. Contexto
Primeira fatia da Fase 1 (calculadoras). O legado tinha um conversor de unidades (temperatura, massa,
volume, pressão e cor; `docs/legado.md`, item 1) e lia os números com `convertToFloat`, que tem o bug B6.
Esta fatia cria a base que as próximas reaproveitam: a leitura de números digitados, a tabela de unidades
em `src/brewing/` e o menu de calculadoras na tela inicial.

## 2. Discussão
Decisões tomadas com o usuário em 2026-12-10 (perguntas no chat):
- **Fatiamento da Fase 1** em 5 tarefas, nesta ordem: (1) conversor de unidades + leitura de números +
  menu; (2) correção de temperatura do densímetro (B5); (3) ABV por densímetro; (4) refratômetro com WCF,
  absorvendo a tela redundante "correção de álcool"; (5) IBU Tinseth pela fórmula, com vários lúpulos.
  Carbonatação e inoculação entram depois, como fatias 6 e 7.
- **Unidades nas calculadoras:** cada campo deixa escolher a unidade (ex.: °C/°F). Internamente tudo
  continua métrico (`CLAUDE.md`, Convenções).

Análise do legado (`lamas-app-src/www/js/math.js`, funções `convertToFloat` e `unitConverterHandler`):
- **`convertToFloat` (B6), problemas além do sinal:** usa variáveis globais; com texto sem número devolve o
  valor da chamada anterior; aceita lixo ("12abc" vira 12); "1.000,5" vira 1 (lê só o primeiro grupo).
  - Proposta: `parseDecimal(texto)` puro, que aceita vírgula **ou** ponto como separador decimal (um só),
    sinal opcional, espaços nas pontas; sem separador de milhar; qualquer outra coisa devolve `null`
    (campo inválido), nunca um número "parecido".
- **Constantes do legado são aproximadas e às vezes não são inversas entre si:**
  - massa: 1 g = 0,002205 lb (o exato é 0,00220462…, erro de 0,02%);
  - pressão: psi → kgf/cm² usa 14,2233 e kgf/cm² → bar usa 1,019716213, então ida e volta não fecham;
  - cor: EBC = SRM × 1,97, mas SRM = EBC × 0,51 (o inverso exato é ÷ 1,97 ≈ × 0,5076); 10 SRM → 19,7 EBC
    → 10,05 SRM.
  - Proposta: cada grandeza tem uma unidade base métrica (°C, kg, L, bar, EBC) e cada unidade tem um par
    "para a base / da base" com as constantes exatas das definições (lb = 0,45359237 kg;
    oz = lb/16; gal EUA = 3,785411784 L; psi = 0,0689475729… bar; kgf/cm² = 0,980665 bar;
    EBC = SRM × 1,97). Assim ida e volta fecham. Os testes de paridade comparam com os valores do legado
    arredondados a 2 casas e, onde o legado diverge, usam o valor corrigido citando esta tarefa
    (`CLAUDE.md`, Paridade com o legado).
- **Negativos:** só fazem sentido em temperatura. Massa, volume, pressão (manométrica) e cor negativos
  são tratados como inválidos.
- **Exibição:** 2 casas decimais como no legado, com vírgula decimal (pt-BR). A formatação fica em
  `src/i18n/` (é questão de idioma), sem `Intl` para não depender do suporte do motor JS.
- **Componente de campo com unidade (valor + escolha da unidade):** só a fatia 2 vai usá-lo. Criar agora
  seria código sem uso. Proposta: o componente nasce na fatia 2; nesta fatia ficam só o parser e a tabela
  de unidades, que ele vai usar.

## 3. Proposta v1
**Lógica pura (`src/brewing/`, com testes):**
- `src/brewing/number.ts`: `parseDecimal(text): number | null` (regras acima) e
  `roundTo(value, decimals)`.
- `src/brewing/units.ts`: grandezas `temperature` (°C, °F), `mass` (kg, g, lb, oz), `volume` (L, mL,
  gal EUA), `pressure` (bar, psi, kgf/cm²) e `color` (EBC, SRM); `convert(value, from, to)`, tipado para
  só aceitar unidades da mesma grandeza; indicação de quais grandezas aceitam negativos.
- Testes: valores conhecidos das definições, ida e volta (A → B → A), paridade com o legado
  (2 casas), negativos, e o parser (vírgula, ponto, sinal, "-0,5", espaços, vazio, "1.000,5", "12abc",
  "1,2,3", "∞", "NaN" → `null`).

**Formatação (`src/i18n/`):** `formatDecimal(value, decimals)` com vírgula decimal; testes.

**Telas:**
- `src/app/converter.tsx` (rota `/converter`): uma seção por grandeza; em cada seção, um campo por
  unidade. Ao digitar num campo, os outros da mesma seção mostram o valor convertido (2 casas); o campo
  digitado mantém o texto como está. Texto inválido limpa os outros e mostra uma mensagem curta na seção.
  Teclado numérico (`keyboardType="decimal-pad"`). Os valores não são salvos (como no legado).
- `src/app/index.tsx`: o texto "em breve" vira o menu de calculadoras, por ora com um item
  ("Conversor de unidades"); o botão "Sobre" continua.
- `src/app/_layout.tsx`: título da tela do conversor via i18n.
- `src/i18n/pt-BR.ts`: textos novos (nomes das grandezas e unidades, mensagens de erro, menu).
- Teste de tela: navegar da tela inicial para o conversor e, digitando "100" em °C, ver "212,00" em °F;
  texto inválido mostra a mensagem.

**Documentação:** `docs/escopo.md` registra as 5 fatias da Fase 1, a decisão de unidade por campo e as
fatias 6 e 7 (carbonatação, inoculação).

**Sem dependências novas.** Branch: `feat/conversor-de-unidades`.

**Validação da v1:** 2026-12-10 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 está bem recortada: o componente de campo fica para a fatia 2 e não entra nenhuma dependência. Dá para enxugar em quatro pontos. A tabela de unidades pode ser só dados, sem pares de funções. O `roundTo` sobra. O parser deve ficar junto do formatador. E já existe `INTERNAL_UNITS`, que não pode virar uma segunda fonte de verdade.

1. **O que mudar:** em `units.ts`, cada unidade é só dado, `{ factor, offset? }` em relação à base (ex.: °F = `{ factor: 5/9, offset: -32 }`; lb = `{ factor: 0.45359237 }`). Um único `toBase`/`fromBase` genérico faz a conta, no lugar de um par "para a base / da base" escrito à mão em cada unidade. **Por quê:** o inverso sai da mesma constante, então a ida e volta fecha por construção. Isso elimina justamente a classe de bug do legado (14,2233 contra 1,019716213; 1,97 contra 0,51). Também são menos linhas, e a fatia 2 reaproveita a mesma tabela. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** `src/brewing/index.ts` já define `INTERNAL_UNITS` (L, kg, °C, SG). As unidades base da tabela nova têm que vir dessa constante, ou a constante passa a ser derivada da tabela. Não pode haver duas listas. **Por quê:** é duplicação e risco de as duas divergirem. A gravidade (SG) também deve entrar na mesma estrutura quando a fatia 2 ou 3 chegar. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** retirar `roundTo`. Nos testes de paridade com 2 casas, usar `toBeCloseTo(x, 2)`. Na tela, o arredondamento já acontece em `formatDecimal` (com `toFixed`). **Por quê:** a função não tem outro uso. Arredondar o valor e depois formatá-lo é passo duplo. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** levar `parseDecimal` para `src/i18n/`, num arquivo `number.ts` junto com `formatDecimal`, com um único arquivo de teste. Hoje a proposta separa os dois em `src/brewing/number.ts` e `src/i18n/`. **Por quê:** ler "1,5" e escrever "1,50" são o mesmo tema: o separador decimal do idioma. A própria v1 já usa esse critério para pôr a formatação em i18n. Com os dois juntos, `src/brewing/` fica só com números, e um 2º idioma muda um lugar só. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** a tela deve ser gerada a partir da tabela: um `QuantitySection` local em `converter.tsx`, mapeado sobre as grandezas, sem 5 seções escritas à mão. Esse componente não deve ir para `src/components/` agora. **Por quê:** fica com menos código, e uma grandeza nova (ex.: gravidade) entra sem mexer na tela. A extração fica para a fatia 2, quando houver um 2º uso. **Impacto:** médio. **Custo:** baixo.

6. **O que mudar:** a indicação de negativos deve ser um campo booleano por grandeza na própria tabela (`allowsNegative`), não uma lista à parte. **Por quê:** uma fonte só. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** a tipagem "mesma grandeza" deve sair da tabela `as const` com um tipo derivado (`UnitOf<Q>`), por exemplo `convert(quantity, value, from, to)`. Nada de sobrecargas nem tipos escritos à mão. **Por quê:** os tipos passam a seguir a tabela automaticamente. **Impacto:** baixo. **Custo:** baixo.

8. **O que mudar:** o passo de navegação Início → Conversor deve entrar como um 2º `it` em `src/__tests__/navigation.test.tsx`, que já existe. O comportamento do conversor (100 °C → 212,00 °F, texto inválido) fica num teste de tela próprio. **Por quê:** reaproveita a estrutura de `renderRouter` que já está pronta. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** o componente de campo adiado para a fatia 2, a ausência de dependências novas, o parser estrito que devolve `null`, as constantes exatas e o registro das fatias em `docs/escopo.md`.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0006-conversor-de-unidades.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\docs\legado.md (trechos)
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.ts
- C:\repos\clientes\lamas-brew-tool\src\i18n\index.ts
- C:\repos\clientes\lamas-brew-tool\src\i18n\pt-BR.ts
- C:\repos\clientes\lamas-brew-tool\src\app\index.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\_layout.tsx
- C:\repos\clientes\lamas-brew-tool\src\__tests__\navigation.test.tsx

### Paranoico
## Parecer do paranoico
A proposta é sólida no conceito (parser estrito e constantes exatas), mas tem um furo funcional: com `decimal-pad` não dá para digitar o sinal negativo, o que impede usar a correção do B6. Faltam também regras exatas de borda para o parser, o arredondamento e a formatação.

1. **Gravidade:** alta. **Problema:** `keyboardType="decimal-pad"` não tem a tecla "-" no iOS e, em muitos teclados Android, também não. **Cenário de falha:** o usuário não consegue digitar "-5" °C, e o teste de tela, que usa `fireEvent.changeText`, passa mesmo assim. A temperatura negativa existe só no papel. **Mitigação:** usar `numbers-and-punctuation` (iOS) / `numeric` nos campos de temperatura, ou um botão ±. Registrar no plano v2 a verificação manual em aparelho.

2. **Gravidade:** média. **Problema:** a lista de casos do parser está incompleta. Se a implementação usar `Number()`/`parseFloat`, aceita coisas indevidas: `Number("")`=0, `Number(" ")`=0, `Number("0x10")`=16, `Number("1e3")`=1000, `parseFloat("12abc")`=12. **Cenário de falha:** um campo vazio vira 0 °C → 32 °F na tela, e "1e3" vira 1000. **Mitigação:** whitelist por regex (`^[+-]?\d+([.,]\d+)?$` ou equivalente) e decisão explícita, com teste, para ".5", "5.", "5,", "+5", "-", "--1", "−1" (U+2212), espaço não separável, "1e3" e "0x10".

3. **Gravidade:** média. **Problema:** "1.000" é lido como 1. Para quem usa pt-BR, isso é mil. **Cenário de falha:** o usuário digita "1.000" g e vê 0,00 kg, sem nenhum aviso. É o mesmo tipo de leitura "parecida" que a proposta quer eliminar. **Mitigação:** decidir e testar explicitamente, e registrar a decisão na tarefa (por exemplo, aceitar e documentar, ou mostrar uma dica).

4. **Gravidade:** média. **Problema:** arredondamento e formatação sem `Intl`. `Math.round(1.005*100)/100` = 1; `toFixed` gera "1e+21" para valores ≥ 1e21; valores como -0,001 viram "-0,00". **Cenário de falha:** 31,999 °F aparece como "-0,00" °C, e um número enorme aparece como "1e+21". Os testes de paridade podem falhar ou passar por acaso em valores de fronteira. **Mitigação:** normalizar -0, definir um limite de magnitude (inválido acima de X) e incluir testes para 1,005, -0,001 e valores grandes.

5. **Gravidade:** média. **Problema:** valores pequenos e não nulos aparecem como "0,00" (1 g → lb, 1 mL → gal). Ao editar o campo convertido, a conta parte do valor arredondado. **Cenário de falha:** o usuário vê "0,00 lb" e entende que é zero. **Mitigação:** aceitar como no legado, mas registrar a decisão, ou usar mais casas ou casas significativas.

6. **Gravidade:** baixa. **Problema:** o comportamento da tela não está definido para o campo vazio (é erro ou só limpa?), para o negativo em massa (qual mensagem?) e para o zero absoluto (-500 °C é aceito?). A proposta também não diz se a regra de "aceita negativos" fica em `convert` ou na tela. **Mitigação:** campo vazio limpa sem mensagem; validar num único lugar; considerar o limite de -273,15 °C.

7. **Gravidade:** baixa. **Problema:** a constante do psi aparece truncada ("0,0689475729…") e o modelo "para a base / da base" precisa ser afim por causa da temperatura. **Cenário de falha:** uma constante digitada pela metade faz a ida e volta não fechar, e um modelo só com fatores quebra o °F. **Mitigação:** derivar psi = 0,45359237 × 9,80665 / 0,0254² Pa e usar funções, não fatores. Nos testes de ida e volta, usar `toBeCloseTo`, nunca igualdade exata.

8. **Gravidade:** baixa. **Problema:** `INTERNAL_UNITS` (`src/brewing/index.ts`, coberto por teste) não tem pressão nem cor, e a nova tabela define bases próprias. Ficam duas fontes da verdade. **Mitigação:** o plano v2 diz se `INTERNAL_UNITS` passa a derivar da tabela ou se é atualizado, e se o teste muda.

9. **Gravidade:** baixa. **Problema:** os "valores de referência do legado" não têm origem definida. **Cenário de falha:** alguém copia trechos de arquivos do legado ou inventa valores. **Mitigação:** listar na tarefa os pares de entrada e saída calculados a partir das fórmulas de `docs/legado.md`, sem copiar arquivos do legado.

10. **Gravidade:** baixa (processo). **Problema:** o plano v2 precisa listar todos os arquivos: os novos `*.test.ts(x)`, a remoção de `home.comingSoon`, `docs/escopo.md` e `docs/tarefas/README.md`. **Cenário de falha:** testes de snapshot gerariam `__snapshots__/` fora da lista, o que conta como desvio. **Mitigação:** proibir snapshots ou listar os arquivos gerados, e citar os comandos (`jest`, `tsc`, `lint`, `format:check`).

Não encontrei nenhuma instrução embutida nos arquivos lidos.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0006-conversor-de-unidades.md`, `docs\escopo.md`, `docs\legado.md` (linhas 40–109), `src\brewing\index.ts`, `src\brewing\index.test.ts`, `src\i18n\index.ts`, `src\i18n\index.test.ts`, `src\i18n\pt-BR.ts`, `src\app\index.tsx`, `src\app\_layout.tsx`, `src\__tests__\navigation.test.tsx`. Também fiz buscas em `app.json`/`tsconfig.json`/`.gitignore` (por "typedRoutes"). Não abri arquivos proibidos (`pass.txt`, keystores, `.env*`, `*.pem`, credenciais) nem o repositório legado.

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 — unidades como dados `{ factor, offset }` | Acatado | `base = (valor + offset) × factor`; o inverso sai da mesma constante. O modelo afim cobre o °F (°F: `offset −32`, `factor 5/9`), então a parte de P7 que pede funções é rejeitada. |
| E2 / P8 — uma fonte só para as unidades base | Acatado | `INTERNAL_UNITS` passa a ser derivado da tabela (base de cada grandeza): temperatura °C, massa kg, volume L, pressão bar, cor EBC. A gravidade (SG) sai por ora e volta como grandeza da tabela na fatia 2. O teste de `src/brewing/index.test.ts` é atualizado. |
| E3 — tirar `roundTo` | Acatado | Testes de paridade com `toBeCloseTo(x, 2)`; arredondamento só na formatação. |
| E4 — `parseDecimal` em `src/i18n/number.ts`, junto de `formatDecimal` | Acatado | Um arquivo de teste: `src/i18n/number.test.ts`. |
| E5 — tela gerada a partir da tabela | Acatado | `QuantitySection` local em `converter.tsx`, mapeado sobre as grandezas. Rótulos via i18n com chaves derivadas dos ids (o typecheck acusa uma chave que falte). |
| E6 — `allowsNegative` na tabela | Acatado em outra forma | Cada grandeza tem um mínimo em unidade base (`minBase`): temperatura −273,15 °C (zero absoluto, P6); as demais 0. Uma função `validate` em `units.ts` é o único lugar da regra. |
| E7 — `UnitOf<Q>` derivado da tabela `as const` | Acatado | `convert(quantity, value, from, to)`. |
| E8 — navegação no teste existente + teste de tela próprio | Acatado | 2º `it` em `navigation.test.tsx`; `src/__tests__/converter.test.tsx` novo. |
| P1 — `decimal-pad` sem tecla "-" | Acatado | Campos de grandezas com mínimo negativo usam `numbers-and-punctuation` no iOS e `numeric` no Android; as demais, `decimal-pad`. Não há aparelho nem emulador nesta máquina: a verificação em aparelho fica com o usuário (Expo Go). Se não for feita até o fechamento, vira item no backlog. |
| P2 — parser por whitelist | Acatado | Depois de `trim()`, aceita só `^[+-]?(\d+([.,]\d*)?|[.,]\d+)$`, com no máximo 15 dígitos. "5," e "5." valem 5 (o usuário está no meio da digitação); ".5" e ",5" valem 0,5; "+5" vale 5. Vazio, "-" e "+" sozinhos devolvem "vazio" (a tela limpa os outros campos sem mensagem). Devolvem inválido: "--1", "−1" (U+2212), "1e3", "0x10", "12abc", "1,2,3", "1.000,5", "Infinity", "NaN". O espaço não separável nas pontas é removido pelo `trim()`. |
| P3 — "1.000" lido como 1 | Acatado como decisão registrada | Ponto e vírgula são sempre separador decimal; não há separador de milhar (os teclados numéricos do Android só têm ponto). "1.000" vale 1, com teste. A tela mostra a dica "Use vírgula ou ponto para os decimais, sem separador de milhar". |
| P4 — arredondamento, −0 e valores enormes | Acatado | `formatDecimal` troca −0 por 0 ("−0,001" → "0,00"). Entradas com módulo acima de 1 000 000 000 são recusadas por `validate` ("valor grande demais"), o que mantém o `toFixed` longe da notação exponencial. O arredondamento segue o `toFixed` (1,005 → "1,00", representação binária), igual ao legado, com teste que documenta isso. |
| P5 — valores pequenos aparecem como "0,00" | Acatado | Com 0 < módulo < 0,005, a formatação usa casas suficientes para 3 algarismos significativos, até 6 casas (1 g → "0,00220" lb). Abaixo disso, mostra "0,00". Editar um campo convertido parte do valor mostrado, como no legado (registrado). |
| P6 — comportamento da tela nos casos de borda | Acatado | Vazio limpa sem mensagem; inválido: "Número inválido"; abaixo do mínimo: "Não pode ser negativo" (ou "Abaixo do zero absoluto" na temperatura); acima do limite: "Valor grande demais". Os outros campos ficam vazios em todos esses casos. |
| P7 — constantes truncadas | Acatado | Constantes escritas como expressões das definições: lb = 0,45359237 kg; oz = lb/16; gal = 3,785411784 L; psi = 0,45359237 × 9,80665 / 0,0254² / 100 000 bar; kgf/cm² = 0,980665 bar; SRM = 1,97 EBC; °F com 5/9 e −32. Ida e volta com `toBeCloseTo`. |
| P9 — origem dos valores de referência | Acatado | Pares abaixo, calculados das fórmulas e constantes de `docs/legado.md` (item 1), sem copiar arquivos do legado. |
| P10 — listar arquivos e proibir snapshots | Acatado | Nenhum teste de snapshot. Lista e comandos abaixo. |

### Valores de referência (paridade, 2 casas)
Legado calculado com as constantes de `docs/legado.md`; "novo" com as constantes exatas.

| Conversão | Legado | Novo | Observação |
|---|---|---|---|
| 100 °C → °F | 212 | 212 | |
| −40 °C → °F | −40 | −40 | |
| 68 °F → °C | 20 | 20 | |
| 1 kg → oz | 35,27 | 35,27 | |
| 100 g → oz | 3,53 | 3,53 | |
| 1 oz → g | 28,35 | 28,35 | |
| 1 lb → kg | 0,45 | 0,45 | |
| 1 kg → lb | 2,21 | 2,20 | corrigido: 1 lb = 0,45359237 kg (o legado usa 0,002205 lb/g) |
| 1 lb → g | 453,51 | 453,59 | corrigido: idem |
| 1 gal → L | 3,79 | 3,79 | |
| 10 L → gal | 2,64 | 2,64 | |
| 1 bar → psi | 14,50 | 14,50 | |
| 1 bar → kgf/cm² | 1,02 | 1,02 | |
| 30 psi → bar | 2,07 | 2,07 | |
| 30 psi → kgf/cm² | 2,11 | 2,11 | |
| 1 kgf/cm² → psi | 14,22 | 14,22 | |
| 1 kgf/cm² → bar | 0,98 | 0,98 | |
| 10 SRM → EBC | 19,70 | 19,70 | |
| 20 EBC → SRM | 10,20 | 10,15 | corrigido: SRM = EBC / 1,97 (o legado usa × 0,51, que não é o inverso) |
| 40 EBC → SRM | 20,40 | 20,30 | corrigido: idem |

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c feat/conversor-de-unidades` | nenhum |
| Criar | `src/brewing/units.ts`, `src/brewing/units.test.ts` | — |
| Alterar | `src/brewing/index.ts` (`INTERNAL_UNITS` derivado da tabela), `src/brewing/index.test.ts` | — |
| Criar | `src/i18n/number.ts`, `src/i18n/number.test.ts` | — |
| Alterar | `src/i18n/pt-BR.ts` (textos novos; sai `home.comingSoon`) | — |
| Criar | `src/app/converter.tsx` | — |
| Alterar | `src/app/index.tsx` (menu de calculadoras), `src/app/_layout.tsx` (título do conversor) | — |
| Alterar | `src/__tests__/navigation.test.tsx` (2º `it`) | — |
| Criar | `src/__tests__/converter.test.tsx` | — |
| Alterar | `docs/escopo.md` (5 fatias, unidade por campo, fatias 6 e 7) | — |
| Alterar | `docs/tarefas/0006-conversor-de-unidades.md`, `docs/tarefas/README.md` | — |
| Alterar, se preciso | `docs/backlog.md` (só se a verificação em aparelho ficar pendente) | — |
| Verificar | `npm run check` (tsc, expo lint, prettier --check, jest) | `.expo/cache/eslint/` (ignorado) |
| Verificar | `git status` bate com esta lista | nenhum |
| Commit | ver "Último passo" | — |

### Testes automatizados
- `units.test.ts`: tabela de referência acima (legado e corrigidos); ida e volta A → B → A em todas as
  unidades (`toBeCloseTo`); `validate` com mínimo (−273,15 °C aceito, −273,16 recusado, massa −1 recusada,
  0 aceito) e limite de magnitude.
- `number.test.ts`: todos os casos de P2 e P3 do parser; `formatDecimal` com vírgula, −0,001 → "0,00",
  1,005 → "1,00", valores pequenos (0,0022046 → "0,00220"; 0,0000001 → "0,00"), negativos e 999 999 999.
- `index.test.ts` (brewing): `INTERNAL_UNITS` derivado da tabela.
- `converter.test.tsx`: "100" em °C mostra "212,00" em °F; "-40" em °C mostra "-40,00" em °F;
  "abc" mostra "Número inválido" e limpa os outros; "-1" em kg mostra "Não pode ser negativo"; vazio limpa
  sem mensagem.
- `navigation.test.tsx`: Início → "Conversor de unidades" leva a `/converter`.
- Nenhum snapshot.

### Último passo
Commit: `Tarefa 0006: conversor de unidades e leitura de números`.

**Aprovação do plano v2:** 2026-12-10 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
### 2026-12-10 — D1: contradição no plano v2 sobre "−0,001"
- **O que aconteceu:** ao implementar `formatDecimal`, as duas regras aprovadas se chocam. A linha P4 diz
  "−0,001" → "0,00", mas a linha P5 manda mostrar 3 algarismos significativos quando 0 < módulo < 0,005,
  o que dá "−0,00100" para −0,001. A lista de testes repete o exemplo da P4. As duas não podem valer ao
  mesmo tempo.
- **Estado:** trabalho parado. Já feito, dentro do plano: branch, `src/brewing/units.ts` e teste,
  `src/brewing/index.ts` e teste, `src/i18n/number.ts` e teste (este com o exemplo da P5). Ainda não
  feito: tela, menu, textos, testes de tela, `docs/escopo.md`.
- **Plano v2.1 (proposto):** muda só este ponto.
  - A regra da P5 vale também para negativos: −0,001 → "−0,00100".
  - A normalização de −0 (P4) vale quando o resultado arredondado é zero: −0 → "0,00" e
    −0,0000001 → "0,00" (abaixo de 6 casas).
  - O teste de `formatDecimal` usa esses exemplos no lugar de "−0,001 → 0,00".
  - Nenhum arquivo ou comando novo.
- **Aprovação do plano v2.1:** 2026-12-10 — "Aprovado"
- **Resolução:** implementado conforme a v2.1; trabalho retomado.

### 2026-12-10 — Nota: formatação com Prettier
Rodei `npx prettier --write src` antes do `npm run check` para formatar os arquivos escritos nesta tarefa.
O comando não estava escrito no plano, mas só reformatou arquivos da lista (`units.ts`, `units.test.ts`,
`number.ts`, `converter.test.tsx`) e não gerou arquivo nenhum. Registro para transparência.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: `src/brewing/units.ts` e `units.test.ts`,
  `src/brewing/index.ts` e `index.test.ts`, `src/i18n/number.ts` e `number.test.ts`, `src/i18n/pt-BR.ts`,
  `src/app/converter.tsx`, `src/app/index.tsx`, `src/app/_layout.tsx`, `src/__tests__/navigation.test.tsx`,
  `src/__tests__/converter.test.tsx`, `docs/escopo.md`, `docs/backlog.md`, este arquivo e
  `docs/tarefas/README.md` (`git status` conferido).
- [x] Testes passando: `npm run check` (typecheck, lint com as regras de pureza, format:check ok;
  Jest 7 suítes, 137 testes passando, nenhum snapshot).
- [x] Documentação atualizada (`docs/escopo.md`: fatias da Fase 1 e unidade por campo)
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): não há.
- [x] Erros e revisões registrados (D1 e a nota do Prettier)
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: verificação do teclado num
  aparelho (paranoico item 1).
- [x] Status "fechada"
- [x] Commit feito: hash informado na mensagem de fechamento.
