# 0010 — Refratômetro com WCF

- **Status:** fechada
- **Aberta em:** 2026-12-11

## 1. Contexto
Fatia 4 da Fase 1 (`docs/escopo.md`): converter leituras do refratômetro (°Brix) em densidade, com o
fator de correção do mosto (WCF), e estimar a FG e o ABV de cerveja fermentando. A fatia absorve a tela
"Correção de álcool" do legado, que fazia a mesma conta sem mostrar o ABV (`docs/legado.md`, itens 3 e 4;
bug B7).

## 2. Discussão
**O legado** (`refractometerCorrection` em `lamas-app-src/www/js/math.js`, lido só como referência):
- OG = 1 + 4·Brix_OG/1000 (aproximação linear);
- FG pela fórmula cúbica antiga: 1,001843 − 0,002318474·Bo − 0,000007775·Bo² − 0,000000034·Bo³
  + 0,00574·Bf + 0,00003344·Bf² + 0,000000086·Bf³;
- ABV por Hall; sem WCF; arredonda para 5 casas.

Execução das funções do legado em node (2026-12-11):

| Brix OG | Brix FG | OG | FG | ABV |
|---|---|---|---|---|
| 10 | 5 | 1,04 | 1,00739 | 4,28219 |
| 12 | 6 | 1,048 | 1,00851 | 5,24967 |
| 20 | 10 | 1,08 | 1,01292 | 9,36751 |

**Referências consultadas (2026-12-11):**
- Brewfather, documentação da ferramenta de refratômetro (docs.brewfather.app/tools/refractometer):
  Brix → SG por `SG = 1 + Brix/(258,6 − Brix·0,88)` (o 0,88 é 227,1/258,2), com o Brix já dividido pelo
  WCF; WCF padrão 1,04, faixa típica 1,02–1,06. A página não publica a fórmula da FG.
- Brewfather, ferramenta online (modo "cerveja fermentando", OG em SG, Brix e WCF): 8 casos consultados.
- Sean Terrill, "Refractometer FG Results" (seanterrill.com, 2011-04-07): coeficientes da cúbica
  conferidos na página:
  `FG = 1 − 0,0044993·RIi + 0,011774·RIf + 0,00027581·RIi² − 0,0012717·RIf² − 0,0000072800·RIi³ + 0,000063293·RIf³`
  (RIi e RIf em °Brix, divididos pelo WCF).
- Novotný, "Revisiting The Refractometer", Zymurgy 40(4), 48–54 (2017). **Coeficientes não confirmados numa
  fonte primária**: a busca só achou citações ao artigo. A forma quadrática que eu conheço
  (`FG = 1 + 1,335e-5·OB² − 3,239e-5·OB·FB + 2,916e-5·FB² − 2,421e-3·OB + 6,219e-3·FB`) fica a até 0,0008
  do Brewfather nos 8 casos, o que não basta como confirmação.
- O Brewer's Friend (que usa Novotný) pediu verificação anti-robô e não foi consultado.
- **Atualização (2026-12-11, depois da validação da v1): coeficientes de Novotný confirmados na fonte
  primária.** Petr Novotný, "Počítáme: Nová korekce refraktometru", blog Diversity (diversity.beer), 12 jan.
  2017. As fórmulas estão em imagens na página; li-as no navegador:
  - linear: `FG = −0,002349·Bxi + 0,006276·Bxf + 1`;
  - quadrática: `FG = 1,335·10⁻⁵·Bxi² − 3,239·10⁻⁵·Bxi·Bxf + 2,916·10⁻⁵·Bxf² − 2,421·10⁻³·Bxi + 6,219·10⁻³·Bxf + 1`;
  - Bxi e Bxf em °Brix já corrigidos pelo fator do refratômetro (o autor avisa para não confiar no 1,04
    genérico); o autor diz que a quadrática é a mais precisa (cerca de 0,001);
  - numa resposta a um comentário (2019), o autor diz que o texto saiu na Zymurgy.
  - A tabela da página ("17 °P", Bxi = 17) dá a quadrática com 3 casas; conferi em node (2026-12-11):
    os 9 casos, arredondados para 3 casas, batem com o publicado.

    | Bxf | 17 | 15 | 13,2 | 11,6 | 10,4 | 10 | 9,4 | 8,8 | 8,6 |
    |---|---|---|---|---|---|---|---|---|---|
    | FG publicada | 1,067 | 1,054 | 1,043 | 1,032 | 1,025 | 1,022 | 1,019 | 1,015 | 1,014 |
    | FG calculada | 1,06749 | 1,05429 | 1,04260 | 1,03238 | 1,02481 | 1,02230 | 1,01856 | 1,01484 | 1,01361 |

  - A coluna "Terrill" da mesma tabela não bate com a cúbica da página do Terrill (outra variante); não é
    usada.
  - Também conferido: o código público m-schmidt/BrewingComputations (`Refractometer.hs`) traz os mesmos
    coeficientes e cita esse blog.

**Comparação** (WCF 1,04, OG em Brix; ABV por Hall):

| Brix OG / FG | Legado FG / ABV | Terrill FG / ABV | Novotný FG / ABV |
|---|---|---|---|
| 10 / 5 | 1,0074 / 4,28 | 1,0100 / 3,74 | 1,0070 / 4,11 |
| 12 / 6 | 1,0085 / 5,25 | 1,0114 / 4,66 | 1,0085 / 5,03 |
| 15 / 7,5 | 1,0102 / 6,75 | 1,0131 / 6,17 | 1,0109 / 6,46 |
| 20 / 10 | 1,0129 / 9,37 | 1,0156 / 8,95 | 1,0149 / 9,05 |
| 24 / 12 | 1,0151 / 11,59 | 1,0174 / 11,42 | 1,0183 / 11,31 |

**Decisões do usuário (2026-12-11):**
- Fórmula da FG: **escolha na tela** (Terrill e Novotný).
- OG: **em Brix ou em SG** (Brix aplica o WCF; SG, vinda do densímetro, não).

**Pontos de projeto:**
- Uma tela só cobre os dois usos: com só a OG preenchida, mostra a densidade do mosto (é a "correção de
  álcool" do legado, que deixa de existir); com a FG em Brix, mostra também a FG estimada e o ABV.
- A FG é sempre lida em Brix (é o caso em que a correção de álcool faz sentido).
- Com a OG em SG, as fórmulas recebem a OG convertida para Brix pela inversa da conversão acima (sem WCF).
- ABV: reaproveita `abvFromGravity` da 0009 com Hall, sem um segundo seletor na tela (a escolha já é a da
  fórmula da FG).
- FG estimada maior que a OG (ex.: Brix final alto demais): erro na tela, como na 0009.
- Faixas: Brix de 0 a 40; WCF de 1,00 a 1,10 (padrão 1,04).

## 3. Proposta v1
- `src/brewing/units.ts`: nova grandeza `brix` (unidade única °Bx, mínimo 0), para os campos.
- `src/brewing/refractometer.ts` (novo, puro):
  - `REFRACTOMETER_LIMITS` (Brix 0–40, WCF 1,00–1,10, padrão 1,04);
  - `brixToGravity(brix)` e `gravityToBrix(sg)` (inversa, numérica ou fechada), sem WCF;
  - `FG_FORMULAS = ["novotny", "terrill"] as const` e `estimateFinalGravity(ogBrix, fgBrix, formula)`, com
    os dois Brix já divididos pelo WCF;
  - comentário com as fórmulas e as fontes.
  - **Condição:** Novotný só entra se os coeficientes forem confirmados numa fonte primária (artigo da
    Zymurgy ou código de quem o implementa citando o artigo) antes do plano v2. Sem isso, a v2 propõe só
    Terrill e o seletor fica para depois (backlog).
- `src/brewing/refractometer.test.ts`:
  - Brix → SG com os exemplos do Brewfather (10 → 1,040; 12 → 1,048; 15 → 1,061; 20 → 1,083);
  - ida e volta Brix ↔ SG;
  - Terrill com valores calculados a partir dos coeficientes da página do autor;
  - Novotný contra os 8 casos do Brewfather, com tolerância de 0,001 (se entrar);
  - valores do legado citados nos comentários, como comparação (a fórmula foi trocada, bug B7).
- `src/brewing/index.ts`: exporta `./refractometer`; `src/brewing/index.test.ts` e `units.test.ts`: grandeza
  `brix`.
- `src/app/refractometer.tsx` (tela nova): OG com escolha de fonte (refratômetro em °Bx ou densímetro em SG),
  FG em °Bx, WCF (começa em 1,04), seletor de fórmula da FG (`OptionButtons`); resultado: OG em SG, FG
  estimada e ABV; erro de FG > OG.
- `src/app/index.tsx`, `src/app/_layout.tsx`, `src/i18n/pt-BR.ts`.
- `src/__tests__/refractometer.test.tsx` e `navigation.test.tsx`.
- `docs/legado.md` (itens 3 e 4, B7) e `docs/escopo.md` (fatia 4 feita).
- Sem dependências novas. Branch `feat/refratometro-wcf`.

**Validação da v1:** "V1 validada" (usuário, 2026-12-11).

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta é enxuta e reaproveita bem a 0009. Há quatro ajustes que simplificam o código ou fecham lacunas. Nenhum deles mexe nas decisões do usuário.

1. **O que mudar:** em `gravityToBrix`, usar a inversa fechada em vez de deixar "numérica ou fechada" em aberto. A fórmula sai de `SG = 1 + B/(258,6 − 0,88·B)`: `B = 258,6·(SG−1) / (1 + 0,88·(SG−1))`. **Por quê:** fica numa linha, sem iteração nem tolerância de convergência. O teste de ida e volta passa a fechar quase exato. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** montar `estimateFinalGravity` no mesmo padrão de `src/brewing/abv.ts`: `FG_FORMULAS` como `as const` mais um `Record<FgFormula, (ogBx, fgBx) => number>`. A tela esconde o seletor quando `FG_FORMULAS.length === 1`. **Por quê:** a condição sobre Novotný fica sem custo. Se os coeficientes não forem confirmados, a v2 entrega só `["terrill"]`, sem mudar a assinatura nem a tela. Quando Novotný entrar, basta uma linha no Record e uma chave de i18n. Isso evita escrever duas versões do plano. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** a v1 não diz de que grandeza é o campo do WCF. `useQuantityField` exige uma `Quantity`, e `brix` com mínimo 0 não serve para ele. Sugiro definir na v2 uma única grandeza adimensional nova (ex.: `factor`, unidade "×", mínimo 0), com a faixa 1,00–1,10 vinda de `REFRACTOMETER_LIMITS`. **Por quê:** não convém improvisar um campo fora de `QuantityField`, que perderia a leitura de números da B6 e as mensagens de erro. Também não convém usar `gravity` para o WCF. A mesma grandeza pode servir a fatores futuros da Fase 2 (ex.: eficiência e atenuação, se o usuário quiser em fração). **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** para a fonte da OG, criar dois hooks (`ogBrix` com `brix` e `ogSg` com `gravity` e `HYDROMETER_LIMITS.reading`) e mostrar só o da fonte escolhida. Uma função pura `ogBrixFor(source, value, wcf)` em `refractometer.ts` devolve o Brix corrigido: divide pelo WCF quando a OG vem em Brix, chama `gravityToBrix` quando vem em SG. **Por quê:** essa regra fica testável em Jest puro e não espalhada no componente. A tela fica parecida com `abv.tsx`. Não tente pôr °Bx como unidade de `gravity`: `units.ts` só aceita conversões afins, e Brix ↔ SG não é afim. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** reaproveitar `finalAboveOriginal` e `abvFromGravity(og, fg, "hall")` sem nenhum wrapper novo, e não criar `abv` dentro de `refractometer.ts`. Os valores do legado ficam só em comentário, como já está proposto. **Por quê:** evita duplicar a guarda de FG > OG e o tratamento do −0. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar (próximas fases):** exportar `brixToGravity` e `gravityToBrix` como funções gerais, sem nada da tela no nome. **Por quê:** a Fase 2 (estimativas de OG/FG da receita) e a Fase 3 (medições reais por lote, que podem vir de refratômetro) vão precisar delas. Não construir nada além disso agora. **Impacto:** baixo. **Custo:** nenhum.

Não achei texto com instruções embutidas nos arquivos lidos.

**Já está bom:** a tela única absorvendo a "correção de álcool", nenhuma dependência nova, Hall sem segundo seletor e o escopo dos testes.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0010-refratometro-wcf.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\src\brewing\abv.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\hydrometer.ts
- C:\repos\clientes\lamas-brew-tool\src\app\abv.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx

### Paranoico
## Parecer do paranoico
Resumo: a proposta é coerente, mas tem quatro furos de lógica. As faixas de entrada não fecham entre si. As fórmulas cúbicas extrapolam para resultados absurdos sem que nada impeça. O teste do Novotný não detecta coeficientes errados. E o campo do WCF não tem grandeza definida.

1. **Gravidade:** alta. **Problema:** a faixa da OG em SG não foi definida. Se a tela reaproveitar `HYDROMETER_LIMITS.reading` (0,98–1,2), a conversão leva a um Brix fora da faixa da tarefa (0–40). **Cenário de falha:** OG 1,200 vira cerca de 44 °Bx pela inversa, fora da faixa. OG 0,990 vira Brix negativo, que entra nas cúbicas e gera FG e ABV sem sentido. **Mitigação:** faixa própria para a OG em SG, de 1,000 até `brixToGravity(40)` (≈1,179). Validar também o Brix convertido e testar os dois limites.

2. **Gravidade:** alta. **Problema:** as cúbicas e quadráticas foram ajustadas para mosto comum. Com combinações sem sentido físico, a única guarda prevista é "FG > OG". **Cenário de falha:** Terrill com Bo=40 e Bf=5 (WCF 1,04) dá FG ≈ 0,855 e ABV Hall ≈ 42 %, sem nenhum erro na tela. Outro caso: Bf = Bo = 10 (nada fermentou) dá FG ≈ 1,028 < OG e um ABV de cerca de 1,4 % inventado. **Mitigação:** erro quando o Brix final for maior que o Brix original (em modo SG, comparar com o Brix convertido). Erro ou aviso quando a FG estimada ficar abaixo de um piso, por exemplo 0,980. Testar esses casos.

3. **Gravidade:** média. **Problema:** o teste do Novotný com tolerância de 0,001 contra o Brewfather não detecta coeficientes errados. A própria tarefa diz que a forma conhecida já fica a até 0,0008 do Brewfather e que isso "não basta como confirmação". A condição de entrada também é ambígua: "código de quem o implementa citando o artigo" é fonte secundária, não primária. **Cenário de falha:** o coeficiente de um termo vem errado e o teste passa. **Mitigação:** a v2 deve dizer qual fonte confirmou os coeficientes, com data e trecho. O teste deve usar valores calculados dos coeficientes dessa fonte, com tolerância apertada (ex.: 1e-6), e manter o Brewfather só como sanidade.

4. **Gravidade:** média. **Problema:** o WCF não tem grandeza. `useQuantityField` exige uma `Quantity`, e a v1 só cria `brix`. **Cenário de falha:** na implementação aparece uma grandeza nova, por exemplo "ratio", em `units.ts`. Isso muda `INTERNAL_UNITS`/`baseSymbols`, testes e i18n fora do plano, ou seja, um desvio. **Mitigação:** a v2 deve dizer como o WCF é lido e listar todos os arquivos afetados. Também deve listar `converter.test.tsx`, para garantir que `brix` (e a grandeza do WCF, se houver) não aparece no conversor, como já se verifica para `gravity`.

5. **Gravidade:** média. **Problema:** troca de fonte da OG (°Bx ou SG) e leitura ambígua. **Cenário de falha:** em modo Brix, o usuário digita "1,050" achando que é SG. Isso vale 1,05 °Bx, é aceito e dá OG ≈ 1,004 sem aviso. Outro caso: o valor do campo oculto (fonte anterior) continua entrando na conta. **Mitigação:** a conta usa só o campo da fonte ativa, com teste de troca de fonte. Considerar um aviso para OG em Brix abaixo de, por exemplo, 2.

6. **Gravidade:** baixa. **Problema:** faltam definições. Não está dito qual é a fórmula padrão do seletor (`FG_FORMULAS` lista "novotny" primeiro). Não está dito em qual ordem o WCF é aplicado em cada modo. Não estão ditas as casas decimais da OG/FG exibidas nem do WCF. **Cenário de falha:** o padrão muda conforme Novotný entre ou não, e os testes de tela ficam frágeis. **Mitigação:** fixar na v2 o padrão, a ordem do WCF (dividir só os Brix lidos no refratômetro, nunca a OG vinda do densímetro) e o arredondamento, como na 0009 (conta sem arredondar e exibição com 3 casas e 1 casa).

7. **Gravidade:** baixa. **Problema:** processo. A v1 não lista comandos (jest, tsc, lint, criação da branch) nem arquivos gerados. O arquivo da tarefa e o README estão modificados em `main`, sem branch. **Mitigação:** a v2 lista os comandos e os artefatos e diz em que momento a branch é criada e esses dois arquivos são levados para ela.

Nenhuma instrução embutida (do tipo "aprovado" ou "ignore") foi encontrada nos arquivos lidos.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0010-refratometro-wcf.md`, `C:\repos\clientes\lamas-brew-tool\docs\legado.md` (linhas 60–114), `C:\repos\clientes\lamas-brew-tool\src\brewing\abv.ts`, `C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts`, `C:\repos\clientes\lamas-brew-tool\src\brewing\hydrometer.ts`, `C:\repos\clientes\lamas-brew-tool\src\app\abv.tsx`, `C:\repos\clientes\lamas-brew-tool\src\app\converter.tsx` (linhas 1–40). Também fiz buscas pontuais em `docs/`, `src/` e `src/components/quantity-field.tsx`. Não abri nenhum arquivo proibido (`pass.txt`, keystores, `.env*`, `*.pem`, credenciais) nem fiz buscas por termos sensíveis.

## 5. Plano v2
### Novotný entra
Os coeficientes foram confirmados na fonte primária (blog do autor, 2017-01-12; ver a atualização na
seção 2). Entra a forma **quadrática**, que o autor dá como a mais precisa. A linear não é oferecida.

### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 — inversa fechada | Acatado | `gravityToBrix(sg) = 258,6·(SG−1)/(1 + 0,88·(SG−1))`. Conferido em node: ida e volta de 12,3 °Bx fecha em 1e-14. |
| E2 — padrão de `abv.ts` | Acatado em parte | `FG_FORMULAS = ["novotny", "terrill"] as const` e `Record<FgFormula, …>`. Esconder o seletor com uma fórmula só fica de fora: Novotný entra, então são sempre duas. |
| E3 / P4 — grandeza do WCF | Acatado | Nova grandeza `factor` em `units.ts` (unidade única `x`, símbolo "×", mínimo 0). A faixa 1,00–1,10 vem de `REFRACTOMETER_LIMITS.wcf`. Arquivos afetados: `units.ts`, `units.test.ts`, `index.test.ts` (`INTERNAL_UNITS` ganha `brix: "°Bx"` e `factor: "×"`), `pt-BR.ts` (`quantity.brix`, `quantity.factor`), `converter.test.tsx`. As duas grandezas têm uma unidade só, então o filtro do conversor (`CONVERTIBLE`, 2 ou mais unidades) já as deixa de fora. O teste do conversor passa a conferir isso. |
| E4 / P5 — fonte da OG | Acatado | Dois campos: `ogBrix` (`brix`, 0–40, 1 casa) e `ogSg` (`gravity`, faixa própria, 3 casas). Só o campo da fonte ativa aparece e entra na conta. Uma função pura `ogBrixFor(source, value, wcf)` devolve o Brix corrigido: divide pelo WCF na fonte "brix" e chama `gravityToBrix` na fonte "sg", sem WCF. O aviso para OG em Brix abaixo de 2 fica de fora: 1,05 °Bx é uma leitura válida, e a tela mostra a OG em SG logo abaixo (1,004), o que já denuncia o engano. |
| E5 — reaproveitar `abv.ts` | Acatado | A tela usa `finalAboveOriginal` e `abvFromGravity(og, fg, "hall")`. `refractometer.ts` não calcula ABV. |
| E6 — funções gerais | Acatado | `brixToGravity` e `gravityToBrix` exportadas por `src/brewing/index.ts`. |
| P1 — faixa da OG em SG | Acatado | `REFRACTOMETER_LIMITS.ogGravity = { min: 1, max: brixToGravity(40) }` (≈1,17905). Assim o Brix convertido fica sempre em 0–40. Testados os dois limites e o valor acima de cada um. |
| P2 — extrapolação | Acatado | `estimateFinalGravity` lança `RangeError` se um Brix não for finito ou estiver fora de 0–40, ou se o Brix final corrigido passar do original. A tela confere antes e mostra o erro "O Brix final não pode ser maior que o original". Também há um piso: FG estimada abaixo de `REFRACTOMETER_LIMITS.minFinalGravity` (0,980) dá o erro "Combinação fora da faixa das fórmulas" e nenhum ABV. Conferido em node: 40/5 °Bx (WCF 1,04) dá Terrill 0,8550 e Novotný 0,9512, e os dois caem no erro. O caso Bf = Bo (nada fermentou) não é erro: as fórmulas dão FG pouco abaixo da OG e o ABV sai baixo. Isso é limite das fórmulas, não da conta, e fica registrado em `docs/legado.md`. A guarda "FG estimada > OG" continua, com a mensagem `abv.fgAboveOg`. |
| P3 — teste do Novotný | Acatado | Fonte, data e trecho na seção 2. O teste usa os 9 casos da tabela do autor (Bxi 17), com tolerância de meio milésimo (o autor publica 3 casas). Essa tolerância não pega um erro pequeno de coeficiente, então também há um caso calculado com os coeficientes publicados (Bxi 17, Bxf 8,6 → 1,0136058056), com tolerância de 1e-9. O Brewfather fica só como sanidade do Novotný (tolerância 0,001, 5 casos com OG em SG). |
| P6 — definições | Acatado | Padrão: Novotný (primeiro da lista). O WCF divide só os Brix lidos no refratômetro, nunca a OG vinda do densímetro. A conta usa os valores sem arredondar. A exibição mostra OG e FG com 3 casas e ABV com 1 casa, como na 0009. O WCF é digitado com 2 casas. |
| P7 — processo | Acatado | Ver "Arquivos e comandos". A branch é criada no primeiro passo e leva o arquivo da tarefa e o índice, que ainda não foram commitados. |

### Lógica (`src/brewing/refractometer.ts`)
- `REFRACTOMETER_LIMITS = { brix: {min 0, max 40}, wcf: {min 1, max 1.1}, defaultWcf: 1.04, ogGravity: {min 1, max brixToGravity(40)}, minFinalGravity: 0.98 }`.
- `brixToGravity(brix)`: `1 + B/(258,6 − 0,88·B)`. `gravityToBrix(sg)`: a inversa fechada. Nenhuma das duas usa WCF.
- `OG_SOURCES = ["brix", "sg"] as const` e `ogBrixFor(source, value, wcf)`.
- `FG_FORMULAS = ["novotny", "terrill"] as const` e `estimateFinalGravity(ogBrix, fgBrix, formula)`. Os dois
  Brix entram já corrigidos.
- `correctBrix(reading, wcf)`: divide pelo WCF e lança `RangeError` se o WCF estiver fora de 1,00–1,10.
- Comentário com as fórmulas e as fontes (Brewfather, Terrill 2011-04-07, Novotný 2017-01-12).

### Tela (`src/app/refractometer.tsx`)
- Fonte da OG (`OptionButtons`: "Refratômetro (°Bx)" e "Densímetro (SG)", começa em °Bx), campo da OG da
  fonte ativa, FG em °Bx, WCF (começa em 1,04) e fórmula da FG (`OptionButtons`, começa em Novotný).
- O campo WCF aparece nas duas fontes, porque a FG em Brix sempre usa o WCF.
- Resultados: "OG" (SG, 3 casas) já com a OG preenchida; "FG estimada" (3 casas) e "ABV" (1 casa e " %") com
  a FG preenchida. "—" quando falta o dado.
- Erros, nesta ordem: Brix final > original; FG abaixo do piso; FG estimada > OG.
- Hint explicando que a OG em Brix sozinha já dá a densidade do mosto e que o WCF depende do refratômetro.

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c feat/refratometro-wcf` (leva o arquivo da tarefa e o índice) | nenhum |
| Alterar | `src/brewing/units.ts` (grandezas `brix` e `factor`), `src/brewing/units.test.ts` | — |
| Criar | `src/brewing/refractometer.ts`, `src/brewing/refractometer.test.ts` | — |
| Alterar | `src/brewing/index.ts` (exporta `./refractometer`), `src/brewing/index.test.ts` (`INTERNAL_UNITS`) | — |
| Criar | `src/app/refractometer.tsx` | — |
| Alterar | `src/app/index.tsx` (menu), `src/app/_layout.tsx` (título), `src/i18n/pt-BR.ts` (textos e `quantity.brix`/`quantity.factor`) | — |
| Criar | `src/__tests__/refractometer.test.tsx` | — |
| Alterar | `src/__tests__/navigation.test.tsx` (rota `/refractometer`), `src/__tests__/converter.test.tsx` (`brix` e `factor` fora do conversor) | — |
| Alterar | `docs/legado.md` (itens 3 e 4 e B7: "no app novo"), `docs/escopo.md` (fatia 4 feita) | — |
| Alterar | `docs/tarefas/0010-refratometro-wcf.md`, `docs/tarefas/README.md` | — |
| Verificar | `npx jest src/brewing`, `npx jest src/__tests__`, `npm run typecheck`, depois `npm run check` | `.expo/cache/eslint/` (ignorado); nenhum snapshot |
| Verificar | `git status` e `git diff --stat`: só os arquivos acima; `package.json` e `package-lock.json` intactos | nenhum |
| Commit | ver "Último passo" | — |

### Testes automatizados
`src/brewing/refractometer.test.ts`:
- `brixToGravity` com os exemplos do Brewfather: 10 → 1,040, 12 → 1,048, 15 → 1,061 e 20 → 1,083 (meio
  milésimo); 0 → 1 exato.
- Ida e volta `gravityToBrix(brixToGravity(b))` para 0, 12,3 e 40 (1e-9).
- `ogBrixFor`: na fonte "brix", 12 com WCF 1,04 → 12/1,04; na fonte "sg", 1,048 dá o mesmo que
  `gravityToBrix(1,048)`, com qualquer WCF.
- Novotný: os 9 casos da tabela do autor (Bxi 17, meio milésimo) e o caso calculado à mão (1e-9).
- Terrill: dois casos calculados à mão a partir dos coeficientes da página do autor (1e-9).
- Sanidade contra o Brewfather (OG em SG, WCF 1,04, tolerância 0,001): 1,052/6,5; 1,040/5; 1,060/7;
  1,080/9; 1,100/11 °Bx.
- Bordas: Brix final > original lança; Brix fora de 0–40, `NaN` e WCF fora de 1,00–1,10 lançam; Brix final
  igual ao original não lança.
- Valores do legado (10/5, 12/6, 20/10) só em comentário, como comparação (fórmula trocada, B7).
- `FG_FORMULAS` começa por Novotný.

`src/brewing/units.test.ts` e `index.test.ts`: as grandezas `brix` e `factor` (unidade única, mínimo 0).

`src/__tests__/refractometer.test.tsx`:
- só a OG em °Bx → OG em SG, e "—" na FG e no ABV;
- OG e FG em °Bx → OG, FG e ABV com as casas e a vírgula decimal;
- troca de fórmula muda a FG; Novotný começa marcado;
- troca de fonte para SG: o campo em °Bx some, o valor dele não entra mais na conta, e a OG digitada em SG
  aparece na OG do resultado sem WCF;
- mudar o WCF muda a FG (fonte °Bx);
- Brix final > original mostra o erro; 40/5 °Bx mostra "fora da faixa"; nenhum dos dois quebra a tela;
- OG em SG nos limites (1,000 e 1,179) aceita, e acima de 1,180 mostra o erro do campo.

`src/__tests__/converter.test.tsx`: as grandezas `brix` e `factor` não aparecem no conversor.

`src/__tests__/navigation.test.tsx`: o menu abre `/refractometer`.

### Último passo
Commit: `Tarefa 0010: refratômetro com WCF`.

**Aprovação do plano v2:** 2026-12-11 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
- 2026-12-11 (depois da validação da v1, antes da v2): os coeficientes de Novotný foram confirmados no blog
  do autor; a seção 2 ganhou a atualização com a fonte e a tabela de conferência.
- 2026-12-11 (implementação, dentro do plano): `refractometer.ts` exporta também
  `finalBrixAboveOriginal(ogBrix, fgBrix)`, a comparação que a tela faz antes de chamar
  `estimateFinalGravity`, para as duas usarem a mesma regra (como `finalAboveOriginal` na 0009). A tela
  ganhou um teste a mais que o listado (WCF fora da faixa mostra o erro do campo e nenhum resultado).
- 2026-12-11: o primeiro `npm run check` acusou formatação em `src/app/refractometer.tsx`,
  `src/brewing/refractometer.ts` e `src/brewing/refractometer.test.ts`; corrigido com
  `npx prettier --write` nesses arquivos.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: 17 arquivos (`git status`), os da tabela
  "Arquivos e comandos"; `package.json` e `package-lock.json` intactos. Branch `feat/refratometro-wcf`.
- [x] Testes passando: `npx jest src/brewing` (5 suítes, 236 testes); `npx jest src/__tests__` (5 suítes,
  47 testes); `npm run typecheck`; `npm run check` (typecheck, lint, format:check, Jest 14 suítes / 357
  testes, 0 snapshots).
- [x] Documentação atualizada: `docs/legado.md` (itens 3 e 4, B7) e `docs/escopo.md` (fatia 4 feita)
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): não há
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: nenhuma
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0010: refratômetro com WCF"
