# 0007 — Correção de temperatura do densímetro

- **Status:** fechada
- **Aberta em:** 2026-12-10

## 1. Contexto
Segunda fatia da Fase 1 (`docs/escopo.md`). O densímetro é calibrado para uma temperatura; medindo o mosto
mais quente ou mais frio, a leitura precisa ser corrigida. A correção também é usada pela fatia 3
(ABV por densímetro), para a OG e a FG. Esta fatia também cria o campo com escolha de unidade, decidido
na tarefa 0006.

## 2. Discussão
**Como o legado faz** (`lamas-app-src/www/js/math.js`, `densimeterReadingCorrection`; `docs/legado.md`, item 5):
- calibração fixa em 20 °C;
- tabela de 86 correções aditivas, em milésimos, de 1 °C a 86 °C;
  `corrigida = leitura + tabela[round(temp)] / 1000`, arredondada a 3 casas;
- a temperatura é arredondada para inteiro (sem interpolação) e, fora de 1–86 °C, usa silenciosamente o
  valor da ponta;
- a correção não depende da leitura (é a mesma para 1,000 e para 1,100);
- bug B5: a tabela salta de 26,3 (80 °C) para 27,6 (81 °C), passo de 1,3 contra ~0,6 dos vizinhos.

**Comparação com a fórmula polinomial de uso corrente** (densidade da água em função da temperatura em °F,
a mesma das calculadoras cervejeiras mais usadas):
`corrigida = leitura × p(T_amostra) / p(T_calibração)`, com
`p(F) = 1,00130346 − 0,000134722124·F + 0,00000204052596·F² − 0,00000000232820948·F³`.

Diferença entre a fórmula (leitura 1,000, calibração 20 °C) e a tabela do legado, em milésimos (pontos):

| Faixa | Maior diferença | Onde |
|---|---|---|
| 1–40 °C | 0,09 | 14 °C |
| 1–50 °C | 0,19 | 49 °C |
| 1–60 °C | 0,39 | 60 °C |
| 61–80 °C | 0,94 | 80 °C |

Até 50 °C a fórmula e a tabela concordam abaixo de 0,2 ponto, menos do que a menor divisão de um densímetro
comum (1 ponto). Acima de 60 °C as duas se afastam; nessa faixa a leitura já é pouco confiável (a amostra
evapora e o vidro dilata), e o recomendado é esfriar a amostra. Também testei a densidade da água pela
fórmula de Tanaka (2001): ela se afasta mais da tabela nas temperaturas baixas (0,2 ponto a 1 °C).

**Opções para o B5:**
- (a) manter a tabela (paridade exata), com interpolação entre os inteiros e o salto de 80→81 °C sem
  correção, porque não se sabe a fonte;
- (b) usar a fórmula, com a tabela servindo só de teste de paridade dentro de uma tolerância por faixa.
- Proposta: **(b)**. Ganhos: temperatura de calibração configurável (há densímetros de 15,56 °C/60 °F e de
  20 °C), valores contínuos (sem degrau a cada grau), correção proporcional à leitura e sem o salto do B5.
  O `docs/legado.md` já previa essa troca na linha do B5.

**Origem da tabela e conferência com o Brewfather (2026-12-10, depois da validação da v1):**
- O usuário informou que a tabela do legado é a **oficial, passada pelo cliente**, e indicou o Brewfather
  (https://brewfather.app/pt-BR/tools/hydrometer-correction) como referência adicional.
- Consultei a calculadora do Brewfather (saída com 3 casas) em 16 casos e comparei com a fórmula e com a
  tabela. A fórmula bateu com o Brewfather nos 16; a tabela, em 10.

| Leitura | Amostra (calib. 20 °C) | Brewfather | Fórmula | Tabela do cliente |
|---|---|---|---|---|
| 1,000 | 10 °C | 0,999 | 0,99853 | 0,9985 |
| 1,000 | 30 °C | 1,002 | 1,00248 | 1,0025 |
| 1,000 | 40 °C | 1,006 | 1,00589 | 1,0059 |
| 1,000 | 50 °C | 1,010 | 1,01016 | 1,0100 |
| 1,000 | 60 °C | 1,015 | 1,01519 | 1,0148 |
| 1,000 | 70 °C | 1,021 | 1,02091 | 1,0203 |
| 1,000 | 80 °C | 1,027 | 1,02724 | 1,0263 |
| 1,000 | 81 °C | 1,028 | 1,02790 | 1,0276 |
| 1,000 | 86 °C | 1,031 | 1,03129 | 1,0309 |
| 1,010 | 30 °C | 1,013 | 1,01251 | 1,0125 |
| 1,050 | 10 °C | 1,048 | 1,04846 | 1,0485 |
| 1,050 | 25 °C | 1,051 | 1,05117 | 1,0511 |
| 1,050 | 40 °C | 1,056 | 1,05619 | 1,0559 |
| 1,050 | 60 °C | 1,066 | 1,06595 | 1,0648 |
| 1,100 | 60 °C | 1,117 | 1,11671 | 1,1148 |
| 1,100 | 80 °C | 1,130 | 1,12996 | 1,1263 |

- Leitura: com leitura perto de 1,000, tabela, fórmula e Brewfather concordam (até 60 °C, dentro de
  0,4 ponto). A tabela soma a mesma correção para qualquer leitura, então ela equivale à correção da água.
  O Brewfather, como a fórmula, corrige proporcionalmente à leitura. Por isso, em mosto denso e quente, a
  tabela fica abaixo: 1,050 a 60 °C dá 1,2 ponto a menos; 1,100 a 60 °C, 1,9 ponto; 1,100 a 80 °C, 3,7 pontos.
- Consequência para a proposta: a fórmula continua sendo a recomendada. A tabela do cliente vira o teste
  de paridade (leitura 1,000, 1–60 °C, tolerâncias já previstas), agora citada como fonte oficial do
  cliente, e os 16 valores do Brewfather entram como segundo teste externo (resultado com 3 casas).
  A divergência em leitura alta precisa do aval do cliente (pendência para o usuário).

**Referência do cliente: conversa no Gemini (2026-12-10):**
- O cliente enviou uma conversa compartilhada do Gemini, intitulada "Correção Térmica de Densímetros", como
  "fórmula real de cálculo". Ela traz o mesmo modelo de razão do plano,
  `SG_corrigido = SG_lido × f(C_amostra) / f(C_calibração)`, e reescreve em °C o polinômio cúbico em °F.
  O texto compartilhado diz que esse polinômio veio de uma parte anterior da conversa, que não aparece no
  link. Ela também traz uma variante aditiva (Lyons), calibrada a 60 °F.
- Conferi a expansão. Substituindo F = 1,8·C + 32 no polinômio deste plano, os coeficientes exatos são
  `0,999006 − 2,03053e-5·C + 5,88714e-6·C² − 1,35781e-8·C³`. A conversa dá
  `1,0000158 + 1,54107e-5·C + 6,41023e-6·C² − 1,35687e-8·C³`: o termo constante, o linear (até o sinal)
  e o quadrático estão errados. É erro de álgebra da IA.
- Efeito, em pontos de correção com calibração a 20 °C:

| Amostra | Tabela do cliente | Fórmula do plano | Gemini (razão) | Gemini (aditiva, rezerada em 20 °C) |
|---|---|---|---|---|
| 1 °C | −1,9 | −1,85 | −2,73 | −4,16 |
| 10 °C | −1,5 | −1,47 | −1,98 | −2,63 |
| 25 °C | 1,1 | 1,12 | 1,41 | 1,66 |
| 30 °C | 2,5 | 2,48 | 3,09 | 3,53 |
| 40 °C | 5,9 | 5,89 | 7,22 | 7,86 |
| 60 °C | 14,8 | 15,19 | 18,26 | 18,57 |

- No exemplo da conversa (1,050 a 30 °C, calibração 20 °C), o Gemini chega a 1,0532; a fórmula do plano dá
  1,0526. Com 3 casas, os dois mostram 1,053, o que esconde o erro. A 40 °C já dão 1,058 contra 1,056.
- Conclusão: a forma (razão) confirma o plano; os coeficientes em °C da conversa não são usados. A
  implementação continua convertendo °C → °F e aplicando o polinômio em °F. Isso é matematicamente igual
  aos coeficientes em °C corretos acima, que serão citados num comentário do código.

**Faixas aceitas:**
- temperatura da amostra e de calibração: 0 a 100 °C (água líquida, faixa da fórmula). Fora disso, erro;
  nada de usar a ponta em silêncio como o legado. Acima de 60 °C, a tela mostra um aviso
  ("esfrie a amostra").
- leitura: 0,980 a 1,200 SG (cobre a escala dos densímetros cervejeiros). Fora disso, erro.

**Unidades por campo** (decisão da 0006):
- temperaturas: °C ou °F;
- leitura: só SG nesta fatia. °Plato e °Brix pedem conversão não linear (polinômios), que entra na fatia 4
  (refratômetro), quando houver uso de verdade.
- A gravidade entra na tabela de unidades como grandeza `gravity` (base SG, uma unidade), como o enxugador
  pediu na 0006, e `INTERNAL_UNITS.gravity` volta. O conversor mostra só grandezas com 2 ou mais unidades.

**Campo com escolha de unidade:** um componente `QuantityField` (texto + botões das unidades) em
`src/components/`. Ele lê, valida e devolve o valor na unidade base. Trocar de unidade converte o valor que
está no campo para a nova unidade (o valor físico não muda). A lógica de leitura que hoje está dentro de
`converter.tsx` (texto → vazio / inválido / fora do mínimo / grande demais / ok) passa a ser compartilhada
pelo conversor e pelo campo.

**Exibição do resultado:** leitura corrigida com 3 casas (como o legado) e vírgula decimal. Os valores não
são salvos.

## 3. Proposta v1
**Lógica pura (`src/brewing/`, com testes):**
- `src/brewing/hydrometer.ts`: `correctHydrometerReading(reading, sampleC, calibrationC)` pela fórmula;
  limites (`HYDROMETER_LIMITS`: leitura 0,980–1,200; temperatura 0–100 °C; aviso acima de 60 °C) e uma
  função de validação que devolve o motivo do erro.
- `src/brewing/units.ts`: grandeza `gravity` (base SG). `INTERNAL_UNITS` volta a ter `gravity: "SG"`.
- Testes: paridade com a tabela do legado (correção para leitura 1,000 com calibração em 20 °C) dentro de
  0,1 ponto entre 1 e 40 °C, 0,2 entre 41 e 50 °C e 0,4 entre 51 e 60 °C; acima de 60 °C, o valor da fórmula
  é o corrigido (B5), com a diferença documentada no teste; calibração 15,56 °C; amostra igual à calibração
  devolve a leitura; casos de 1,050 a 10, 25, 40 e 60 °C; limites e aviso.

**Componente (`src/components/quantity-field.tsx`, com teste):** `QuantityField` com rótulo, campo de texto,
botões de unidade (só quando há mais de uma), mensagem de erro e o teclado certo (tecla "-" só onde o mínimo
é negativo). A leitura de texto compartilhada vai para o mesmo arquivo e o conversor passa a usá-la.

**Telas:**
- `src/app/hydrometer.tsx` (rota `/hydrometer`): leitura (SG), temperatura da amostra, temperatura de
  calibração (padrão 20 °C), resultado "Leitura corrigida" e o aviso acima de 60 °C.
- `src/app/index.tsx`: item "Correção de temperatura do densímetro" no menu.
- `src/app/_layout.tsx`: título da tela.
- `src/app/converter.tsx`: usa a leitura compartilhada; mostra só grandezas com 2 ou mais unidades.
- `src/i18n/pt-BR.ts`: textos novos.
- Testes de tela: leitura 1,050 a 25 °C com calibração 20 °C dá 1,051; trocar °C → °F converte o valor do
  campo; temperatura fora da faixa mostra erro; aviso acima de 60 °C; navegação a partir do Início.

**Documentação:** `docs/escopo.md` marca a fatia 2 como feita; `docs/legado.md` não muda (o B5 já previa
a troca pela fórmula).

**Sem dependências novas.** Branch: `feat/correcao-temperatura-densimetro`.

**Validação da v1:** 2026-12-10 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 está bem dimensionada. Os maiores ganhos estão em ter uma regra de limites só, em vez de duas, e em fazer o campo ser reaproveitável já pensando na fatia 3, que terá 4 campos.

1. **O que mudar:** generalizar os limites em vez de criar uma segunda validação. Trocar a "função de validação que devolve o motivo" em `hydrometer.ts` por uma função pura `readQuantity(text, quantity, unit, range?)`. Ela devolve `empty | invalid | belowMin | aboveMax | ok(base)`, e `range = {min, max}` vem na unidade base (o padrão é `minBase`/`MAX_ABS_INPUT`). `HYDROMETER_LIMITS` passa a ser só dado (`{min,max}` em base). `correctHydrometerReading` lança `RangeError` fora da faixa, como guarda. **Por quê:** hoje a regra de limites está em `validate` (units.ts), que se declara "único lugar da regra de limites". Uma validação paralela no hidrômetro duplicaria essa regra, e as fatias 3 a 7 repetiriam o mesmo padrão. **Impacto:** alto. **Custo:** baixo.

2. **O que mudar:** uma única mensagem de faixa com interpolação ("Entre {min} e {max} {unit}"), mostrada na unidade escolhida, no lugar de mensagens específicas como `belowAbsoluteZero`/`negative` para cada caso novo. **Por quê:** com °F selecionado, "0 a 100 °C" confunde. Uma chave genérica atende todas as calculadoras. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** separar estado e visual: um hook `useQuantityField(quantity, {initialUnit, initialBase, range})` que devolve `{ fieldProps, base, error }`, e `QuantityField` só desenha. O estado do campo fica como `{unit, text}`. **Por quê:** a fatia 3 usa OG, FG e duas temperaturas, e o hook evita repetir `useState` e a validação em cada tela. **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** deixar a lógica sem React (`readQuantity`, `keyboardFor`) num arquivo `.ts` próprio (ex.: `src/components/quantity-input.ts`), fora de `quantity-field.tsx`. **Por quê:** o teste é de função pura, mais rápido e sem renderizar. Além disso, o conversor importa só essa parte, sem puxar o componente. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** dentro de `hydrometer.ts`, converter °C para °F com o `convert("temperature", …)` que já existe, sem fórmula própria, e dar a `calibrationC` o padrão 20. **Por quê:** a conversão fica num lugar só, e a fatia 3 chama a função sem repetir a constante. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** montar o menu do Início a partir de uma lista (`[{ href, titleKey }]`) com `.map`, no lugar de outro `<Link>` copiado. **Por quê:** ainda vêm 5 calculadoras. Com a lista, cada fatia acrescenta uma linha. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** no teste de paridade, guardar a tabela do legado só de 1 a 60 °C e a tolerância como uma lista de faixas (`[{até:40, tol:0.1}, …]`) num único `it.each`. O B5 fica num teste explícito, a 80 e 81 °C, com o comentário. **Por quê:** os valores de 61 a 86 °C não são verificados contra nada, então copiá-los é só ruído. Copiar números como dados de teste não contraria a regra de não copiar arquivos do legado. **Impacto:** baixo. **Custo:** baixo.

8. **O que mudar:** nada quanto a `gravity` com uma unidade só nem quanto ao filtro "≥2 unidades" no conversor. **Por quê:** é o que permite usar o `QuantityField` também para a leitura de densidade sem caso especial, e prepara °P/°Brix para a fatia 4. Só registro que está bom.

**Já está bom:** a escolha da fórmula em vez da tabela, o erro explícito fora da faixa, nenhuma dependência nova e não salvar valores.

Nenhum texto com tom de instrução foi encontrado nos arquivos lidos.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0007-correcao-temperatura-densimetro.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\src\app\converter.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\index.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\_layout.tsx
- C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.ts
- C:\repos\clientes\lamas-brew-tool\src\i18n\number.ts
- C:\repos\clientes\lamas-brew-tool\CLAUDE.md (contexto do sistema)

### Paranoico
## Parecer do paranoico
Na v1 não há risco de segurança: nada de dependência nova, segredo ou dado persistido. O risco está nos números: os limites convertidos de °F caem no lado errado por erro de ponto flutuante, as unidades podem derivar quando o usuário troca de unidade e há testes circulares.

1. **Gravidade:** média. **Problema:** os limites de 0–100 °C e o aviso acima de 60 °C são conferidos depois da conversão. Em `units.ts`, `toBase` calcula `(valor − 32) × 5/9`, e `180 × 5/9` pode dar 100,00000000000001. **Cenário de falha:** 212 °F é recusado como "fora da faixa", e 140 °F mostra o aviso mesmo estando exatamente em 60 °C. **Mitigação:** usar tolerância nos dois extremos, como o `MIN_TOLERANCE`, e testar 32 °F, 212 °F e 140 °F.

2. **Gravidade:** média. **Problema:** trocar de unidade "converte o valor do campo" refazendo o texto já formatado. **Cenário de falha:** 15,56 °C vira °F com 2 casas ("60,01") e, ao voltar, vira 15,561 °C. O valor físico muda, contrariando a própria proposta. Com texto inválido, vazio ou fora da faixa, o comportamento não está definido. **Mitigação:** guardar o valor na unidade base como estado e reformatar só a exibição. Definir o que acontece com texto vazio, inválido ou fora da faixa na troca, e testar ida e volta.

3. **Gravidade:** média. **Problema:** haverá duas validações, a de `validate` (`minBase`/`tooLarge`) e a de `HYDROMETER_LIMITS`. A grandeza `gravity` vai precisar de um `minBase` (qual?). **Cenário de falha:** "1050", forma comum de digitar pontos de gravidade, passa no `validate` e o erro mostrado depende da ordem das validações. Ou duas mensagens disputam o mesmo campo. **Mitigação:** definir a precedência e a mensagem por caso. A mensagem para leitura fora de 0,980–1,200 deve indicar o formato esperado, e "1050" precisa de um teste.

4. **Gravidade:** média. **Problema:** os testes ficam circulares. Os "casos de 1,050 a 10/25/40/60 °C" e o "valor corrigido acima de 60 °C" viriam da mesma fórmula do código. Um erro de digitação num coeficiente do termo cúbico pode caber na tolerância de 0,4 ponto entre 51 e 60 °C. **Mitigação:** fixar valores de referência calculados fora do código (por exemplo, 1,050 a 25/20 °C = 1,05117) e citar a fonte. A paridade com o legado deve comparar a correção bruta, antes de arredondar a 3 casas, senão o arredondamento soma até 0,5 ponto e esconde desvios.

5. **Gravidade:** baixa. **Problema:** há uma contradição na documentação. Em `docs/legado.md`, a linha do B5 diz "validada contra a tabela entre 1 e 80 °C", mas a v1 só valida até 60 °C (a diferença chega a 0,94 ponto em 80 °C) e afirma que o `legado.md` não muda. **Cenário de falha:** a documentação promete uma validação que não existe. **Mitigação:** atualizar a linha do B5 no `legado.md` (faixa real e tolerâncias) e incluir o arquivo no plano.

6. **Gravidade:** baixa. **Problema:** a v1 não diz o que acontece com a calibração vazia (ela tem valor padrão). Também não diz se o aviso de 60 °C vale para a temperatura de calibração nem como a calibração de 60 °F é representada. **Cenário de falha:** o resultado aparece com NaN ou some sem explicação. Quem digita "15,56" obtém uma calibração um pouco diferente de 60 °F. **Mitigação:** com campo vazio, o resultado fica vazio sem erro. O aviso vale só para a amostra. O teste de 15,56 °C passa a ser feito com 60 °F exatos.

7. **Gravidade:** baixa. **Problema:** colocar `gravity` em `QUANTITIES` muda `QUANTITY_IDS`, `baseSymbols()`, `INTERNAL_UNITS` e as chaves `quantity.gravity` do i18n. **Cenário de falha:** testes existentes (`units.test.ts`, `index.test.ts`, `converter.test.tsx`) quebram, ou o tipo de `t()` exige uma chave nova que não está prevista. **Mitigação:** listar esses testes e as chaves de i18n como alterados no plano v2.

8. **Gravidade:** baixa. **Problema:** faltam os arquivos gerados. **Cenário de falha:** `npm run check` grava em `.expo/cache/eslint/`, e testes com `toMatchSnapshot` criariam `__snapshots__/`, um desvio pelo `CLAUDE.md`. **Mitigação:** o plano v2 deve listar os comandos e os artefatos (`.expo/`, ignorado) e dizer que não haverá snapshots. `typedRoutes` continua fora.

9. **Gravidade:** baixa. **Problema:** o arredondamento usa `toFixed`, que é binário. **Cenário de falha:** um valor muito perto de x,xxx5 é arredondado diferente do legado. **Mitigação:** registrar o caso no teste. Não comparar a saída formatada com o legado.

Nenhuma instrução embutida foi encontrada no material lido.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0007-correcao-temperatura-densimetro.md`, `C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts`, `C:\repos\clientes\lamas-brew-tool\src\app\converter.tsx`, `C:\repos\clientes\lamas-brew-tool\src\i18n\number.ts`. Fiz buscas em `docs/legado.md`, `docs/tarefas/` e `.gitignore` (por B5/densímetro, typedRoutes, INTERNAL_UNITS, gravity, .expo) e listei os arquivos de `src/`. Não abri nenhum arquivo proibido (`pass.txt`, `*.keystore`, `*.jks`, `.env*`, `*.pem`, credenciais).

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 / P3 — uma regra de limites só | Acatado | `validate` (em `units.ts`) ganha um `range` opcional `{ min, max }` na unidade base e devolve `ok`, `belowMin`, `aboveMax` ou `tooLarge`, sempre nesta ordem: número inválido → grande demais → faixa. Sem `range`, vale o `minBase` da grandeza, como hoje. `readQuantity(text, quantity, unit, range?)` junta `parseDecimal` e `validate` e devolve `empty`, `invalid`, `belowMin`, `aboveMax`, `tooLarge` ou `ok(base)`. `HYDROMETER_LIMITS` vira só dado. `correctHydrometerReading` lança `RangeError` fora da faixa, só como guarda. `gravity` tem `minBase` 0. |
| E2 — mensagem única de faixa | Acatado em parte | Com `range` explícito, a mensagem é "Use um valor entre {min} e {max} {unit}", na unidade escolhida (0–100 °C aparece como 32,00–212,00 °F). Para a leitura, isso mostra o formato esperado ("entre 0,980 e 1,200 SG"), o que responde ao "1050" de P3. O conversor (sem `range`) mantém "Não pode ser negativo" e "Abaixo do zero absoluto", que já têm testes. |
| E3 — hook `useQuantityField` | Acatado | `useQuantityField(quantity, { initialUnit, initialBase?, range?, decimals })` devolve `{ fieldProps, base, status }`. `QuantityField` só desenha. |
| E4 — lógica sem React em `.ts` próprio | Acatado | `src/components/quantity-input.ts` (`readQuantity`, `keyboardFor`, mensagem de erro), com teste de função pura. O conversor usa esse arquivo. |
| E5 — `convert` dentro de `hydrometer.ts`; calibração padrão 20 | Acatado | |
| E6 — menu a partir de uma lista | Acatado | |
| E7 — tabela só de 1 a 60 °C; B5 explícito | Acatado | Paridade com a correção bruta da tabela (antes de arredondar), tolerâncias 0,1 / 0,2 / 0,4 ponto por faixa num `it.each`; teste explícito a 80 e 81 °C mostrando o salto do legado e a fórmula contínua. |
| E8 — `gravity` com uma unidade, filtro no conversor | Sem mudança | |
| P1 — tolerância nos limites | Acatado | A comparação com `min`/`max` usa a mesma tolerância de `MIN_TOLERANCE` nos dois lados, e o aviso de 60 °C também. Testes: 32 °F e 212 °F aceitos; 140 °F sem aviso; 140,1 °F com aviso. |
| P2 — trocar de unidade sem derivar o valor | Acatado | O estado do campo é `{ unit, text, pinnedBase? }`. Ao trocar de unidade com valor válido, `pinnedBase` guarda o valor exato na base e o texto é só a exibição na nova unidade. Ao digitar, `pinnedBase` é descartado. Com texto vazio, inválido ou fora da faixa, a troca só muda a unidade e o texto é relido nela. Teste: 15,56 °C → °F → °C volta "15,56". |
| P3 — precedência e "1050" | Acatado | Ver E1 e E2. Teste: "1050" na leitura mostra "Use um valor entre 0,980 e 1,200 SG". |
| P4 — testes circulares | Acatado | Valores congelados, calculados a partir da fórmula escrita nesta tarefa (tabela abaixo), com 5 casas. Também um teste independente: a fórmula contra a densidade da água de Tanaka et al. (2001, *Metrologia* 38, 301), diferença de no máximo 0,2 ponto entre 0 e 60 °C. Um erro num coeficiente aparece aí. |
| P5 — `docs/legado.md` | Acatado | A linha do B5 registra que a tabela é a oficial do cliente, que ela não depende da leitura (diverge do Brewfather em mosto denso e quente) e que a fórmula foi validada contra a tabela entre 1 e 60 °C (0,1 ponto até 40 °C, 0,2 até 50 °C, 0,4 até 60 °C); acima disso a tabela diverge (até 0,94 ponto a 80 °C) e o salto 80→81 °C não é reproduzido. |
| P6 — calibração vazia, aviso e 60 °F | Acatado | Qualquer campo vazio deixa o resultado vazio, sem erro. O aviso vale só para a temperatura da amostra. O teste da calibração de densímetro americano usa 60 °F exatos. |
| P7 — testes e chaves afetados | Acatado | Listados abaixo: `units.test.ts`, `index.test.ts`, `converter.test.tsx` mudam; chave `quantity.gravity` nova. |
| P8 — artefatos e snapshots | Acatado | Nenhum snapshot; comandos e artefatos abaixo. `typedRoutes` continua fora. |
| P9 — arredondamento binário | Acatado | A paridade compara números brutos; nenhum teste compara texto formatado com o legado. |

### Valores de referência (fórmula desta tarefa; Tanaka só para conferência)
| Leitura | Amostra | Calibração | Fórmula | Tanaka (2001) |
|---|---|---|---|---|
| 1,050 | 10 °C | 20 °C | 1,04846 | 1,04843 |
| 1,050 | 25 °C | 20 °C | 1,05117 | 1,05122 |
| 1,050 | 40 °C | 20 °C | 1,05619 | 1,05634 |
| 1,050 | 60 °C | 20 °C | 1,06595 | 1,06605 |
| 1,010 | 30 °C | 20 °C | 1,01251 | 1,01259 |
| 1,060 | 20 °C | 20 °C | 1,06000 | 1,06000 |
| 1,050 | 25 °C | 60 °F | 1,05200 | 1,05207 |
| 1,000 | 80 °C | 20 °C | 1,02724 | 1,02727 |
| 1,000 | 81 °C | 20 °C | 1,02790 | 1,02794 |

As duas últimas linhas são o B5: o legado dá 1,0263 e 1,0276 (salto de 1,3 ponto); a fórmula dá um passo de
0,66 ponto, igual aos vizinhos.

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c feat/correcao-temperatura-densimetro` | nenhum |
| Alterar | `src/brewing/units.ts` (grandeza `gravity`; `range` em `validate`; `aboveMax`), `src/brewing/units.test.ts` | — |
| Alterar | `src/brewing/index.ts` (exporta `hydrometer`), `src/brewing/index.test.ts` (`gravity: "SG"`) | — |
| Criar | `src/brewing/hydrometer.ts`, `src/brewing/hydrometer.test.ts` | — |
| Criar | `src/components/quantity-input.ts`, `src/components/quantity-input.test.ts` | — |
| Criar | `src/components/quantity-field.tsx` (hook + componente) | — |
| Criar | `src/app/hydrometer.tsx` | — |
| Alterar | `src/app/converter.tsx` (usa `quantity-input.ts`; só grandezas com 2+ unidades) | — |
| Alterar | `src/app/index.tsx` (menu por lista), `src/app/_layout.tsx` (título) | — |
| Alterar | `src/i18n/pt-BR.ts` (`quantity.gravity`, textos da tela, faixa, aviso) | — |
| Criar | `src/__tests__/hydrometer.test.tsx` | — |
| Alterar | `src/__tests__/converter.test.tsx` (se mudar algo pela troca de lógica), `src/__tests__/navigation.test.tsx` (3º `it`) | — |
| Alterar | `docs/legado.md` (linha do B5), `docs/escopo.md` (fatia 2 feita) | — |
| Alterar | `docs/tarefas/0007-correcao-temperatura-densimetro.md`, `docs/tarefas/README.md` | — |
| Alterar, se preciso | `docs/backlog.md` | — |
| Formatar | `npx prettier --write src` (só arquivos desta lista) | nenhum |
| Verificar | `npm run check` | `.expo/cache/eslint/` (ignorado) |
| Verificar | `git status` bate com esta lista | nenhum |
| Commit | ver "Último passo" | — |

### Testes automatizados
- `hydrometer.test.ts`: valores de referência acima (5 casas); paridade com a correção bruta do legado
  de 1 a 60 °C por faixa (tabela oficial do cliente); os 16 valores do Brewfather (seção 2) arredondados
  a 3 casas; a forma em °C (coeficientes corretos da seção 2) dá o mesmo valor que a forma em °F, de 0 a
  100 °C, com diferença menor que 1e-6; B5 a 80 e 81 °C; fórmula contra Tanaka até 0,2 ponto de 0 a 60 °C;
  amostra = calibração devolve a leitura; `RangeError` fora da faixa; limites com tolerância.
- `units.test.ts`: `gravity`; `validate` com `range` (`belowMin`, `aboveMax`, tolerância em 32 e 212 °F).
- `quantity-input.test.ts`: `readQuantity` em todos os estados; precedência; "1050" na leitura;
  `keyboardFor`; mensagens com a faixa na unidade escolhida.
- `hydrometer.test.tsx`: 1,050 a 25 °C (calibração 20 °C) mostra "1,051"; trocar °C → °F mostra o valor
  convertido e voltar mostra "15,56"; temperatura fora da faixa mostra a mensagem; aviso a 61 °C e não a
  140 °F; calibração vazia deixa o resultado vazio sem erro; "1050" mostra a faixa da leitura.
- `converter.test.tsx`: os testes atuais continuam passando; a gravidade não aparece no conversor.
- `navigation.test.tsx`: Início → "Correção de temperatura do densímetro" leva a `/hydrometer`.
- Nenhum snapshot.

### Último passo
Commit: `Tarefa 0007: correção de temperatura do densímetro`.

**Aprovação do plano v2:** 2026-12-10 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
### D1 — tolerância do teste contra Tanaka (2026-12-10)
- **O que aconteceu:** antes de escrever código, conferi no node o teste "fórmula contra Tanaka até 0,2 ponto
  de 0 a 60 °C" (leitura 1,000, calibração 20 °C). A maior diferença é **0,2022 ponto, a 0 °C**. Nas outras
  temperaturas fica abaixo de 0,2 (0,18 a 0,5 °C; 0,16 a 1 °C; 0,15 a 40 °C; 0,10 a 60 °C). Com leitura
  1,200, o máximo é 0,243 ponto, também a 0 °C. Ou seja, o teste do plano v2, como está escrito, falharia.
  O valor "0,2" do plano veio da comparação da fórmula com a tabela, não com Tanaka; o erro foi meu.
- **Estado:** trabalho parado. Até aqui só a branch `feat/correcao-temperatura-densimetro` foi criada e
  esta tarefa foi alterada (status e aprovação). Nenhum código foi escrito.

### Plano v2.1 (muda só o item abaixo; o resto do plano v2 continua valendo)
- Teste contra Tanaka (`hydrometer.test.ts`): diferença de no máximo **0,25 ponto** entre 0 e 60 °C, com
  leitura de 0,980 a 1,200 (a 0,980, 1,000 e 1,200), calibração 20 °C. A folga cobre o máximo medido
  (0,243 ponto). Esse teste pega erros grandes num coeficiente (sinal trocado, dígito inicial errado, como
  os da conversa do Gemini, que dão mais de 1 ponto a 40 °C). Erros pequenos ficam com os valores
  congelados de 5 casas, que já estão no plano (um erro de 1% no termo cúbico muda o resultado em
  0,06 ponto a 60 °C, ou seja, 6 unidades na 5ª casa).
- A linha da tabela "P4" do plano v2 fica valendo com 0,25 no lugar de 0,2.

**Aprovação do plano v2.1:** 2026-12-10 — "Aprovado"

### Notas da implementação
- Dentro dos arquivos listados, `units.ts` passou a exportar também `baseUnit`, `inRange`, `LIMIT_TOLERANCE`
  e o tipo `Range`, usados por `hydrometer.ts` e `quantity-input.ts`. A chave `field.unitLabel` (rótulo de
  acessibilidade dos botões de unidade) entrou com os textos da tela.
- `converter.test.tsx` ganhou um teste: a densidade (uma unidade só) não aparece no conversor.
- O Prettier foi rodado só nas pastas e arquivos do plano (`src/brewing`, `src/components`, `src/app`,
  `src/__tests__`, `src/i18n/pt-BR.ts`); `src/app/about.tsx` não mudou.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: `src/brewing/units.ts` e `units.test.ts`,
  `src/brewing/index.ts` e `index.test.ts`, `src/brewing/hydrometer.ts` e `hydrometer.test.ts`,
  `src/components/quantity-input.ts` e `quantity-input.test.ts`, `src/components/quantity-field.tsx`,
  `src/app/hydrometer.tsx`, `src/app/converter.tsx`, `src/app/index.tsx`, `src/app/_layout.tsx`,
  `src/i18n/pt-BR.ts`, `src/__tests__/hydrometer.test.tsx`, `converter.test.tsx`, `navigation.test.tsx`,
  `docs/legado.md`, `docs/escopo.md`, `docs/backlog.md`, este arquivo e `docs/tarefas/README.md`
  (`git status` conferido).
- [x] Testes passando: `npm run check` (typecheck, lint com as regras de pureza, format:check ok;
  Jest 10 suítes, 270 testes passando, nenhum snapshot).
- [x] Documentação atualizada (`docs/legado.md`: linha do B5; `docs/escopo.md`: fatia 2 feita)
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): não há.
- [x] Erros e revisões registrados (D1 e plano v2.1)
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: confirmação escrita do cliente sobre
  a divergência com a tabela em mosto denso; conferência da tela num aparelho.
- [x] Status "fechada"
- [x] Commit feito: hash informado na mensagem de fechamento.
