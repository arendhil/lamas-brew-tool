# 0013 — Carbonatação (priming e pressão de CO₂)

- **Status:** fechada
- **Aberta em:** 2026-12-13

## 1. Contexto
Fatia 6 da Fase 1 (`docs/escopo.md`): calculadora de carbonatação. O legado não a implementou. Ela existe só
no wireframe `docs/wireframe/1.2.5.Carbonatacao.jpg` (`docs/legado.md`).

Etapa da Fase 1 que falta depois desta: fatia 7 (inoculação de fermento).

## 2. Discussão
**O wireframe do legado** (lido como imagem, só como referência) tem:
- entradas: volume, temperatura, carbonatação desejada e o ingrediente de priming (lista, padrão "Açúcar");
- resultado: a massa de açúcar em g.

Não há fórmula nem valores no legado, por isso **não há paridade a testar**. Os valores de referência vêm
das fontes abaixo.

**Fontes consultadas (2026-12-13):**
- **CO₂ residual** (o CO₂ que já está dissolvido quando a fermentação acaba), em volumes, com T em °F:
  `CO₂ = 3,0378 − 0,050062·T + 0,00026555·T²`. Brewer's Friend usa e publica essa fórmula. Ela é
  atribuída a M. L. Hall, "Brew by the Numbers", Zymurgy, 1995, mas o original não foi lido.
  - O artigo de B. Smith no BYO ("Calculating Sugar Additions for Carbonation") usa os mesmos coeficientes,
    com 0,050 e 0,0002655 arredondados.
  - A tabela de CO₂ residual do BYO ("Carbonation Priming Chart") difere da fórmula em até 0,06 volume, entre
    8 °C e 28 °C, e não cita fonte. Fica só como comparação.
  - **Que temperatura usar:** o artigo de B. Smith fala na temperatura no envase. A coluna "Mr. Wizard"
    (A. Lewis, BYO) e a tabela do BYO usam a temperatura da fermentação, porque esfriar a cerveja depois
    não dissolve mais CO₂. Proposta: o rótulo pede a **temperatura mais alta da cerveja depois do fim da
    fermentação**, com uma dica curta.
- **Açúcar de priming:** `g = L × (alvo − residual) × fator`, com o fator em g de açúcar por litro e por
  volume.
  - B. Smith (BYO): 4,01 g/L por volume para açúcar de milho. Exemplo do artigo: 5 gal (18,93 L) a 68 °F,
    alvo 2,8 → 5,2 oz (147 g). A conta em node dá 147,13 g.
  - A tabela do BYO (5 gal, 19 L) dá, por estequiometria:
    - 3,81 g/L·vol para sacarose (142 g → 1,96 vol);
    - 4,00 para glicose anidra (142 g → 1,87 vol);
    - 4,40 para glicose monoidratada (142 g → 1,70 vol).

    Os três batem com 1,96 g de CO₂ por litro e por volume e com as massas molares:
    - sacarose: 342,30 / (4 × 44,01) = 1,944 g por g de CO₂;
    - glicose anidra: 180,16 / (2 × 44,01) = 2,047;
    - glicose monoidratada: 198,17 / (2 × 44,01) = 2,251.

    Os 4,01 de B. Smith são, portanto, glicose **anidra**.
  - **Ponto de atenção:** a dextrose vendida em loja cervejeira costuma ser monoidratada. Com 4,01, a
    garrafa fica cerca de 9 % abaixo do alvo. Proposta: a opção "Dextrose" usa o fator da monoidratada
    (4,41 pela massa molar; 4,40 na tabela do BYO), e o rótulo diz isso.
  - DME: cerca de 65 % do rendimento do açúcar de milho (B. Smith), ou seja 4,01 / 0,65 = 6,17 g/L·vol.
    Mel: 110,5 % do peso do açúcar de milho, ou 4,43 g/L·vol. Os dois são estimativas, porque dependem da
    fermentabilidade do extrato e da umidade do mel; a tela avisa.
- **Pressão no barril** (carbonatação forçada), em psi manométrico ao nível do mar, com T em °F e V em
  volumes:
  `P = −16,6999 − 0,0101059·T + 0,00116512·T² + 0,173354·T·V + 4,24267·V − 0,0684226·V²`.
  - É um ajuste das tabelas publicadas, de autoria não identificada, citado por várias calculadoras.
  - Conferido em node (2026-12-13) contra a tabela de pressão do BYO, linhas de 32, 38, 44, 50 e 56 °F
    (0 a 13,3 °C) com volumes de 1,8 a 4,0: diferença máxima de 0,05 psi. A tabela tem um provável erro de
    digitação (46 °F, 4,0 vol: 31,1). Ele não entra nos testes.
  - Exemplo citado: 38 °F e 2,5 vol → 11,25 psi. A conta dá 11,246.
  - Fora de 0 a 13,3 °C, o ajuste não foi conferido.
  - Pode dar negativo (0 °C e 1,5 vol → −1,3 psi). Isso quer dizer que a cerveja já fica carbonatada sem
    pressão extra.
  - A altitude muda a leitura do manômetro. Proposta: ajuste de altitude no backlog, com um aviso na tela
    ("ao nível do mar").

**Comparação** (fórmula de residual; fatores acima):

| Caso | Resultado |
|---|---|
| CO₂ residual a 20 °C / 4 °C / 0 °C | 0,861 / 1,483 / 1,708 vol |
| Priming, 20 L, 20 °C, alvo 2,5, sacarose | 124,9 g |
| Idem, dextrose monoidratada | 144,6 g |
| Idem, DME / mel | 202,2 g / 145,2 g |
| Barril a 4 °C, 2,5 vol | 11,86 psi (0,818 bar) |
| Barril a 2 °C, 2,5 vol | 10,02 psi (0,691 bar) |

**Decisões do usuário (2026-12-13):**
- Escopo: **priming e pressão**.
- Açúcares: **sacarose, dextrose, DME e mel**.
- Alvo: **volumes de CO₂, com faixas por estilo** como dica.

**Pontos de projeto:**
- Uma tela com um seletor (`OptionButtons`): "Garrafa (priming)" e "Barril (pressão)". O campo do alvo é
  compartilhado; volume e açúcar só aparecem na garrafa.
- Alvo abaixo do residual na garrafa: 0 g, com o aviso "a cerveja já tem esse CO₂; não precisa de
  açúcar".
- Pressão negativa no barril: mostra 0 com o aviso "não precisa de pressão extra a essa temperatura".
- Faixas por estilo (tabela do BYO, volumes de CO₂): ales americanas 2,2–3,0; ales britânicas 1,5–2,2;
  weizens alemãs 2,8–5,1; ales belgas 2,0–4,5; lagers europeias 2,4–2,6; lagers americanas 2,5–2,8.
  Aparecem como texto de ajuda abaixo do campo, sem tocar no valor.
- Resultados: açúcar em g, com 1 casa. Pressão em bar e psi, com 2 e 1 casas. O CO₂ residual também é
  mostrado, com 2 casas, para o usuário entender a conta.
- Nada é salvo, como nas outras calculadoras.

## 3. Proposta v1
- `src/brewing/carbonation.ts` (novo, puro):
  - `residualCo2(tempC)`: fórmula de Hall, convertendo para °F por dentro.
  - `PRIMING_SUGARS = ["sucrose", "dextrose", "dme", "honey"] as const` e
    `PRIMING_FACTOR: Record<PrimingSugar, number>` em g/L·vol. Os fatores de sacarose e dextrose saem das
    massas molares e de `CO2_G_PER_L_PER_VOLUME = 1.96`; os de DME e mel, dos percentuais de B. Smith.
  - `primingSugar({ liters, tempC, targetVolumes, sugar })` devolve gramas, ≥ 0.
  - `kegPressure(tempC, targetVolumes)` devolve bar manométrico, podendo ser negativo; a tela decide o aviso.
  - `CARBONATION_LIMITS`:
    - alvo 1,0–5,5 vol;
    - volume 0,1–10 000 L;
    - temperatura de priming 0–30 °C;
    - temperatura do barril 0–15 °C (a faixa conferida, com folga pequena).
  - `CO2_STYLE_RANGES`, a tabela de faixas por estilo.
  - Comentário com as fórmulas e as fontes.
- `src/brewing/carbonation.test.ts`:
  - exemplo de B. Smith (147,1 g);
  - tabela de priming do BYO: sacarose, glicose anidra e monoidratada, com tolerância de 0,01 vol;
  - amostra da tabela de pressão do BYO, com tolerância de 0,1 psi;
  - o exemplo de 38 °F e 2,5 vol;
  - alvo abaixo do residual (0 g); pressão negativa;
  - bordas e `RangeError` como guarda.
- `src/brewing/units.ts`: grandeza nova `co2` (unidade única "vol"). `src/brewing/index.ts` exporta
  `./carbonation`.
- `src/app/carbonation.tsx` (tela nova), como descrito nos pontos de projeto. A temperatura tem °C/°F e o
  volume L/gal, como nas outras telas.
- `src/app/index.tsx`, `src/app/_layout.tsx` e `src/i18n/pt-BR.ts`.
- `src/__tests__/carbonation.test.tsx` e `navigation.test.tsx`.
- Documentação:
  - `docs/arquitetura/README.md` e `dominio.md`;
  - `docs/legado.md` (wireframe 1.2.5 implementado);
  - `docs/escopo.md` (fatia 6 feita);
  - `docs/backlog.md` (ajuste de altitude; açúcar por garrafa, se não entrar).
- Sem dependências novas. Branch `feat/carbonatacao`.

**Validação da v1:** "V1 validada" (usuário, 2026-12-13).

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 é enxuta e segue o padrão das fatias anteriores. Os ajustes abaixo evitam constantes repetidas, deixam testável o fator que não aparece na tela e tiram uma estrutura de dados que só existe para virar texto.

1. **O que mudar:** em `residualCo2` e `kegPressure`, converter °C→°F e psi→bar com `convert("temperature", …)` e `convert("pressure", …)` de `units.ts`, como já faz `waterFactor` em `src/brewing/hydrometer.ts`. Não criar `1.8`/`32` nem um fator psi/bar no módulo. **Por quê:** a conversão fica num lugar só e a constante exata de psi já está testada. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** exportar uma constante nomeada para a glicose anidra (por exemplo `GLUCOSE_ANHYDROUS_FACTOR`, que sai da massa molar e dá cerca de 4,01). Dela saem DME (÷ 0,65) e mel (× 1,105). O cálculo de gramas fica numa função pura que recebe o fator, e `primingSugar` só escolhe o fator pelo açúcar. **Por quê:** a v1 promete testes com o exemplo de B. Smith e com a glicose anidra do BYO, mas "anidra" não está em `PRIMING_SUGARS`. Sem isso, o teste teria de recalcular o fator por fora ou a tela ganharia uma opção que ninguém pediu. Os fatores derivados também ficam coerentes com a mesma base. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** tratar os dois "não precisa" do mesmo jeito. Hoje `primingSugar` corta em 0 e `kegPressure` devolve negativo. Sugestão: as duas devolvem o valor bruto, e a tela aplica `Math.max(0, x)` e o aviso com a mesma regra. A alternativa é cortar nas duas. **Por quê:** a tela já calcula o residual para mostrá-lo; uma regra só evita duas lógicas de aviso. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** um único campo de temperatura, compartilhado, com `range` escolhido pelo modo (0–30 na garrafa, 0–15 no barril). `useQuantityField` lê `range` a cada render (`src/components/quantity-field.tsx`), então não é preciso criar um segundo hook. **Por quê:** é menos estado e o valor digitado se mantém ao trocar de modo. O plano deve dizer isso de forma explícita. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** trocar `CO2_STYLE_RANGES` em `src/brewing/` por um texto de ajuda em `pt-BR.ts`. **Por quê:** as faixas só aparecem como texto e nenhuma conta as usa. Os estilos da Fase 2 virão de outra fonte (BJCP), então essa tabela não seria reaproveitada. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** reaproveitar o limite de volume do IBU (`IBU_LIMITS.volume`, 0,1–10 000 L) em vez de repetir os números, ou criar um `BATCH_VOLUME` comum só se a fatia 7 também for usá-lo. **Por quê:** é o mesmo dado; quando um mudar, o outro fica para trás. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** não refatorar agora, mas registrar no backlog que `hint`, `resultLabel` e `resultValue` estão copiados em abv, hydrometer, refractometer e ibu e vão para a 5ª cópia aqui. Um componente pequeno de resultado serviria também à inoculação (fatia 7). **Por quê:** mexer nas outras telas está fora do escopo desta tarefa. **Impacto:** médio no futuro. **Custo:** baixo.

8. **O que mudar:** decidir já no plano v2 que "açúcar por garrafa" não entra, e tirar o "se não entrar". **Por quê:** a lista de arquivos e o backlog ficam fechados antes da aprovação. **Impacto:** baixo. **Custo:** baixo.

Nenhum texto com tom de instrução foi encontrado nos arquivos lidos.

**Já está bom:** módulo puro único, nenhuma dependência nova, a grandeza `co2` no mesmo padrão de `factor`/`percent`, nada salvo, e testes com fontes rastreáveis.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0013-carbonatacao.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\ibu.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\hydrometer.ts
- C:\repos\clientes\lamas-brew-tool\src\app\ibu.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx
### Paranoico
## Parecer do paranoico
As fórmulas e a tabela de comparação conferem: recalculei o residual a 20 °C e a 0 °C, o priming com sacarose e dextrose e a pressão a 4 °C. Os riscos principais estão em quatro pontos: a segurança física (garrafa que explode, barril acima do que aguenta), um ajuste de pressão usado fora da faixa conferida, testes que a API proposta não permite escrever, e arquivos de teste que o plano não lista.

1. **Gravidade:** alta. **Problema:** o alvo aceito vai até 5,5 vol, e a tela não avisa quando o valor passa do seguro. A proposta também não lembra que a fermentação precisa ter terminado. **Cenário de falha:** uma weizen com alvo 4,5 vol em garrafa comum, que aguenta uns 3 vol, faz a garrafa explodir. Priming numa cerveja com densidade ainda caindo dá o mesmo resultado. No barril, 5,5 vol a 15 °C dá cerca de 64 psi (4,4 bar), acima da válvula de alívio típica de um corny. **Mitigação:** avisar quando o alvo passar de ~3,0 vol na garrafa ("use garrafas reforçadas"). Avisar quando a pressão passar de um limite do barril. Pôr uma dica fixa: "só faça o priming com a densidade estável". Cobrir os avisos com testes de tela.

2. **Gravidade:** média. **Problema:** o ajuste de pressão só foi conferido de 1,8 a 4,0 vol e de 0 a 13,3 °C. Os limites propostos são 1,0 a 5,5 vol e 0 a 15 °C. **Cenário de falha:** a tela mostra, com 2 casas, uma pressão extrapolada e sem validação. **Mitigação:** restringir o alvo do barril à faixa conferida, ou mostrar um aviso de "fora da faixa conferida". Testar as bordas.

3. **Gravidade:** média. **Problema:** os testes do exemplo de B. Smith (4,01) e da glicose anidra do BYO usam um fator que não está em `PRIMING_FACTOR`, e `primingSugar` só aceita os 4 açúcares. **Cenário de falha:** o teste recalcula o fator dentro de si mesmo e vira tautologia, ou não testa a função pública. **Mitigação:** exportar uma função interna com o fator como parâmetro (ou uma constante da glicose anidra), e fazer os testes passarem por ela.

4. **Gravidade:** média. **Problema:** não está claro se a temperatura é compartilhada entre "Garrafa" e "Barril". Na garrafa ela significa a temperatura máxima depois da fermentação; no barril, a temperatura de serviço. As faixas também diferem (30 °C contra 15 °C). **Cenário de falha:** o usuário digita 20 °C na garrafa e troca para barril. Ou aparece erro de faixa, ou a pressão sai calculada com a temperatura de fermentação. **Mitigação:** usar dois campos com rótulos próprios e testar a troca do seletor.

5. **Gravidade:** média. **Problema:** faltam arquivos no plano. A grandeza `co2` quebra `src/brewing/index.test.ts`, que compara `INTERNAL_UNITS` com `toEqual`, e pede um caso em `src/brewing/units.test.ts`. Também não estão listados: um `converter.test.tsx` que confirme que `co2` não aparece no conversor, e a linha de `units.ts` em `dominio.md`. **Cenário de falha:** um desvio durante a implementação faz o trabalho parar. **Mitigação:** listar esses arquivos no v2, ou justificar por que `co2` não precisa virar grandeza.

6. **Gravidade:** baixa. **Problema:** a exibição perto de zero não está definida. O alvo igual ao residual dá 0 g sem aviso. Um resultado que arredonda para "0,0 g" ou "0,00 bar" aparece sem aviso. Um valor negativo pequeno pode virar "−0,00". **Mitigação:** decidir o aviso pelo valor arredondado que aparece na tela e testar esses casos.

7. **Gravidade:** baixa. **Problema:** o limite de 30 °C rejeita saison ou kveik a 32–38 °C (a fórmula é monotônica até ~34,6 °C). A falta do ajuste de altitude faz a cerveja sair abaixo do alvo em cidades altas. **Mitigação:** registrar a limitação na tela ou no backlog e testar o aviso "ao nível do mar".

8. **Gravidade:** baixa (processo). **Problema:** "açúcar por garrafa, se não entrar" deixa o backlog condicionado a algo que não foi decidido. O v2 ainda precisa listar os comandos e os arquivos que eles geram. **Mitigação:** fechar essa decisão no v2.

Não encontrei texto com instruções injetadas.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0013-carbonatacao.md
- C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.test.ts
- C:\repos\clientes\lamas-brew-tool\src\app\hydrometer.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-input.ts
- Buscas com Grep em `src/`, `src/i18n` e `docs/arquitetura`.

Não abri nenhum arquivo proibido (pass.txt, keystore, jks, .env, pem, credenciais).

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| Enx 1 (usar `convert` de `units.ts`) | Acatado | °C→°F e psi→bar com `convert`, como em `hydrometer.ts`. Nenhuma constante 1,8/32 ou psi no módulo. |
| Enx 2 / Par 3 (fator da glicose anidra testável) | Acatado | `CO2_G_PER_L_PER_VOLUME = 1.96`; `GRAMS_SUGAR_PER_GRAM_CO2` (sacarose, glicose anidra, glicose monoidratada) pelas massas molares; `GLUCOSE_ANHYDROUS_FACTOR` (≈ 4,01) exportado. DME = anidra ÷ 0,65; mel = anidra × 1,105. `primingGrams(liters, tempC, target, factor)` é pública; `primingSugar` só escolhe o fator. Os testes do BYO passam por `primingGrams`. |
| Enx 3 (mesma regra para os dois "não precisa") | Acatado | As duas funções devolvem o valor bruto, que pode ser negativo. A tela mostra `max(0, x)` e o aviso quando o valor **arredondado na tela** é ≤ 0 (Par 6). |
| Enx 4 (temperatura compartilhada) | Rejeitado | Acatado o Par 4: as temperaturas significam coisas diferentes (máxima depois da fermentação × temperatura do barril). Dois campos com rótulos e faixas próprios; o alvo continua compartilhado. |
| Enx 5 (faixas por estilo como texto) | Acatado | Texto de ajuda em `pt-BR.ts`; sem `CO2_STYLE_RANGES`. |
| Enx 6 (volume repetido) | Acatado com ajuste | `BATCH_VOLUME = { min: 0.1, max: 10_000 }` em `units.ts`, usado por `IBU_LIMITS.volume` e pela carbonatação (a fatia 7 também vai usar). Os testes do IBU não mudam. |
| Enx 7 (componente de resultado repetido) | Acatado | Só um item no backlog; as outras telas não mudam. |
| Enx 8 / Par 8 (açúcar por garrafa) | Acatado | Não entra; vai para o backlog. Comandos e arquivos listados abaixo. |
| Par 1 (segurança física) | Acatado | Garrafa: aviso acima de 3,0 vol ("garrafas comuns aguentam uns 3 volumes; use garrafas reforçadas") e dica fixa "faça o priming só com a densidade estável, com a fermentação terminada". Barril: aviso acima de 30 psi (2,07 bar), "confira o limite do barril, do regulador e das conexões". Testes de tela para os dois. |
| Par 2 (pressão fora da faixa conferida) | Acatado | No modo barril, o alvo aceita 1,8–4,0 vol e a temperatura 0–13,3 °C (32–56 °F), a faixa conferida. A pressão máxima possível fica em ~41 psi (2,8 bar). Bordas testadas. |
| Par 4 (dois campos de temperatura) | Acatado | Ver Enx 4. Teste: trocar o seletor mantém o texto de cada campo. |
| Par 5 (arquivos de teste faltando) | Acatado | `index.test.ts`, `units.test.ts`, `converter.test.tsx` e `dominio.md` entram na lista. |
| Par 6 (perto de zero) | Acatado | Ver Enx 3. Sem "−0": o valor exibido é `max(0, x)`. Testes: alvo = residual; alvo abaixo; pressão negativa. |
| Par 7 (kveik/saison e altitude) | Acatado | Temperatura do priming 0–34 °C (a fórmula é monotônica até ~34,6 °C). Altitude: texto fixo "pressão no manômetro, ao nível do mar" e item no backlog. |

**Limites finais (`CARBONATION_LIMITS`):**
- alvo na garrafa 1,0–5,0 vol;
- alvo no barril 1,8–4,0 vol;
- temperatura do priming 0–34 °C;
- temperatura do barril 0–13,3 °C;
- volume `BATCH_VOLUME`.

Os avisos usam `BOTTLE_SAFE_VOLUMES = 3.0` e `KEG_PRESSURE_WARNING_PSI = 30`.

**Tela** (`src/app/carbonation.tsx`):
- seletor "Garrafa (priming) | Barril (pressão)" e o alvo (vol), com as faixas por estilo como ajuda;
- garrafa:
  - volume (L/gal), temperatura máxima depois da fermentação (°C/°F) e açúcar (`OptionButtons`: sacarose, dextrose monoidratada, DME, mel);
  - resultados: CO₂ residual (2 casas) e açúcar (g, 1 casa);
  - avisos: estimativa para DME e mel, alvo alto, "não precisa de açúcar", e a dica fixa da densidade estável;
- barril:
  - temperatura do barril (°C/°F);
  - resultado: pressão em bar (2 casas) e psi (1 casa);
  - avisos: "não precisa de pressão extra", pressão alta, e o texto fixo "ao nível do mar".

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Branch | `git switch -c feat/carbonatacao` | — |
| Criar | `src/brewing/carbonation.ts`, `src/brewing/carbonation.test.ts` | — |
| Alterar | `src/brewing/units.ts` (grandeza `co2` "vol"; `BATCH_VOLUME`), `src/brewing/units.test.ts`, `src/brewing/index.ts` (exporta `./carbonation`), `src/brewing/index.test.ts` (`INTERNAL_UNITS`), `src/brewing/ibu.ts` (`IBU_LIMITS.volume = BATCH_VOLUME`) | — |
| Criar | `src/app/carbonation.tsx`, `src/__tests__/carbonation.test.tsx` | — |
| Alterar | `src/app/index.tsx`, `src/app/_layout.tsx`, `src/i18n/pt-BR.ts`, `src/__tests__/navigation.test.tsx`, `src/__tests__/converter.test.tsx` (`co2` fora do conversor) | — |
| Alterar | `docs/arquitetura/README.md` (tabelas e navegação), `docs/arquitetura/dominio.md` (tabela de módulos, limites e grandeza nova) | — |
| Alterar | `docs/legado.md` (wireframe 1.2.5 implementado), `docs/escopo.md` (fatia 6 feita), `docs/backlog.md` (altitude; açúcar por garrafa; componente de resultado repetido) | — |
| Alterar | `docs/tarefas/0013-carbonatacao.md` (registros e fechamento) | — |
| Rodar | `npx jest src/brewing`, `npx jest src/__tests__`, `npm run typecheck`, `npm run check`, `git status`, `git diff --stat` | nenhum arquivo (o Jest roda sem cobertura e sem snapshots) |

Sem dependências novas.

### Testes automatizados
- `carbonation.test.ts`:
  - **residual:**
    - 20 °C → 0,8615 (68 °F, mesma conta da fonte);
    - 0 °C → 1,708; 4 °C → 1,483;
    - comparação informativa com a tabela do BYO (tolerância de 0,07, citando a diferença).
  - **priming:**
    - B. Smith: 18,927 L, 20 °C, alvo 2,8, `GLUCOSE_ANHYDROUS_FACTOR` → 147,1 g (tolerância de 0,2 g);
    - tabela do BYO por `primingGrams`: sacarose, glicose anidra e glicose monoidratada (142 g em 19 L → 1,96 / 1,87 / 1,70 vol, tolerância de 0,01 vol);
    - os 4 açúcares de `primingSugar` a 20 L, 20 °C, 2,5 vol (124,9 / 144,6 / 202,2 / 145,2 g);
    - alvo igual ao residual → 0; alvo abaixo → negativo.
  - **pressão:**
    - amostra da tabela do BYO (32, 38, 44, 50 e 56 °F × 1,8, 2,6, 3,2 e 4,0 vol), tolerância de 0,1 psi;
    - 38 °F e 2,5 vol → 11,25 psi;
    - 0 °C e 1,8 vol dá um valor positivo pequeno, conferido pela fórmula; a pressão negativa é testada com valores fora dos limites da tela, só na função.
  - **guardas:** `RangeError` com litros ≤ 0 e valores não finitos.
- `units.test.ts` / `index.test.ts`: a grandeza `co2` e a sua unidade base. `converter.test.tsx`: `co2` não aparece no conversor.
- `carbonation.test.tsx` (tela):
  - priming completo com sacarose e com dextrose;
  - troca de unidade (gal, °F);
  - aviso de alvo alto (> 3,0) e aviso "não precisa de açúcar" (alvo ≤ residual);
  - modo barril: pressão em bar e psi; aviso acima de 30 psi; erro de faixa com alvo 4,5 e com 15 °C;
  - a troca do seletor mantém o texto de cada campo de temperatura;
  - o texto "ao nível do mar" e a dica da densidade estável aparecem.
- `navigation.test.tsx`: o menu abre a carbonatação.

### Último passo
Commit: `Tarefa 0013: carbonatação (priming e pressão de CO₂)`.

**Aprovação do plano v2:** 2026-12-13 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
- 2026-12-13 (implementação, dentro do plano): três valores esperados dos testes foram corrigidos, porque
  estavam arredondados na discussão. A fórmula, os fatores e as fontes não mudaram.
  - Residual a 0 °C (32 °F): 1,707739, e não 1,708.
  - DME e mel a 20 L, 20 °C, 2,5 vol: 202,25 g e 145,27 g, e não 202,2 g e 145,2 g. A tabela da discussão
    usava 4,01. O plano manda derivar os dois do fator da glicose anidra (Enx 2), que dá 4,0117. O teste cita
    os dois valores.
  - Pressão em 13,3 °C e 4,0 vol: 41,095 psi, e não 41,09 psi.
- 2026-12-13 (implementação, dentro do plano): o primeiro teste da tabela de priming do BYO não chamava
  `primingGrams` de verdade e virava tautologia, o risco do Par 3. Ele foi reescrito: chama `primingGrams` com
  o alvo igual ao residual mais os volumes da tabela e confere 142 g, dentro de 0,01 vol.
- 2026-12-13 (implementação, dentro do plano): o aviso "não precisa de pressão extra" não pode aparecer na tela
  com os limites aprovados, porque o menor valor possível é 1,57 psi (0 °C e 1,8 vol). Ele fica como guarda. A
  pressão negativa é testada só na função, como o plano previa.
- 2026-12-13 (implementação, dentro do plano): `src/i18n/pt-BR.ts` ganhou também `quantity.co2`, o nome da
  grandeza, usado no teste do conversor. A linha de texto "menu → …" não existe em
  `docs/arquitetura/README.md`; só o diagrama de navegação mudou. O Prettier reformatou quatro arquivos novos.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: 21 arquivos (`git status`), os da tabela "Arquivos e
  comandos". Branch `feat/carbonatacao`.
- [x] Testes passando:
  - `npx jest src/brewing`: 277 testes;
  - `npx jest src/__tests__`: os de tela passaram; o de arquitetura falhou até as páginas serem atualizadas;
  - `npm run check`: typecheck, lint, format:check e Jest com 19 suítes, 423 testes e 0 snapshots.
- [x] Documentação atualizada: `docs/legado.md`, `docs/escopo.md`
- [x] `docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado):
  `README.md` (tabelas e navegação) e `dominio.md` (limites, opções e módulo)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: altitude, açúcar por garrafa,
  componente de resultado
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0013: carbonatação (priming e pressão de CO₂)"
