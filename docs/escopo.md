# Escopo e fases

> Status: **rascunho**. Fases e itens podem mudar. As decisões ficam registradas nas tarefas (`docs/tarefas/`).

## Fase 0 — Setup
- Projeto Expo + TypeScript strict, ESLint/Prettier, Jest.
- Estrutura `src/brewing/` (lógica pura), `src/i18n/`, navegação (expo-router).
- `.gitignore` de segredos; EAS configurado (perfis development/preview/production).
- Tema visual básico a partir da identidade Lamas.

Fatias (tarefa 0002):
- **0002:** esqueleto Expo (SDK 58) + TypeScript strict + ESLint/Prettier + Jest; `src/brewing/` protegido por lint.
- **0003:** navegação (expo-router), i18n (pt-BR) e tema básico.
- **0004:** EAS (perfis). Depende das decisões em aberto 1 e 3.
- Depois: script `check:tarefas` (pendência da 0001), encadeado no `npm run check`.

Pendências de processo:
- `.claude/settings.json` libera `Edit/Write(docs/tarefas/**)`, mais do que a exceção da trava de aprovação
  (só a tarefa corrente e o `README.md`). Apontado pelo paranoico na 0002; vira tarefa própria.
- Conferir o formato das regras de bloqueio com caminho absoluto no Windows (`//c/...`), pendente da 0001.

## Fase 1 — Calculadoras (paridade com o legado, já corrigido)
- Conversor de unidades (temperatura, massa, volume, pressão, cor).
- ABV por densímetro (com correção de temperatura) e por refratômetro (com WCF).
- Correção de temperatura do densímetro.
- IBU (Tinseth calculado pela fórmula, com vários lúpulos).
- Testes de paridade com os valores do legado (ver `docs/legado.md`).
- Novas candidatas: carbonatação (priming e pressão de CO₂), inoculação (taxa de fermento).

## Fase 2 — Receitas
- Criar, editar, duplicar e excluir receitas, salvas localmente (SQLite).
- Ingredientes: maltes/fermentáveis, lúpulos, fermento e adjuntos; parâmetros (volume, eficiência).
- Estimativas da receita: OG, FG, ABV, IBU, cor (SRM/EBC) e doçura/atenuação.
- ❓ Estilos BJCP como referência (faixas de OG/IBU/cor).

## Fase 3 — Modo brassagem
- Linha do tempo da receita (rampas de mostura, fervura, adições de lúpulo).
- Timers com notificações locais, que funcionam com o app em segundo plano.
- Registro de medições reais (OG/FG medidas, observações) por lote.

## Fase 4 — PDF / livro de receitas
- Exportar uma receita em PDF; montar um "livro" com várias receitas; compartilhar.

## Fase 5 — Publicação
- Ícones, splash e textos das lojas; política de privacidade.
- Publicação na Google Play e na App Store via EAS Submit.

## Decisões em aberto
1. **Marca e cliente:** o app continua sendo da Lamas Brew Shop (marca, tela de lojas e links) ou vira um produto próprio? Quem publica nas lojas?
2. **Tela de lojas:** manter (com dados atualizados), trocar por um link ou remover?
3. **Plataformas:** Android e iOS desde o início? Haverá versão web (o Expo também gera web)?
4. **Nuvem:** receitas só no aparelho, ou backup/sincronização numa fase futura?
5. **Analytics:** usar algum (com consentimento) ou nenhum?
6. **Idiomas:** só pt-BR no lançamento, ou também en/es?
7. **Fontes:** confirmar as licenças das fontes de marca (Blackflower, tiza3).
