# Escopo e fases

> Status: **rascunho**. Fases e itens podem mudar. As decisões ficam registradas nas tarefas (`docs/tarefas/`).

## Fase 0 — Setup
- Projeto Expo + TypeScript strict, ESLint/Prettier, Jest.
- Estrutura `src/brewing/` (lógica pura), `src/i18n/`, navegação (expo-router).
- `.gitignore` de segredos; EAS configurado (perfis development/preview/production).
- Tema visual básico a partir da identidade Lamas.

Fatias da Fase 0 (o número de cada tarefa é dado quando ela é aberta):
- feitas: esqueleto Expo (0002); quebras de linha e backlog (0003); navegação (expo-router), i18n (pt-BR)
  e tema básico (0004); documentação de arquitetura em Markdown + Mermaid (0012);
- feita: EAS (perfis `preview` e `production`, identificador e versão) e o primeiro build de teste, conferido
  no Android (0019). Roteiro em `docs/publicacao.md`.

Itens deixados para depois: ver `docs/backlog.md`.

## Fase 1 — Calculadoras (paridade com o legado, já corrigido)
- Conversor de unidades (temperatura, massa, volume, pressão, cor).
- ABV por densímetro (com correção de temperatura) e por refratômetro (com WCF).
- Correção de temperatura do densímetro.
- IBU (Tinseth calculado pela fórmula, com vários lúpulos).
- Testes de paridade com os valores do legado (ver `docs/legado.md`).
- Novas candidatas: carbonatação (priming e pressão de CO₂), inoculação (taxa de fermento).
- Nas calculadoras, cada campo deixa escolher a unidade (ex.: °C/°F); internamente tudo é métrico
  (decisão de 2026-12-10, tarefa 0006).

Fatias da Fase 1 (decididas em 2026-12-10, tarefa 0006), nesta ordem:
1. Conversor de unidades, leitura de números (B6) e menu de calculadoras — feita (0006).
2. Correção de temperatura do densímetro (B5), com o campo com escolha de unidade — feita (0007).
3. ABV por densímetro — feita (0009).
4. Refratômetro com WCF, absorvendo a tela "correção de álcool" — feita (0010).
5. IBU (Tinseth pela fórmula, com vários lúpulos) — feita (0011).
6. Carbonatação (priming na garrafa e pressão no barril) — feita (0013).
7. Inoculação de fermento (células e pacotes por marca) — feita (0014). **Fase 1 completa.**

## Fase 2 — Receitas
- Criar, editar, duplicar e excluir receitas, salvas localmente (SQLite).
- Ingredientes: maltes/fermentáveis, lúpulos, fermento e adjuntos; parâmetros (volume, eficiência).
- Estimativas da receita: OG, FG, ABV, IBU, cor (SRM/EBC) e doçura/atenuação.
- ❓ Estilos BJCP como referência (faixas de OG/IBU/cor).

Fatias (decididas em 2026-12-14, tarefa 0015). O usuário pediu receitas salvas e o modo brassagem com alarme e
cronômetro antes do PDF; parte da Fase 3 vem para cá:
1. Modelo da receita, estimativas (OG, FG, ABV, IBU, cor, BU:GU) e banco local (`expo-sqlite`) — feita (0015).
2. Telas de receita: lista, receita com estimativas e editor (criar, editar, duplicar, excluir) — feita (0016).
3. Modo brassagem: etapas que só começam quando a pessoa confirma ("temperatura atingida", "começou a
   ferver"), cronômetro pelo relógio, notificações locais agendadas (tocam em segundo plano), som contínuo até
   "feito" com o app aberto e tela ligada com a concordância da pessoa — feita (0017), só mostura e fervura;
   whirlpool e resfriamento com cronômetro ficaram no backlog.
4. Abas no lugar da pilha (item da 0004): Calculadoras, Receitas, Brassagem e Sobre, abas nativas — feita (0018).

## Fase 3 — Modo brassagem
O cronômetro, os alarmes e a tela ligada entram na fatia 3 da Fase 2 (tarefa 0017). Fica aqui o registro por
lote, que deve entrar na aba Brassagem (tarefa 0018).
- Linha do tempo da receita (rampas de mostura, fervura, adições de lúpulo).
- Timers com notificações locais, que funcionam com o app em segundo plano.
- Registro de medições reais (OG/FG medidas, observações) por lote.

## Fase 4 — PDF / livro de receitas
- Exportar uma receita em PDF; montar um "livro" com várias receitas; compartilhar.

## Fase 5 — Publicação
- Ícones, splash e textos das lojas; política de privacidade.
- Publicação na Google Play e na App Store via EAS Submit.

Puxada para antes das Fases 3 e 4 (decisão de 2026-12-16, tarefa 0019), para trocar o app publicado pelo novo o
quanto antes. Android primeiro; o iOS fica para depois. Fatias, nesta ordem:
1. EAS e build de teste num aparelho — feita (0019).
2. Tela Lojas, refeita com os dados atualizados (os do legado são de 2016) — feita (0020), dentro da aba Sobre:
   loja virtual, Campinas e São Paulo.
3. Ficha da loja e envio: ícone, splash, textos, política de privacidade, "Segurança dos dados", alarme exato,
   troca da chave de upload e envio do AAB — tarefa 0021.

## Decisões em aberto
1. **Marca e cliente:** ~~o app continua sendo da Lamas Brew Shop ou vira um produto próprio? Quem publica?~~
   Respondida em 2026-12-16 (0019): publica a Ilex Games, com a marca Lamas Brew Shop.
2. **Tela de lojas:** ~~manter, trocar por um link ou remover?~~ Respondida em 2026-12-16 (0019): tela completa,
   com os dados atualizados (tarefa 0020).
3. **Plataformas:** ~~Android e iOS desde o início?~~ Respondida em 2026-12-16 (0019): Android primeiro, o iOS
   depois. Versão web: em aberto.
4. **Nuvem:** receitas só no aparelho, ou backup/sincronização numa fase futura?
5. **Analytics:** usar algum (com consentimento) ou nenhum?
6. **Idiomas:** só pt-BR no lançamento, ou também en/es?
7. **Fontes:** confirmar as licenças das fontes de marca (Blackflower, tiza3).
