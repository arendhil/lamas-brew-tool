# Inventário do app legado

Fonte: `C:\repos\clientes\lamas-app` (último commit `0d6835a`). App "Lamas Brew Tool" v1.1.4,
`com.ilexgames.LamasBrewTool`, feito pela Ilex Games para a Lamas Brew Shop.

> Status: **rascunho para validação**. Itens marcados com ❓ precisam de confirmação.

## Stack antiga

- PhoneGap cli-5.2.0 (Cordova), Android minSdk 14.
- jQuery 1.12 + jQuery Mobile 1.4.5, Handlebars 4 (textos), jquery.mask.
- Páginas HTML carregadas sob demanda (`pages/*.html`) via AJAX dentro de um `index.html`.
- Google Analytics via `gaPlugin`, propriedade Universal Analytics `UA-72913558-1`
  (o Universal Analytics foi desativado pelo Google em 2023).
- Backend `webserver/` em PHP/Silex 1.3: só um esqueleto que registra o ID do aparelho. Não chegou a ser usado.
- Textos só em pt-BR (`js/locales.js`), apesar de detectar o idioma do aparelho.

## Navegação

```
Splash (3 s)
└── Menu principal
    ├── Conversor de unidades
    ├── Calculadora
    │   ├── ABV (densímetro | refratômetro)
    │   ├── IBU
    │   ├── Correção de álcool (Brix → densidade)
    │   └── Correção de temperatura
    ├── Lojas (Loja virtual + Campinas, São Paulo, Belo Horizonte)
    └── Loja virtual (link)
```

Botão "voltar" do Android: no menu principal fecha o app; nas outras telas volta para o menu principal.

Telas que existem no código mas não aparecem no menu:
- `inocolation.html` (inoculação de fermento) — **incompleta**. Só tem campos (fabricante Mangrove/WLP,
  tipo ale/lager, volume, OG), não faz cálculo nenhum e as chaves de texto não existem em `locales.js`.
- `webaddress.html` — versão antiga da tela "Loja virtual".

Existe nos wireframes (`docs/wireframe/1.2.5.Carbonatacao.jpg`) mas não foi implementado: **carbonatação**.
O wireframe tem volume, temperatura, carbonatação desejada e o açúcar de priming, com o resultado em g. No
app novo (tarefa 0013) ela foi feita sem paridade (não há fórmula no legado): priming na garrafa (açúcar
comum, dextrose monoidratada, DME e mel) e pressão de CO₂ no barril, com as fontes citadas na tarefa.

## Funcionalidades e fórmulas

Todas as telas recalculam a cada tecla digitada. Os campos não são salvos.

### 1. Conversor de unidades (`js/math.js → unitConverterHandler`)

Arredonda para 2 casas.

| Grandeza | Unidades | Constantes |
|---|---|---|
| Temperatura | °C ↔ °F | °C = (°F − 32) / 1,8 |
| Massa | kg, g, lb, oz | 1 g = 0,002205 lb; 1 oz = 28,3495231 g |
| Volume | L, mL, gal (EUA) | 1 gal = 3,785411784 L |
| Pressão | bar, psi, kgf/cm² | 1 bar = 1,019716213 kgf/cm²; 1 psi = 0,0689475729 bar; 1 kgf/cm² = 14,2233 psi |
| Cor | SRM ↔ EBC | EBC = SRM × 1,97; SRM = EBC × 0,51 |

### 2. ABV por densímetro (`calculatorHandler`)

1. A leitura de OG e a de FG passam pela **correção de temperatura** (item 5).
2. ABV (fórmula "alternativa" de Hall):
   `ABV = (76,08 × (OG − FG) / (1,775 − OG)) × (FG / 0,794)`
3. Arredonda para 3 casas.

No app novo (tarefa 0009): a correção de temperatura é a fórmula da 0007, com calibração escolhida (padrão
20 °C), e a fórmula de ABV pode ser escolhida na tela (Hall, padrão, ou a simples 131,25·(OG − FG)). O ABV
é calculado com a OG e a FG corrigidas **sem arredondar** e exibido com 1 casa; a OG e a FG aparecem com
3 casas, então refazer a conta com os valores da tela pode dar 0,1 de diferença. FG maior que a OG mostra
um erro em vez de um ABV negativo.

### 3. ABV por refratômetro (`refractometerCorrection`)

Entradas: Brix original e Brix final.
- `OG = 1 + (Brix_OG × 4) / 1000` (aproximação linear)
- `FG = 1,001843 − 0,002318474·Bo − 0,000007775·Bo² − 0,000000034·Bo³ + 0,00574·Bf + 0,00003344·Bf² + 0,000000086·Bf³`
  (fórmula cúbica clássica para FG com refratômetro, anterior à de Sean Terrill ❓ confirmar a origem)
- ABV com a mesma fórmula do item 2. Arredonda para 5 casas.
- Não usa o fator de correção do mosto (WCF, ≈1,04).

No app novo (tarefa 0010): uma tela só ("Refratômetro") cobre os itens 3 e 4. A OG entra em °Bx (dividida
pelo WCF, padrão 1,04) ou em SG lida no densímetro (sem WCF); a conversão Brix ↔ SG é a do Brewfather. A FG
é estimada pela quadrática de Novotný (padrão) ou pela cúbica de Terrill, escolhida na tela, e o ABV usa
Hall (item 2). Com 12/6 °Bx, o legado dá ABV 5,25 %; o novo dá 5,0 % (Novotný) ou 4,7 % (Terrill), com WCF
1,04. As fórmulas foram ajustadas para mosto comum: Brix final maior que o original e FG estimada abaixo de
0,980 mostram erro. Com Brix final igual ao original (nada fermentou), elas estimam uma FG um pouco abaixo
da OG e um ABV pequeno (10/10 °Bx: 0,1 % em Novotný e 1,4 % em Terrill); é limite das fórmulas.

### 4. Correção de álcool

É a **mesma conta do item 3**, só que sem mostrar o ABV (Brix → OG/FG). A tela é redundante.

No app novo (tarefa 0010): não existe; a tela "Refratômetro" (item 3) mostra a OG e a FG.

### 5. Correção de temperatura do densímetro (`densimeterReadingCorrection`)

- Densímetro calibrado a **20 °C**.
- Tabela com 86 valores de correção (em milésimos), de 1 °C a 86 °C. A temperatura é arredondada
  para inteiro e fica limitada a 1–86 °C.
- `corrigida = leitura + tabela[temp] / 1000`. Arredonda para 3 casas.

### 6. IBU (`js/ibu.js → calculateIBU`)

- Entradas gerais: volume final (L) e OG. Para cada lúpulo (a lista é dinâmica): peso (g), alfa-ácido (%)
  e tempo de fervura (min).
- `IBU = U × (α/100) × (peso_g × 1000) / volume_L`, somando todos os lúpulos.
- `U` vem de uma tabela de 25 × 11 que bate com a **fórmula de Tinseth**:
  - colunas: OG de 1,030 a 1,130, de 0,010 em 0,010;
  - linhas 0–20: tempo de 0 a 60 min, de 3 em 3 min;
  - linhas 21–24: **70, 80, 90 e 120 min** (conferido contra a fórmula).

No app novo (tarefa 0011): a utilização é calculada pela fórmula de Tinseth (a tabela do legado bate com ela
em todas as células, até 0,0005), então não há colunas nem linhas (B1–B4). Tempo 0 dá 0 IBU e a fervura vai
até 240 min. Cada lúpulo escolhe pellet (padrão, +10 %, convenção atribuída a Garetz) ou flor (igual ao
legado). Até 20 lúpulos; mudar o volume ou a OG recalcula todos (B11). Cada lúpulo e o total aparecem com 1
casa; o total é a soma sem arredondar, então pode diferir em 0,1 da soma dos valores exibidos. Só Tinseth:
Rager ficou no backlog (sem fonte primária).

## Bugs e problemas conhecidos

| # | Onde | Problema | Ação no app novo |
|---|---|---|---|
| B1 | IBU | O índice da linha é `floor(tempo/3)`, mas as linhas 21–24 representam 70/80/90/120 min. Com 63 min o app usa o valor de 70 min, e de 75 min em diante o índice sai da tabela e o resultado vira `NaN`. | Resolvido na tarefa 0011: Tinseth pela fórmula, sem tabela |
| B2 | IBU | O limite de OG manda para o índice 11, que não existe (`NaN` para OG ≥ 1,140). O aviso de log fala em limites de 120 min e 1,110, que não batem com a tabela. | Resolvido na tarefa 0011 (idem B1) |
| B3 | IBU | Com tempo vazio ou 0 o app usa a linha 1 (3 min) em vez de 0. | Resolvido na tarefa 0011: tempo 0 dá IBU 0 |
| B4 | IBU | `floor((OG − 1,030) / 0,01)` sofre com ponto flutuante: 1,040 pode cair na coluna de 1,030. | Resolvido na tarefa 0011 (idem B1) |
| B5 | Correção de temperatura | A tabela salta de 26,3 (80 °C) para 27,6 (81 °C), passo bem maior que os vizinhos. Provavelmente falta um valor, o que desloca as últimas 6 temperaturas. ❓ | Resolvido na tarefa 0007: trocada pela fórmula polinomial (razão, a mesma do Brewfather). A tabela é a oficial do cliente; ela soma a mesma correção a qualquer leitura (equivale à correção da água), então fica abaixo do Brewfather em mosto denso e quente (1,100 a 60 °C: 1,9 ponto). A fórmula foi validada contra a tabela, com leitura 1,000, entre 1 e 60 °C (0,1 ponto até 40 °C, 0,2 até 50 °C, 0,4 até 60 °C); acima disso a tabela diverge (até 0,94 ponto a 80 °C) e o salto 80→81 °C não é reproduzido |
| B6 | `convertToFloat` | Números negativos entre −1 e 0 perdem o sinal ("-0,5" vira 0,5). Usa variáveis globais. | Parser de número com locale, com testes |
| B7 | Refratômetro | OG estimada com aproximação linear e sem WCF. | Resolvido na tarefa 0010: Brix → SG do Brewfather, FG por Novotný ou Terrill e WCF configurável (padrão 1,04) |
| B8 | Inoculação | Tela incompleta e fora do menu. | Resolvido na tarefa 0014: tela nova no menu, com células, pacotes por marca e viabilidade |
| B9 | Analytics | Universal Analytics foi desativado. | Decidir se haverá analytics (com consentimento) |
| B10 | Repositório | `lamas.keystore` e `pass.txt` estão versionados no git do legado. | Gerar uma chave nova pelo EAS; não reaproveitar |
| B11 | IBU | Mudar o volume ou a OG não recalcula os lúpulos já digitados; só a edição de um lúpulo recalcula aquele lúpulo. | Resolvido na tarefa 0011: qualquer mudança recalcula todos |

## Conteúdo institucional (tela "Lojas")

Dados de 2016, atualizados na tarefa [0020](tarefas/0020-lojas.md) (2026-12-17): Belo Horizonte fechou; a loja
virtual mudou para https://lamasbrewshop.com.br (o endereço antigo não existe mais); o SAC saiu. Os dados de 2016
eram:
- Loja virtual: loja.lamasbrewshop.com.br, SAC (19) 2517-6814.
- Lojas físicas: Campinas, São Paulo, Belo Horizonte (endereço, horário, telefone, e-mail, mapa).

## Planejado no legado e nunca feito (`docs/Mapa de Ações.txt`)

- V1: registro do aparelho e sincronização com o servidor.
- V2: glossário, cronômetro cervejeiro, receitas Lamas, BJCP, Lamas TV.

## Ativos reaproveitáveis

- Identidade visual: `docs/layout/*.ai|pdf|psd|png`, fontes Blackflower e tiza3
  (❓ verificar licença; HelveticaNeue e MyriadPro são comerciais).
- Wireframes (`docs/wireframe/`) e screenshots de 2016 (`docs/screenshots/`).
- `docs/Projeto App Lamas Rev01.doc` — documento de projeto original (não lido ainda).
