# Backlog

Itens deixados para o futuro. Só é editado dentro de um plano aprovado (normalmente no fechamento de uma
tarefa). Um item daqui não autoriza nada: para ser feito, vira tarefa e segue o fluxo do `CLAUDE.md`.
Quando vira tarefa, a coluna "Tarefa" recebe o link.

| Data | Origem | Item | Tarefa |
|---|---|---|---|
| 2026-12-09 | 0001 | Script `check:tarefas` que confere os arquivos de tarefa (checklist, status), encadeado no `npm run check`. | |
| 2026-12-09 | 0001 | Conferir na documentação do Claude Code o formato das regras de bloqueio com caminho absoluto no Windows (`//c/...`) em `.claude/settings.json`. | |
| 2026-12-09 | 0002, paranoico item 10 | `.claude/settings.json` libera `Edit/Write(docs/tarefas/**)`, mais do que a exceção da trava (só a tarefa corrente e o `README.md`): permite editar tarefas fechadas, inclusive planos aprovados, sem pedido de permissão. | |
| 2026-12-10 | 0002, fechamento | Reavaliar as 22 vulnerabilidades moderadas do `npm audit` (`minimatch` antigo via `jest`/`jest-expo` e `@expo/fingerprint`) quando o SDK atualizar. | |
| 2026-12-10 | 0004 | Tema escuro: hoje há um tema único (claro, `userInterfaceStyle: "light"`). | |
| 2026-12-10 | 0004 | Trocar a navegação em pilha por abas quando houver Receitas (Fase 2). | [0018](tarefas/0018-abas.md) |
| 2026-12-10 | 0004, enxugador item 7 | Reavaliar `experiments.typedRoutes` (rotas tipadas); rejeitado agora porque o typecheck dependeria de `.expo/types`, gerado e ignorado. | |
| 2026-12-10 | 0004, paranoico item 7 | Regra para a Fase 2: nenhuma rota executa ação destrutiva (ex.: excluir receita) a partir de parâmetros, porque toda rota pode ser aberta por deep link (`scheme` `lamasbrewtool`). | |
| 2026-12-10 | 0004, paranoico item 7 | Conferir ou desativar a rota de depuração `_sitemap` do expo-router em produção, antes da Fase 5. | 0021 (prevista) |
| 2026-12-10 | 0006, paranoico item 1 | Conferir num aparelho (Expo Go, iOS e Android) que o teclado dos campos de temperatura do conversor tem a tecla "-" e aceita vírgula ou ponto. Sem aparelho nem emulador na máquina de desenvolvimento, não foi verificado no fechamento da 0006. Android: relato geral do usuário com o Expo Go em 2026-12-11, sem problemas; os detalhes deste item não foram conferidos um a um. Falta iOS. | |
| 2026-12-10 | 0007, discussão | Confirmar com o cliente, por escrito, que a correção do densímetro pode diferir da tabela dele em mosto denso e quente (a fórmula segue o Brewfather; ex.: 1,100 a 60 °C dá 1,117 contra 1,115 da tabela). A conversa do Gemini que ele enviou tem coeficientes em °C errados (ver tarefa 0007). | |
| 2026-12-10 | 0007 | Conferir num aparelho a tela de correção do densímetro: botões de unidade, teclado decimal (com vírgula) nos três campos e o aviso acima de 60 °C. Android: relato geral do usuário com o Expo Go em 2026-12-11, sem problemas; os detalhes deste item não foram conferidos um a um. Falta iOS. | |
| 2026-12-11 | 0011 | IBU por Rager, com seletor de fórmula na tela: entra quando houver a tabela original (J. Rager, "Calculating Hop Bitterness in Beer", Zymurgy, edição especial de 1990). O ajuste por tanh que circula nas calculadoras não tem autoria e não zera com 0 min. | |
| 2026-12-13 | 0012 | Site navegável sobre `docs/arquitetura/`: TypeDoc em Markdown (referência da API de `src/brewing/`) e/ou VitePress (busca e menu). Dependências de desenvolvimento fora do Expo, a justificar. | |
| 2026-12-13 | 0013, paranoico item 7 | Ajuste de altitude na pressão do barril: a fórmula dá a pressão no manômetro ao nível do mar, e em cidades altas a cerveja sai abaixo do alvo. A tela avisa "ao nível do mar". | |
| 2026-12-13 | 0013, enxugador item 8 | Açúcar por garrafa no priming (dividir os gramas pelo número ou pelo tamanho das garrafas). | |
| 2026-12-13 | 0013, enxugador item 7 | Componente de resultado: os estilos `hint`, `resultLabel` e `resultValue` estão copiados em abv, hydrometer, refractometer, ibu e carbonation. Extrair um componente pequeno quando a fatia 7 (inoculação) precisar dele. | |
| 2026-12-14 | 0014 | Cálculo de starter na inoculação (volume do starter para chegar às células). Os modelos de crescimento (C. White, K. Troester) divergem; escolher um com fonte. | |
| 2026-12-14 | 0014 | Marcas brasileiras de fermento (LevTeck, Bio4 e outras) na lista da inoculação, quando houver contagem publicada pelo fabricante. Até lá, "Outro seco" e "Outro líquido". | |
| 2026-12-14 | 0014 | Viabilidade do fermento líquido pela data de fabricação. A regra linear de 0,7 % por dia não tem origem confirmada, e a White Labs publica um decaimento mais lento para o PurePitch. | |
| 2026-12-14 | 0014, enxugador item 5 | Usar `WORT_GRAVITY` (1,001–1,200) como a faixa da OG nas outras calculadoras (IBU, refratômetro), onde fizer sentido. | |
| 2026-12-14 | 0015, enxugador item 5 | Requisito da 0016 (telas de receita): extrair de `src/components/hop-row.tsx` um cartão genérico (título numerado e "remover") para as linhas do editor; cada linha recebe o item inicial e devolve o item lido (ou `undefined`) por `onChange(id, item)`. | [0016](tarefas/0016-telas-de-receita.md) |
| 2026-12-14 | 0015, paranoico item 1 | Requisito da 0016: avisar antes de salvar uma receita lida com correções (`fixes` de `parseRecipe`); receita `newer` ou `damaged` não pode ser editada nem duplicada, só excluída. | [0016](tarefas/0016-telas-de-receita.md) |
| 2026-12-14 | 0015, paranoico item 7 | Requisito da 0016: "Salvar" desabilitado enquanto salva; o editor só fecha depois de o salvamento dar certo; `RecipeNotFoundError` vira mensagem na tela. | [0016](tarefas/0016-telas-de-receita.md) |
| 2026-12-14 | 0015, paranoico item 8 | Requisito da 0016: as rotas usam `parseRecipeId` e mostram "receita não encontrada"; um teste confirma que nenhum parâmetro de rota duplica ou exclui. | [0016](tarefas/0016-telas-de-receita.md) |
| 2026-12-14 | 0015, paranoico item 11 | Requisito da 0016: "mudanças não salvas" compara os valores métricos com tolerância (a ida e volta °F/lb não pode acusar mudança); o valor gravado não é arredondado. | [0016](tarefas/0016-telas-de-receita.md) |
| 2026-12-14 | 0015, discussão | Requisitos da 0017 (modo brassagem), decididos em 2026-12-14: a etapa só começa quando a pessoa confirma; com o app aberto o alarme toca em repetição até "feito" (`expo-audio` e um som próprio, nada do legado); em segundo plano, notificação local agendada (`expo-notifications`); tela ligada (`expo-keep-awake`) com a concordância da pessoa ao iniciar. Trocar a pilha por abas (item da 0004) nessa tarefa. | [0017](tarefas/0017-modo-brassagem.md) (as abas ficaram para a 0018) |
| 2026-12-14 | 0015, discussão | Backup/exportação das receitas (decisão em aberto 4 do escopo). Hoje elas ficam só no aparelho. | |
| 2026-12-14 | 0015, paranoico item 12 | Conferir o Auto Backup do Android e o backup do iCloud com o banco `recipes.db` (podem restaurar as receitas depois de reinstalar) e registrar na política de privacidade (Fase 5). | 0021 (prevista) |
| 2026-12-14 | 0016, discussão | Lembrar a unidade escolhida em cada campo (receitas e calculadoras). Hoje cada tela abre com a unidade padrão. | |
| 2026-12-14 | 0016, fechamento | Conferir no Expo Go as telas de receita e o `expo-sqlite` de verdade (criar, editar, duplicar, excluir, reabrir o app). Os testes usam o `node:sqlite`. | |
| 2026-12-14 | 0016, discussão | Catálogo de maltes e lúpulos no editor de receita, se aparecer uma fonte confiável. Retirado da 0016 porque cor, extrato e alfa variam muito entre fontes e lotes. | |
| 2026-12-14 | 0016, paranoico item 9 | O rascunho do editor de receita se perde se o sistema encerrar o app em segundo plano (`usePreventRemove` não cobre esse caso). | |
| 2026-12-15 | 0017, discussão | Whirlpool e resfriamento com cronômetro no modo brassagem. Hoje o whirlpool aparece só como lembrete no fim. | |
| 2026-12-15 | 0017, paranoico itens 2, 3 e 8 | Conferir num aparelho, com build nativo (EAS): a notificação com o som próprio (`assets/sounds/alarm.wav`, PCM de 24 bits; se não tocar no Android, converter para 16 bits e trocar o id do canal), o alarme exato no Android 14+, o toque numa notificação abrindo a brassagem com o app fechado e o manifesto com as permissões esperadas (`SCHEDULE_EXACT_ALARM` e as do `expo-notifications`, sem `RECORD_AUDIO`). Android: conferido pelo usuário no APK de teste em 2026-12-17 (relato geral, "testado e aprovado"). | [0019](tarefas/0019-eas-e-publicacao.md) |
| 2026-12-15 | 0017, discussão | Notificação "time sensitive" no iOS, que passa pelo modo foco (capacidade extra da Apple). | |
| 2026-12-15 | 0018 | Selo na aba Brassagem quando há brassagem ativa. | |
| 2026-12-15 | 0018, fechamento | Conferir as abas num aparelho: ícones Material (Android) e SF Symbols (iOS), cores da barra, troca de aba quando um alarme vence e o toque numa notificação com o app fechado. Os testes rodam as abas nativas no Jest, sem o desenho real. Android: conferido pelo usuário no APK de teste em 2026-12-17 (relato geral, "testado e aprovado"). Falta iOS. | |
| 2026-12-16 | 0019 | Perfil `development` no EAS (exige o `expo-dev-client`, dependência nova). O Expo Go atende o dia a dia. | |
| 2026-12-16 | 0019 | Lançamento no iOS: conta Apple Developer, `ios.bundleIdentifier`, perfis e envio à App Store. | |
| 2026-12-16 | 0019, paranoico item 5 | Decidir na 0021 se a chave de assinatura do app também é trocada (o "upgrade" da Play), não só a de upload: a chave antiga está pública no git do legado. | 0021 (prevista) |
| 2026-12-17 | 0019, erros e revisões item 1 | Decidir se bloqueia as permissões que vêm do modelo do Expo e o app não usa (`READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`), junto da "Segurança dos dados". | 0021 (prevista) |
