# 0009 — ABV por densímetro

- **Status:** fechada
- **Aberta em:** 2026-12-11

## 1. Contexto
Fatia 3 da Fase 1 (`docs/escopo.md`): calcular o teor alcoólico (ABV) a partir das leituras de OG e FG
no densímetro, cada uma com a sua temperatura. No legado é a aba "densímetro" da tela ABV
(`calculatorHandler` em `js/math.js`; `docs/legado.md`, item 2). A fatia 4 (refratômetro) vai reaproveitar
a mesma conta de ABV.

## 2. Discussão
**O legado** (lido em `lamas-app-src/www/js/math.js`, só como referência):
1. corrige a OG e a FG pela tabela de temperatura (calibração fixa em 20 °C) e arredonda cada uma para
   3 casas;
2. ABV pela fórmula "alternativa" de Hall: `ABV = 76,08·(OG − FG)/(1,775 − OG) · (FG/0,794)`;
3. mostra a OG e a FG corrigidas e o ABV, com 3 casas.

Não trata FG maior que OG (ABV negativo) nem campos vazios de forma explícita.

**Fórmulas comparadas** (node, 2026-12-11):

| OG | FG | Hall | Simples 131,25·(OG − FG) |
|---|---|---|---|
| 1,040 | 1,008 | 4,21 | 4,20 |
| 1,050 | 1,010 | 5,34 | 5,25 |
| 1,060 | 1,012 | 6,51 | 6,30 |
| 1,080 | 1,015 | 9,10 | 8,53 |
| 1,100 | 1,020 | 11,58 | 10,50 |
| 1,120 | 1,025 | 14,24 | 12,47 |

A simples é a mais conhecida; Hall é mais precisa em cerveja forte e é a do legado.

**Decisões do usuário (2026-12-11):**
- Fórmula: **escolha na tela**, com Hall como padrão (paridade com o legado).
- ABV com **1 casa decimal** (o legado mostrava 3, mas o densímetro tem precisão de 0,001).

**Correção de temperatura:** usa a função da 0007 (`correctHydrometerReading`), não a tabela do legado. Com
as duas leituras a 20 °C o ABV é idêntico ao do legado (correção zero). Com outras temperaturas, ele difere
um pouco, pela troca da tabela e porque o legado arredondava a OG e a FG antes da conta. Exemplo: OG 1,050 a
30 °C e FG 1,010 a 25 °C dá 5,635% no legado (OG 1,053 e FG 1,011 depois do arredondamento) e 5,562% no
novo. A diferença é a já registrada na 0007. (Valor corrigido em 2026-12-11; ver "Erros e revisões".)

**Casos de borda:**
- FG maior que OG: o ABV seria negativo. A tela mostra um erro ("A FG não pode ser maior que a OG") e
  nenhum resultado. FG igual à OG dá 0,0%.
- Denominador de Hall (1,775 − OG): a leitura vai até 1,200, mas a OG **corrigida** pode passar disso
  (cerca de 1,25 com leitura 1,200 a 100 °C e calibração a 0 °C). Mesmo assim fica longe de 1,775.
  (Texto corrigido em 2026-12-11, paranoico item 4.)
- Arredondamento: a conta usa os valores corrigidos sem arredondar; só a exibição arredonda.
- Aviso acima de 60 °C: vale para cada uma das duas temperaturas.

## 3. Proposta v1
- `src/brewing/abv.ts` (novo, puro):
  - `type AbvFormula = "hall" | "simple"` e `ABV_FORMULAS` (lista, com Hall primeiro);
  - `abvFromGravity(og, fg, formula = "hall")`: ABV em %; lança `RangeError` se a OG ou a FG estiver fora
    da faixa de leitura da 0007 ou se a FG for maior que a OG;
  - comentário com as duas fórmulas e as fontes.
- `src/brewing/abv.test.ts`:
  - paridade com o legado: leituras a 20 °C, valores calculados pela fórmula do legado (`math.js`);
  - a tabela acima nas duas fórmulas;
  - FG = OG dá 0; FG > OG e valores fora da faixa lançam `RangeError`;
  - a fórmula padrão é Hall.
- `src/brewing/index.ts`: exporta `./abv`.
- `src/app/abv.tsx` (tela nova):
  - campos: leitura da OG e temperatura da OG; leitura da FG e temperatura da FG; temperatura de
    calibração (começa em 20,00, compartilhada pelas duas leituras), todos com `useQuantityField`;
  - seletor de fórmula (dois botões, Hall marcado);
  - resultado: OG e FG corrigidas (3 casas) e ABV (1 casa, "—" quando incompleto);
  - erro de FG > OG e aviso de esfriar a amostra (acima de 60 °C), em alerta.
- `src/components/`: o seletor de fórmula reaproveita o visual dos botões de unidade do `QuantityField`
  (extrair um componente de opções, se ficar mais simples; os revisores decidem).
- `src/app/index.tsx` (item no menu de calculadoras) e `src/app/_layout.tsx` (título).
- `src/i18n/pt-BR.ts`: textos da tela.
- `src/__tests__/abv.test.tsx`: tela (resultado, troca de fórmula, FG > OG, campo vazio, aviso, unidade
  °F); `navigation.test.tsx`: rota `/abv` no menu.
- `docs/escopo.md` (fatia 3 feita) e `docs/legado.md` (item 2: o que mudou no app novo).
- Sem dependências novas. Branch `feat/abv-densimetro`.

**Validação da v1:** 2026-12-11 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 está enxuta e reaproveita bem a 0007. Os ajustes abaixo tiram uma validação que sobra (e que tem um defeito), evitam usar exceção para controlar a tela e juntam testes repetidos.

1. **O que mudar:** em `abvFromGravity`, tirar a checagem da faixa de leitura da 0007 (0,98–1,200). Guardar só três coisas: valores finitos, `og < 1,775` (denominador de Hall) e `fg <= og`. **Por quê:** a função recebe valores **já corrigidos**, e a correção leva o valor para fora da faixa de leitura. Pela fórmula da 0007, uma leitura de 1,200 a 100 °C vira cerca de 1,25. Com a checagem da v1, uma entrada que a tela aceita faria a função lançar `RangeError` dentro da tela. A faixa de leitura já é validada no campo (`useQuantityField`), então a checagem é duplicada e está no lugar errado. **Impacto:** alto. **Custo:** baixo.

2. **O que mudar:** a tela compara `fgCorrigida > ogCorrigida` antes de chamar a função e mostra o erro. O `RangeError` fica só como guarda, como na 0007 ("a tela valida antes"). **Por quê:** não se usa try/catch para controlar o fluxo da tela, e a regra fica visível onde a mensagem nasce. O plano deve dizer que a comparação usa os valores **corrigidos**. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** extrair o grupo de botões do `QuantityField` (linhas 139–161 de `src/components/quantity-field.tsx`) para um `OptionButtons`, com as props `options: {id, label, accessibilityLabel}[]`, `selected` e `onSelect`. O `QuantityField` passa a usar esse componente, e o seletor de fórmula também. **Por quê:** é o mesmo visual e a mesma acessibilidade (`accessibilityState.selected`). A fatia 4 (refratômetro e WCF) e a carbonatação devem precisar de seletores parecidos. O custo é baixo agora, mas depois que o padrão tiver sido copiado algumas vezes vai ficar caro juntar. **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** uma só fonte para as fórmulas: `const ABV_FORMULAS = ["hall", "simple"] as const; type AbvFormula = (typeof ABV_FORMULAS)[number]`. A conta pode ficar num `Record<AbvFormula, (og, fg) => number>`, sem switch. **Por quê:** a lista e o tipo não se desencontram, e uma terceira fórmula entra numa linha só. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** juntar os testes. A coluna Hall da tabela já são valores da fórmula do legado a 20 °C, ou seja, ela já é o teste de paridade. E "padrão é Hall" se resolve chamando a função sem o terceiro argumento nessas mesmas linhas. Ficam a tabela (as duas colunas), as bordas e um caso com temperatura diferente de 20 °C (5,562%, com a referência do legado 5,493% citada no comentário). **Por quê:** menos casos repetidos, a mesma cobertura. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** um único aviso de esfriar a amostra quando qualquer uma das duas temperaturas passar de 60 °C, usando `needsCoolingWarning` nas duas. Opcional: pôr o aviso ao lado do campo da temperatura que passou do limite. **Por quê:** menos estado e menos textos no i18n. A mensagem já serve para os dois casos. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar (opcional):** não criar um hook genérico de "leitura + temperatura". As constantes `READING_DECIMALS` e `TEMPERATURE_DECIMALS` podem ser repetidas na tela nova ou ir para um módulo pequeno fora de `src/app/`. Importar de um arquivo de rota do expo-router não é boa ideia. **Por quê:** o refratômetro trabalha com Brix e não tem esse par de campos, então a abstração não se paga agora. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** função pura com a fórmula como parâmetro e Hall como padrão (já serve à fatia 4 e às estimativas da Fase 2), conta sem arredondar, calibração compartilhada, sem dependências novas.

Não encontrei texto com instruções nos arquivos lidos.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0009-abv-densimetro.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\docs\legado.md (busca pelos trechos de ABV)
- C:\repos\clientes\lamas-brew-tool\src\app\hydrometer.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\converter.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\index.tsx (busca)
- C:\repos\clientes\lamas-brew-tool\src\brewing\hydrometer.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.ts
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-input.ts
### Paranoico
## Parecer do paranoico
A proposta tem um defeito que derruba a tela. A guarda de faixa de `abvFromGravity` é aplicada a leituras **já corrigidas**, que saem com facilidade de [0,98; 1,20] mesmo com entradas válidas. O restante são ambiguidades que o Plano v2 precisa resolver.

1. **Gravidade:** alta. **Problema:** `abvFromGravity` lança `RangeError` quando a OG ou a FG passa da faixa de leitura da 0007. Só que a tela chama a função com os valores corrigidos, e a correção multiplica a leitura por p(T_amostra)/p(T_calibração), um fator que pode passar de 1,04 ou ficar abaixo de 1. **Cenário de falha:** fiz as contas à mão com o polinômio de `src/brewing/hydrometer.ts`, os números são aproximados. OG 1,200 a 60 °C com calibração em 20 °C dá cerca de 1,218. FG 0,980 a 0 °C dá cerca de 0,978. Com calibração em 0 °C e amostra a 100 °C, a OG 1,200 chega a cerca de 1,25. Em todos esses casos o `throw` acontece durante a renderização, e a tela quebra (erro vermelho em desenvolvimento, encerramento do app em produção). **Mitigação:** a guarda de `abvFromGravity` não deve usar `HYDROMETER_LIMITS.reading`. Use uma guarda física (valores finitos, maiores que 0, OG menor que 1,775) e deixe a faixa de leitura só nos campos. A tela nunca deve depender de exceção: ela testa FG > OG antes de chamar a função. Faltam testes para OG 1,200 a 60 °C e 100 °C e para FG 0,980 a 0 °C, conferindo que a tela continua de pé.

2. **Gravidade:** média. **Problema:** a proposta não diz se FG > OG é testado nas leituras brutas ou nas corrigidas. Com temperaturas diferentes, os dois testes dão resultados diferentes. **Cenário de falha:** FG bruta menor que a OG, mas a correção inverte a ordem. Ou o contrário: as duas aparecem como "1,050", mas por um resíduo de 1e-6 aparece o erro "A FG não pode ser maior que a OG". **Mitigação:** comparar os valores corrigidos e com tolerância (por exemplo `LIMIT_TOLERANCE`, ou meio milésimo, que é a resolução exibida). Quando FG ≈ OG, o resultado deve ser 0,0 e nunca "-0,0". Testar os dois casos.

3. **Gravidade:** média. **Problema:** o teste de "paridade com o legado" usa "valores calculados pela fórmula do legado", ou seja, a mesma fórmula que está sendo implementada. É tautológico e não pega um erro de transcrição. **Mitigação:** usar valores de referência independentes, fixados como literais no teste e com a fonte citada (por exemplo, o exemplo 5,493% da Discussão ou uma execução documentada do `math.js`). Incluir um caso a 20 °C em que o legado arredonda para 3 casas antes da conta.

4. **Gravidade:** baixa. **Problema:** a justificativa do denominador de Hall ("a OG vai até 1,200") está errada, porque a OG corrigida passa de 1,200 (ver item 1). A conclusão continua certa: o máximo fica perto de 1,25, longe de 1,775. Mas a guarda proposta é exatamente a que quebra. **Mitigação:** corrigir o texto e fazer a guarda de 1,775 explícita.

5. **Gravidade:** baixa. **Problema:** o aviso "acima de 60 °C vale para cada uma das duas temperaturas" não diz se aparecem dois alertas, um junto de cada campo, ou um só. **Mitigação:** decidir no v2 e testar os dois campos.

6. **Gravidade:** baixa. **Problema:** o ABV é calculado com os valores sem arredondar, mas a OG e a FG aparecem com 3 casas. Quem refizer a conta à mão com os valores da tela pode chegar a uma diferença de 0,1 no ABV. **Mitigação:** registrar isso em `docs/legado.md` junto com a mudança da fatia 3.

7. **Gravidade:** média (processo). **Problema:** "extrair um componente de opções, se ficar mais simples; os revisores decidem" deixa o conjunto de arquivos em aberto. Os revisores não decidem, quem decide é o usuário ao aprovar o v2. Um arquivo novo em `src/components/` fora da lista seria um desvio. **Mitigação:** o v2 fixa a decisão e lista o arquivo exato (e o teste, se houver), além dos comandos e do que eles geram (por exemplo, se houver snapshots do Jest ou alteração em `package-lock.json`, mesmo sem dependência nova).

8. **Gravidade:** baixa. **Problema:** a escolha de fórmula não é salva. Ao sair da tela, volta a Hall. **Mitigação:** aceitável no MVP. Basta deixar explícito no v2 que esse é o comportamento esperado.

Não encontrei texto com instruções embutidas no arquivo da tarefa. A linha "V1 validada" é só um registro e não serve como aprovação de nada.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0009-abv-densimetro.md, C:\repos\clientes\lamas-brew-tool\src\brewing\hydrometer.ts, C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts, C:\repos\clientes\lamas-brew-tool\src\brewing\index.test.ts, C:\repos\clientes\lamas-brew-tool\src\app\hydrometer.tsx, C:\repos\clientes\lamas-brew-tool\src\components\quantity-input.ts, e C:\repos\clientes\lamas-brew-tool\docs\legado.md (só uma busca pela fórmula de Hall). Não abri nenhum arquivo proibido (pass.txt, keystore, jks, .env, pem, credenciais).

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 / P1 / P4 — guarda da função | Acatado | `abvFromGravity` não usa a faixa de leitura. Lança `RangeError` só se um valor não for finito ou for ≤ 0, se a OG for ≥ 1,775 ou se a FG passar da OG além de `LIMIT_TOLERANCE`. A faixa de leitura continua só nos campos. Conferido (node): 1,200 a 60 °C → 1,2182; 1,200 a 100 °C com calibração 0 °C → 1,2520; 0,980 a 0 °C → 0,9782. |
| E2 / P2 — FG > OG na tela | Acatado | A tela compara os valores **corrigidos**: se `fg > og + LIMIT_TOLERANCE`, mostra o erro e não chama a função (a exceção é só guarda). Com FG ≈ OG (diferença até a tolerância), o resultado é 0,0, nunca "-0,0": a função devolve `Math.max(0, abv)`. Tolerância de meio milésimo rejeitada: esconderia uma inversão real. |
| E3 / P7 — componente de opções | Acatado | Novo `src/components/option-buttons.tsx` (`OptionButtons`: `options: {id, label, accessibilityLabel}[]`, `selected`, `onSelect`). O `QuantityField` passa a usá-lo (mesmo visual e acessibilidade); os testes existentes do conversor e do densímetro cobrem a troca. Sem arquivo de teste próprio: a tela de ABV testa a seleção de fórmula. |
| E4 — uma fonte para as fórmulas | Acatado | `ABV_FORMULAS = ["hall", "simple"] as const`, `AbvFormula` derivado dela e a conta num `Record<AbvFormula, …>`. |
| E5 / P3 — testes de paridade | Acatado, com valores de uma execução do legado | Os valores do legado vêm de uma execução das funções de `lamas-app-src/www/js/math.js` (`densimeterReadingCorrection`, `roundTo` e a fórmula de `calculatorHandler`) em node, em 2026-12-11, fixados como literais com a fonte citada. A tabela de fórmulas não serve de paridade, porque foi calculada com a própria fórmula. Casos: ver "Testes". |
| E6 / P5 — aviso de temperatura | Acatado | Um só aviso, depois dos campos, quando qualquer uma das duas temperaturas passar de 60 °C (`needsCoolingWarning` nas duas). Testado com cada campo. |
| E7 — sem hook genérico | Acatado | As constantes de casas decimais são repetidas na tela nova. |
| P6 — arredondamento da exibição | Acatado | Registrado em `docs/legado.md` (item 2): o app novo calcula com a OG e a FG sem arredondar, e refazer a conta com os valores da tela pode diferir em 0,1. |
| P8 — fórmula não é salva | Acatado | Comportamento esperado: ao abrir a tela, volta para Hall. |

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c feat/abv-densimetro` (leva o arquivo da tarefa e o índice) | nenhum |
| Criar | `src/brewing/abv.ts`, `src/brewing/abv.test.ts` | — |
| Alterar | `src/brewing/index.ts` (exporta `./abv`) | — |
| Criar | `src/components/option-buttons.tsx` | — |
| Alterar | `src/components/quantity-field.tsx` (usa `OptionButtons`) | — |
| Criar | `src/app/abv.tsx` | — |
| Alterar | `src/app/index.tsx` (menu), `src/app/_layout.tsx` (título), `src/i18n/pt-BR.ts` (textos) | — |
| Criar | `src/__tests__/abv.test.tsx` | — |
| Alterar | `src/__tests__/navigation.test.tsx` (rota `/abv`) | — |
| Alterar | `docs/legado.md` (item 2), `docs/escopo.md` (fatia 3 feita) | — |
| Alterar | `docs/tarefas/0009-abv-densimetro.md`, `docs/tarefas/README.md` | — |
| Verificar | `npx jest src/brewing`, depois `npm run check` | `.expo/cache/eslint/` (ignorado); nenhum snapshot (não usamos) |
| Verificar | `git status` e `git diff --stat`: só os arquivos acima; `package.json` e `package-lock.json` intactos | nenhum |
| Commit | ver "Último passo" | — |

### Testes automatizados
`src/brewing/abv.test.ts`:
- Paridade com o legado (execução de `math.js`, literais): OG 1,050 / FG 1,010 a 20 °C → 5,339; OG 1,080 /
  FG 1,015 a 20 °C → 9,096 (Hall, chamada sem o terceiro argumento, o que cobre o padrão). Tolerância de
  meio milésimo (o legado arredonda para 3 casas).
- Arredondamento do legado: leituras 1,0505 / 1,0104 a 20 °C → legado 5,480 (arredonda a OG para 1,051 antes
  da conta); o novo calcula sem arredondar, e o teste fixa o valor novo e cita o do legado.
- Com temperatura (correção da 0007 + Hall): OG 1,050 a 30 °C, FG 1,010 a 25 °C → 5,562 no novo; o
  comentário cita 5,635 do legado. Também OG 1,060 a 25 °C, FG 1,012 a 20 °C → valor novo, citando 6,655 do
  legado.
- Fórmula simples: 131,25·(OG − FG) (ex.: 1,050 / 1,010 → 5,25; 1,100 / 1,020 → 10,50).
- Bordas: FG = OG → 0 (e não −0, `Object.is`); FG maior que a OG dentro da tolerância → 0; FG maior além
  da tolerância lança `RangeError`; OG ≥ 1,775, valor ≤ 0 e `NaN`/`Infinity` lançam `RangeError`; OG
  corrigida de 1,2520 não lança.
- `ABV_FORMULAS` começa por Hall.

`src/__tests__/abv.test.tsx`:
- resultado com os cinco campos (OG e FG corrigidas com 3 casas, ABV com 1 casa, vírgula decimal);
- "—" com qualquer campo vazio;
- troca de fórmula (Hall → simples muda o ABV; Hall começa marcado, `accessibilityState.selected`);
- FG > OG mostra o erro e "—";
- aviso acima de 60 °C pela temperatura da OG e, em outro caso, pela da FG;
- leitura em °F na temperatura;
- telas que não podem quebrar: OG 1,200 a 60 °C; OG 1,200 a 100 °C com calibração 0 °C; FG 0,980 a 0 °C.

`src/__tests__/navigation.test.tsx`: o menu abre `/abv`.

### Último passo
Commit: `Tarefa 0009: ABV por densímetro`.

**Aprovação do plano v2:** 2026-12-11 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
- 2026-12-11 (antes da v2): na Discussão, o ABV do legado para OG 1,050 a 30 °C e FG 1,010 a 25 °C estava
  como 5,493%, calculado à mão com um arredondamento errado. A execução das funções do `math.js` dá 5,635%
  (OG 1,053, FG 1,011). Texto corrigido; os pareceres foram escritos com o valor antigo e ficam como estão.
- 2026-12-11 (antes da v2): a justificativa do denominador de Hall foi corrigida (paranoico item 4).
- 2026-12-11 (implementação, dentro do plano): `abv.ts` exporta também `finalAboveOriginal(og, fg)`, a
  comparação `fg > og + LIMIT_TOLERANCE` do plano, para a tela e a guarda usarem a mesma regra. O primeiro
  `npm run check` acusou formatação em `src/app/abv.tsx`; corrigido com `npx prettier --write` no arquivo.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: 15 arquivos (`git status`), os da tabela
  "Arquivos e comandos"; `package.json` e `package-lock.json` intactos. Branch `feat/abv-densimetro`.
- [x] Testes passando: `npx jest src/brewing` (4 suítes, 193 testes); `npm run check` (typecheck, lint,
  format:check, Jest 12 suítes / 303 testes, 0 snapshots).
- [x] Documentação atualizada: `docs/legado.md` (item 2) e `docs/escopo.md` (fatia 3 feita)
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): não há
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: nenhuma
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0009: ABV por densímetro"
