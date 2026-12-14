# 0014 — Inoculação de fermento

- **Status:** fechada
- **Aberta em:** 2026-12-13

## 1. Contexto
Fatia 7 da Fase 1 (`docs/escopo.md`), a última da fase: calcular quanto fermento inocular. O legado tinha a
tela `inocolation.html` incompleta e fora do menu (bug B8, `docs/legado.md`).

## 2. Discussão
**O legado** (`lamas-app-src/www/pages/inocolation.html`, lido só como referência) tem quatro entradas e
nenhum cálculo:
- fabricante: Mangrove Jack's ou WLP (White Labs);
- tipo: ale ou lager;
- volume e OG.

As chaves de texto não existem em `locales.js`. Não há paridade a testar.

**Fórmula** (padrão das calculadoras e da literatura):
- células necessárias (bilhões) = taxa (milhões de células/mL/°P) × volume (L) × °P;
- °P a partir da OG: usa `gravityToBrix` de `src/brewing/refractometer.ts` (tarefa 0010). Brix e Plato
  diferem em menos de 0,005 entre 1,040 e 1,100, comparados em node (2026-12-13) com o polinômio de
  Plato usual.

**Taxas** (milhões de células/mL/°P):
- ale 0,75 e lager 1,5: C. White e J. Zainasheff, livro "Yeast" (citado pela Beer & Brewing e pela
  MoreBeer);
- presets do Brewfather (docs.brewfather.app, "Yeast Calculator"): ale até 1,060 0,75; ale ≥ 1,060 1,0;
  lager até 1,060 1,5; lager ≥ 1,060 2,0; a faixa do controle vai de 0,35 a 2,5;
- a AHA usa 1,0 como regra geral e 1,5 a 2 vezes isso para lager.

**Contagens por marca**, todas do fabricante e consultadas em 2026-12-13. As de fermento seco são
**mínimos** garantidos, então a conta tende a pedir um pouco de fermento a mais.

| Marca / linha | Tipo | Contagem | Embalagem | Fonte |
|---|---|---|---|---|
| Fermentis SafAle (US-05, S-04) | seco | > 10 bilhões/g | 11,5 g | página do produto (fermentis.com) |
| Fermentis SafLager (W-34/70) | seco | > 6 bilhões/g | 11,5 g | página do produto (fermentis.com) |
| Lallemand LalBrew | seco | ≥ 5 bilhões/g | 11 g | ficha técnica (cópia em distribuidor; o site do fabricante recusou o acesso) |
| Mangrove Jack's Craft Series | seco | > 5 bilhões/g | 10 g | livreto do fabricante V6, 2019 (cópia em revendedor; o site recusou) |
| White Labs PurePitch Next Generation | líquido | 2,15 bilhões/mL × 70 mL ≈ 150 bilhões | 1 pacote | FAQ da White Labs; o total por pacote é conta minha |
| Wyeast Activator | líquido | mínimo de 100 bilhões | 1 pacote | wyeastlab.com |
| Imperial Yeast (homebrew) | líquido | 200 bilhões | 1 pacote | FAQ da Imperial |

Não há contagem de fabricante para as marcas brasileiras pesquisadas (LevTeck, Bio4). Proposta: duas
opções "Outro seco" (bilhões/g e gramas por sachê editáveis) e "Outro líquido" (bilhões por pacote
editável), para cobrir as marcas sem ficha.

**Viabilidade:** um campo em %, padrão 100 %. A dica diz que o fermento líquido perde viabilidade com o
tempo e que as contagens do fermento seco já são mínimos. A regra linear de 0,7 % por dia que circula nas
calculadoras não tem origem confirmada, e o próprio fabricante do PurePitch publica um decaimento mais
lento; por isso ela não entra.

**Exemplos** (20 L, OG 1,050 = 12,39 °P, viabilidade 100 %):

| Taxa | Células | Fermentis SafAle | Wyeast | White Labs | Imperial |
|---|---|---|---|---|---|
| ale 0,75 | 185,8 bi | 18,6 g → 2 sachês | 1,86 → 2 pacotes | 1,24 → 2 | 0,93 → 1 |
| lager 1,5 | 371,6 bi | 37,2 g → 4 sachês | 3,72 → 4 | 2,48 → 3 | 1,86 → 2 |

**Decisões do usuário (2026-12-13):**
- Calcula **células e pacotes**; o starter fica no backlog.
- Fermento por **lista de marcas**.
- **Viabilidade informada pelo usuário** (%).
- Taxa por **presets, com valor editável**.

**Pontos de projeto:**
- A tela mostra:
  - as células necessárias, em bilhões, com 0 casas;
  - para o seco, os gramas, com 1 casa, e os sachês, arredondados para cima;
  - para o líquido, os pacotes, com 2 casas, e o número a comprar, arredondado para cima;
  - a taxa real com os pacotes arredondados, com 2 casas, para o usuário ver o excesso.
- Os presets preenchem o campo da taxa, e o usuário pode editar o valor depois. A taxa fica entre 0,25 e
  3,0.
- Viabilidade de 1 a 100 %. Com 0 % a conta não faz sentido.
- Volume em `BATCH_VOLUME`. OG na faixa do densímetro, de 1,000 a 1,200: é preciso °P > 0.
- Uma tela de lager com fermento de ale, ou o contrário, não é barrada: a marca e a taxa são escolhas
  independentes.
- Nada é salvo, como nas outras calculadoras.

## 3. Proposta v1
- `src/brewing/yeast.ts` (novo, puro):
  - `PITCH_RATES` (ale 0,75; aleStrong 1,0; lager 1,5; lagerStrong 2,0);
  - `YEAST_PRODUCTS`, uma tabela por marca com tipo (`dry` ou `liquid`), bilhões por g ou por pacote, g
    por sachê e a fonte no comentário, mais `customDry` e `customLiquid`;
  - `cellsNeeded(rate, liters, gravity)` em bilhões, com °P por `gravityToBrix`;
  - `yeastAmount(cells, product, viabilityPercent)`, que devolve gramas e sachês (seco) ou pacotes
    (líquido), sem arredondar, e a contagem arredondada para cima;
  - `actualPitchRate(...)`;
  - `YEAST_LIMITS` (taxa 0,25–3,0; viabilidade 1–100 %; volume `BATCH_VOLUME`; OG 1,000–1,200; contagens
    editáveis com faixas a definir no v2);
  - comentário com as fórmulas e as fontes.
- `src/brewing/yeast.test.ts`:
  - os exemplos da tabela acima;
  - a conversão para °P comparada com o polinômio de Plato;
  - viabilidade de 50 %, que dobra a quantidade;
  - arredondamento para cima nas bordas (exatamente 1,0 pacote → 1);
  - `RangeError` como guarda.
- `src/brewing/index.ts` exporta `./yeast`.
- `src/components/quantity-field.tsx`: o hook ganha um jeito de preencher o valor por fora (`setBase`),
  para os presets da taxa. Os campos atuais não mudam.
- `src/app/yeast.tsx` (tela nova):
  - volume (L/gal), OG (SG), taxa (presets e campo), marca (`OptionButtons`) e viabilidade (%);
  - campos extras para "Outro seco" e "Outro líquido".
- Unidade nova para a taxa (milhões/mL/°P) e para as contagens (bilhões), como grandezas de uma unidade
  só, definidas no v2.
- `src/app/index.tsx`, `src/app/_layout.tsx` e `src/i18n/pt-BR.ts`.
- `src/__tests__/yeast.test.tsx` e `navigation.test.tsx`.
- Documentação:
  - `docs/arquitetura/` (README e domínio);
  - `docs/legado.md` (B8 resolvido);
  - `docs/escopo.md` (fatia 7 feita; Fase 1 completa);
  - `docs/backlog.md` (starter; marcas brasileiras quando houver ficha; viabilidade pela data).
- Sem dependências novas. Branch `feat/inoculacao`.

**Validação da v1:** "V1 validada" (usuário, 2026-12-13).

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 está bem delimitada. Dá para enxugá-la em quatro pontos: não mexer no hook compartilhado, usar um só formato de dados por produto, fazer uma só função de cálculo e não criar grandezas novas sem necessidade.

1. **O que mudar:** em vez de criar `setBase` em `useQuantityField`, recriar o campo da taxa com `key={presetId}` e `initialBase={PITCH_RATES[presetId]}`. **Por quê:** `src/components/quantity-field.tsx` é usado por todas as telas e hoje não tem estado controlado por fora. O campo da taxa tem uma unidade só, então recriá-lo não perde nada. Na Fase 2, a receita vai carregar os valores na montagem da tela, e para isso `initialBase` já basta. Só falta decidir no v2 qual preset aparece marcado quando o valor editado deixa de bater com ele. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** dar a todos os produtos o mesmo formato, `{ kind, billionsPerPack, billionsPerGram? }`. No fermento seco, `billionsPerPack = billionsPerGram × gramas por sachê`. **Por quê:** a conta fica uma só (`pacotes = células / (billionsPerPack × viabilidade)`), e os gramas só se calculam quando existe `billionsPerGram`. Os casos "Outro seco" e "Outro líquido" passam a montar um objeto do mesmo tipo, sem caminho próprio. Esse formato também serve depois como ingrediente "fermento" da receita (Fase 2). **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** juntar `cellsNeeded`, `yeastAmount` e `actualPitchRate` numa função `pitchYeast(input)` que recebe um objeto e devolve `{ cells, grams?, packs, packsToBuy, actualRate }`, no padrão de `primingSugar(input)` em `src/brewing/carbonation.ts`. `cellsNeeded` pode continuar exportada para os testes. **Por quê:** a taxa real depende das mesmas entradas. Com funções separadas, a tela teria de repassar os mesmos parâmetros três vezes, e a guarda (`RangeError`) também ficaria repetida três vezes. **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** criar só uma grandeza nova, `pitchRate` (milhões/mL/°P), no padrão de `co2` em `src/brewing/units.ts`. O "g por sachê" usa a grandeza `mass`, que já existe (unidade inicial g). As contagens (bilhões/g e bilhões/pacote) podem usar uma grandeza `cells` ("bi"), com o "por g" ou "por pacote" no rótulo do campo. **Por quê:** evita criar uma grandeza para cada combinação de unidades. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** definir agora, e não no v2, uma faixa de OG compartilhada (por exemplo `WORT_GRAVITY` em `units.ts`, ao lado de `BATCH_VOLUME`), com mínimo acima de 1,000. **Por quê:** já há três faixas de densidade parecidas (`hydrometer.ts` 0,98–1,2, `refractometer.ts` `ogGravity` e a de 1,000–1,200 proposta aqui), e a receita da Fase 2 vai precisar de mais uma. Além disso, com OG = 1,000 o °P é 0, as células dão 0 e a taxa real divide por zero. A própria tarefa diz que é preciso °P > 0, mas a faixa proposta deixa entrar 1,000. **Impacto:** médio. **Custo:** baixo.

6. **O que mudar:** definir as faixas das contagens editáveis já no plano v2, com números concretos, sem deixar "a definir". **Por quê:** sem esses números, os testes de guarda e os textos de erro não têm como ser listados no plano. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** o teste que compara Brix com o polinômio de Plato pode ser um único caso com tolerância de 0,005, em vez de uma varredura. **Por quê:** ele só documenta uma aproximação já decidida. **Impacto:** baixo. **Custo:** baixo.

Não encontrei texto com instruções embutidas nos arquivos lidos.

**Já está bom:** módulo puro, nenhuma dependência nova, nada é salvo, reaproveita `gravityToBrix`, `BATCH_VOLUME` e `OptionButtons`, e as fontes estão documentadas.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0014-inoculacao.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-input.ts
- C:\repos\clientes\lamas-brew-tool\src\app\carbonation.tsx
- C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\refractometer.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\carbonation.ts
- C:\repos\clientes\lamas-brew-tool\src\brewing\hydrometer.ts (só uma linha, encontrada por busca)
### Paranoico
## Parecer do paranoico
A fórmula e os exemplos conferem: 12,39 °P e 185,8 bi batem com `gravityToBrix`. Os riscos estão no arredondamento para cima, nas faixas com borda zero, nas contagens editáveis sem faixa definida, no `setBase` e em arquivos que a v1 não lista.

1. **Gravidade:** alta. **Problema:** o resultado passa por `Math.ceil` depois de contas em ponto flutuante. **Cenário de falha:** células ÷ contagem dá 2,0000000000000004 e a tela manda comprar 3 pacotes. O teste "exatamente 1,0 → 1" passa se for montado com literais, mas a mesma borda falha quando o valor sai da conta completa (taxa × L × °P ÷ contagem ÷ viabilidade). **Mitigação:** fazer `Math.ceil(x − 1e-9)` ou arredondar para 6 casas antes. O teste da borda deve partir de entradas que caem na borda pela conta inteira.

2. **Gravidade:** alta. **Problema:** a faixa da OG começa em 1,000 e a própria proposta diz que "é preciso °P > 0". Além disso, `validate` aceita `min − 1e-9`. **Cenário de falha:** com OG 1,000 o resultado é 0 células e 0 sachês, e `actualPitchRate` divide por zero (NaN ou Infinity). Com 0,9999999995 o °P fica negativo e as células também. **Mitigação:** mínimo de 1,001 (ou outro valor > 1) e guarda `RangeError` para °P ≤ 0 em `cellsNeeded` e `actualPitchRate`.

3. **Gravidade:** alta. **Problema:** as faixas das contagens editáveis de "Outro seco/líquido" ficaram "a definir no v2". **Cenário de falha:** com bilhões/g ou g/sachê em 0, a divisão por zero mostra "Infinity sachês". Outro caso: um campo escondido de "Outro" com erro bloqueia o resultado de uma marca da lista. **Mitigação:** definir no v2 mínimos > 0 e máximos plausíveis. Só validar os campos do produto selecionado. A função pura lança `RangeError` com contagem ≤ 0.

4. **Gravidade:** média. **Problema:** `setBase` em `quantity-field.tsx` precisa manter `pinnedBase` coerente com o texto. **Cenário de falha:** o preset 0,75 é formatado com `decimals` 1, a tela mostra "0,8" e a conta usa 0,75 (ou usa 0,8 se o texto for relido). Trocar de unidade depois do preset também pode divergir. **Mitigação:** `setBase` grava o texto formatado e o `pinnedBase` juntos. A taxa usa no mínimo 2 casas. Teste de componente: preset → edição → preset.

5. **Gravidade:** média. **Problema:** a escolha do preset "forte" (≥ 1,060) está ambígua. **Cenário de falha:** se o preset for preenchido automaticamente pela OG, mudar a OG depois sobrescreve a taxa que o usuário editou, ou deixa uma taxa velha sem aviso. **Mitigação:** o v2 deve dizer que o preset só é aplicado ao toque do usuário e nunca reage à OG.

6. **Gravidade:** média. **Problema:** faltam arquivos no plano. Grandezas novas em `QUANTITIES` (taxa e bilhões) mudam `INTERNAL_UNITS`, e `src/brewing/index.test.ts` compara o objeto inteiro com `toEqual`. Também entram em `units.test.ts` (`describe.each(QUANTITY_IDS)`). **Cenário de falha:** o teste quebra na implementação, o que é um desvio e para o trabalho. **Mitigação:** listar no v2 `src/brewing/units.ts` e `src/brewing/index.test.ts`. Se g/sachê usar `mass` (base kg), declarar a conversão.

7. **Gravidade:** média. **Problema:** a exibição usa 0 casas para as células e o ceil para a contagem. **Cenário de falha:** 0,1 L com OG 1,001 dá cerca de 0,006 bi, que aparece como "0 bilhões" com "1 sachê". Uma taxa real muito acima da pedida passa sem destaque. **Mitigação:** mostrar "< 1" ou mais casas abaixo de 1 bi e testar o extremo inferior e o superior (10 000 L, OG 1,200, taxa 3,0).

8. **Gravidade:** baixa. **Problema:** os dados das marcas são agregados por linha ("SafAle", "LalBrew") e um deles foi calculado por você (White Labs, 150 bi). **Cenário de falha:** uma cepa da linha tem contagem menor e o app pede fermento de menos. **Mitigação:** rotular na interface como "linha, mínimo do fabricante" e marcar o valor da White Labs como estimativa. Comparar Brix com Plato em toda a faixa aceita (1,001–1,200), e não só entre 1,040 e 1,100.

9. **Gravidade:** baixa. **Problema:** a viabilidade só aceita inteiros? A v1 não diz. **Mitigação:** decidir e testar 1 % e 100 %. A dica sobre o seco não deve dar a entender que a viabilidade não se aplica a ele.

Não achei instruções embutidas nem tentativa de contornar a trava. A frase "V1 validada" só autoriza as revisões.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0014-inoculacao.md, C:\repos\clientes\lamas-brew-tool\src\brewing\refractometer.ts (início), C:\repos\clientes\lamas-brew-tool\src\brewing\units.ts, C:\repos\clientes\lamas-brew-tool\src\brewing\index.test.ts, C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx, C:\repos\clientes\lamas-brew-tool\src\components\quantity-input.ts, C:\repos\clientes\lamas-brew-tool\src\app\converter.tsx (início), além de buscas por `gravityToBrix`, `BATCH_VOLUME` e `QUANTITY_IDS`. Não abri arquivos proibidos (pass.txt, keystore, .env, pem, credenciais) nem o legado.

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| Enx 1 / Par 4 (presets sem mexer no hook) | Acatado | `quantity-field.tsx` **não muda**. O campo da taxa é recriado a cada toque num preset: `key` com um contador e `initialBase` igual ao valor do preset. Tocar no mesmo preset de novo restaura o valor. A taxa usa 2 casas, então 0,75 aparece como "0,75". Um preset fica marcado só quando o valor do campo é igual ao dele. |
| Par 5 (preset e OG) | Acatado | O preset só é aplicado quando o usuário toca nele e nunca reage à OG. Padrão inicial: ale, 0,75. |
| Enx 2 (um formato de produto) | Acatado com ajuste | `YeastProduct` = `{ kind: "dry", billionsPerGram, packKg }` ou `{ kind: "liquid", billionsPerPack }`; `billionsPerPack(product)` dá a contagem por pacote nos dois casos. O tamanho do sachê fica em kg, a unidade base de `mass`. "Outro seco" e "Outro líquido" montam um objeto do mesmo tipo a partir dos campos. |
| Enx 3 (uma função) | Acatado | `pitchYeast({ ratePerMlPlato, liters, gravity, product, viabilityPercent })` devolve `{ cells, grams?, packs, packsToBuy, actualRate }`. `cellsNeeded` continua exportada. A guarda fica num lugar só. |
| Enx 4 / Par 6 (grandezas) | Acatado | Duas grandezas novas de uma unidade só: `pitchRate` ("mi/mL/°P") e `cells` ("bi"). O sachê usa `mass`, que já existe (g na tela, kg na base). `units.ts`, `units.test.ts`, `index.test.ts` e `converter.test.tsx` entram na lista. |
| Enx 5 / Par 2 (faixa da OG) | Acatado em parte | `WORT_GRAVITY = { min: 1.001, max: 1.2 }` em `units.ts`, ao lado de `BATCH_VOLUME`. Por enquanto só a inoculação usa. As outras faixas não mudam: a do densímetro inclui a FG abaixo de 1,000, e a do refratômetro sai do Brix. `cellsNeeded` lança `RangeError` com °P ≤ 0. |
| Enx 6 / Par 3 (faixas das contagens) | Acatado | Outro seco: 1–30 bilhões/g e sachê de 1–1000 g. Outro líquido: 1–1000 bilhões por pacote. Os campos de "Outro" só aparecem e só entram na conta quando o "Outro" correspondente está escolhido. A função pura lança `RangeError` com contagem ou massa ≤ 0. |
| Enx 7 / Par 8 (Brix × Plato) | Par 8 acatado | Comparação em 1,001, 1,050, 1,100 e 1,200. A diferença medida é de no máximo 0,07 °P, a 1,200 (0,16 %); tolerância 0,1 °P. |
| Par 1 (`ceil` em ponto flutuante) | Acatado | `packsToBuy = Math.ceil(packs − 1e-9)`. O teste parte da conta inteira: um "Outro líquido" com contagem igual a células ÷ 3 dá exatamente 3 pacotes. |
| Par 7 (exibição dos extremos) | Acatado | As células aparecem com 1 casa; `formatDecimal` já mostra 3 algarismos significativos abaixo de 1 (0,006 bi → "0,00646"). Testes nos extremos: 0,1 L, OG 1,001 e taxa 0,25; 10 000 L, OG 1,200 e taxa 3,0. A taxa real aparece ao lado da taxa pedida. |
| Par 8 (rótulos das marcas) | Acatado | Abaixo da escolha: "contagem mínima do fabricante para a linha". White Labs aparece como estimativa (2,15 bi/mL × 70 mL). |
| Par 9 (viabilidade) | Acatado | Grandeza `percent`, com decimais, de 1 a 100 %. Testes com 1 % e 100 %. A dica: "vale para seco e líquido; o líquido perde viabilidade com o tempo". |

**Produtos (`YEAST_PRODUCTS`, nesta ordem):** `fermentisAle` (10 bi/g, 11,5 g), `fermentisLager` (6 bi/g, 11,5 g), `lallemand` (5 bi/g, 11 g), `mangroveJacks` (5 bi/g, 10 g), `whiteLabs` (150 bi), `wyeast` (100 bi), `imperial` (200 bi), `customDry` e `customLiquid`. As fontes ficam no comentário.

**Tela** (`src/app/yeast.tsx`):
- volume (L/gal), OG (SG), presets da taxa (`OptionButtons`) e campo da taxa;
- fermento (`OptionButtons`, com quebra de linha) e viabilidade (%);
- resultados: células (bi), taxa real e, conforme o tipo:
  - seco: gramas e sachês;
  - líquido: pacotes (2 casas) e pacotes a comprar.

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Branch | `git switch -c feat/inoculacao` | — |
| Criar | `src/brewing/yeast.ts`, `src/brewing/yeast.test.ts` | — |
| Alterar | `src/brewing/units.ts` (grandezas `pitchRate` e `cells`, `WORT_GRAVITY`), `src/brewing/units.test.ts`, `src/brewing/index.ts` (exporta `./yeast`), `src/brewing/index.test.ts` | — |
| Criar | `src/app/yeast.tsx`, `src/__tests__/yeast.test.tsx` | — |
| Alterar | `src/app/index.tsx`, `src/app/_layout.tsx`, `src/i18n/pt-BR.ts`, `src/__tests__/navigation.test.tsx`, `src/__tests__/converter.test.tsx` | — |
| Alterar | `docs/arquitetura/README.md`, `docs/arquitetura/dominio.md` | — |
| Alterar | `docs/legado.md` (B8 resolvido), `docs/escopo.md` (fatia 7 feita; Fase 1 completa), `docs/backlog.md` (starter; marcas brasileiras; viabilidade pela data; faixa de OG comum nas outras calculadoras) | — |
| Alterar | `docs/tarefas/0014-inoculacao.md` (registros e fechamento) | — |
| Rodar | `npx jest src/brewing`, `npx jest src/__tests__`, `npm run typecheck`, `npm run check`, `git status`, `git diff --stat` | nenhum arquivo |

Sem dependências novas. `src/components/quantity-field.tsx` não muda.

### Testes automatizados
- `yeast.test.ts`:
  - **células:** 20 L, 1,050 (12,385 °P), taxa 0,75 → 185,8 bi; taxa 1,5 → 371,6 bi;
  - **°P:** `gravityToBrix` contra o polinômio de Plato em 1,001, 1,050, 1,100 e 1,200, com tolerância de 0,1;
  - **produtos:**
    - SafAle: 18,6 g e 2 sachês;
    - Wyeast: 1,86 e 2 pacotes;
    - White Labs: 1,24 e 2;
    - Imperial: 0,93 e 1;
    - a lager da tabela da discussão;
  - **viabilidade:** 50 % dobra os pacotes; 1 % e 100 %;
  - **borda do `ceil`:** pela conta inteira, dá 3 e não 4;
  - **taxa real:** com os pacotes arredondados;
  - **extremos:** 0,1 L, 1,001 e 0,25; 10 000 L, 1,200 e 3,0;
  - **guardas:** °P ≤ 0, litros ≤ 0, contagem ≤ 0, viabilidade ≤ 0, valores não finitos.
- `units.test.ts` e `index.test.ts`: as grandezas novas. `converter.test.tsx`: elas ficam fora do conversor.
- `yeast.test.tsx`:
  - padrão ale 0,75;
  - cálculo com SafAle e com Wyeast;
  - preset → edição → preset restaura o valor; o preset fica desmarcado depois da edição;
  - mudar a OG não mexe na taxa;
  - "Outro seco" e "Outro líquido" com os campos próprios, e erro num campo de "Outro" escondido não bloqueia uma marca da lista;
  - viabilidade fora da faixa (0 e 101) dá erro;
  - os rótulos "mínimo do fabricante" e "estimativa".
- `navigation.test.tsx`: o menu abre a inoculação.

### Último passo
Commit: `Tarefa 0014: inoculação de fermento`.

**Aprovação do plano v2:** 2026-12-14 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
- 2026-12-14 (implementação, dentro do plano):
  - Para recriar só o campo da taxa a cada preset (Enx 1), o hook fica num componente `RateField` dentro de
    `src/app/yeast.tsx`. Ele devolve a taxa à tela por callback, no padrão do `HopRow`.
    `quantity-field.tsx` não mudou.
- 2026-12-14 (implementação, dentro do plano):
  - `packsToBuy` tem mínimo de 1. Com um volume ínfimo, o arredondamento com folga poderia dar 0 pacotes.
  - Os testes incluem também o SafLager na lager da discussão: 61,9 g, 6 sachês.
- 2026-12-14 (implementação, dentro do plano):
  - `src/i18n/pt-BR.ts` ganhou também os nomes das grandezas novas (`quantity.pitchRate`,
    `quantity.cells`). O TypeScript exige os dois, e o teste do conversor usa os dois.
  - O Prettier reformatou os arquivos novos.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: 20 arquivos (`git status`), os da tabela "Arquivos e
  comandos". `src/components/quantity-field.tsx` não mudou. Branch `feat/inoculacao`.
- [x] Testes passando:
  - `npx jest src/brewing`: 291 testes;
  - `npx jest src/__tests__`: os de tela passaram; o de arquitetura falhou até as páginas serem atualizadas;
  - `npm run typecheck`;
  - `npm run check`: typecheck, lint, format:check e Jest com 21 suítes, 448 testes e 0 snapshots.
- [x] Documentação atualizada: `docs/legado.md` (B8), `docs/escopo.md` (fatia 7; Fase 1 completa)
- [x] `docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado):
  `README.md` e `dominio.md`
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: starter, marcas brasileiras,
  viabilidade pela data, `WORT_GRAVITY` nas outras calculadoras
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0014: inoculação de fermento"
