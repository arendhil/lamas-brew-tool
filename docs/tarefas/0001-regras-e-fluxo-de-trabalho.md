# 0001 — Regras e fluxo de trabalho

- **Status:** fechada, com 2 pendências de verificação (ver Erros e revisões).
- **v1 validada** pelo usuário em 2026-12-09 ("v1 validada").
- **Aberta em:** 2026-12-09

## 1. Contexto

O projeto precisa de um processo de decisão explícito e rastreável antes de começar o código.
O usuário definiu três exigências:

- um `.md` por tarefa, com a decisão final, os erros e as revisões;
- nenhuma alteração de arquivo sem aprovação explícita do plano;
- um fluxo em 5 etapas, com dois agentes revisores (enxugador e paranoico).

Pediu também diagrama de classes e documentação navegável em português.

## 2. Discussão

- **Onde registrar as decisões.** Os ADRs (`docs/decisoes/`) previstos no `CLAUDE.md` inicial ficariam redundantes
  com os arquivos de tarefa. Decisão: a tarefa substitui o ADR.
- **Quando o `.md` da tarefa pode ser escrito.** O usuário autorizou (09/12) escrever `docs/tarefas/`
  durante as etapas 1–5, antes da aprovação. Essa é a única exceção à trava de aprovação.
- **Como criar os agentes.** Como subagentes do Claude Code (`.claude/agents/`), apenas com ferramentas
  de leitura. Eles não herdam o contexto da conversa, então recebem a proposta pelo arquivo da tarefa.
- **Ovo e galinha.** Os agentes são criados nesta tarefa, então na revisão desta mesma tarefa eles
  rodam como agentes genéricos, com o papel descrito no prompt.
- **Diagrama de classes.** Em TypeScript/React quase nada é classe. O diagrama útil é o do modelo de domínio
  e dos módulos, feito em Mermaid. O site navegável (VitePress + TypeDoc) depende do projeto Expo
  existir, por isso **fica para a tarefa de setup (Fase 0)** e não entra aqui. Esta tarefa só
  registra a regra de que o diagrama é mantido e cobrado no fechamento.
- **Antecedentes** (no lugar da tarefa 0000, conforme E5): antes destas regras, em 2026-12-09, foram criados
  sem aprovação formal de plano o repositório, o `CLAUDE.md` inicial, `docs/legado.md`, `docs/escopo.md` e
  `.gitignore`. Isso aconteceu depois de o usuário escolher a stack (Expo). Os arquivos foram revisados e
  ajustados por esta tarefa.
- O usuário pediu que esta tarefa passe pelo fluxo completo.

## 3. Proposta v1

### Arquivos

| Ação | Arquivo | Conteúdo |
|---|---|---|
| alterar | `CLAUDE.md` | Trocar a seção "Regras de trabalho" pelo fluxo de 5 etapas e pela trava de aprovação. Tirar a menção a `docs/decisoes/`. Na "Organização", incluir `docs/tarefas/`, `docs/arquitetura/` e `.claude/agents/`. |
| criar | `docs/tarefas/README.md` | Índice das tarefas (número, título, status, data) e resumo do fluxo. |
| criar | `docs/tarefas/_modelo.md` | Modelo com as seções: Contexto, Discussão, Proposta v1, Parecer do enxugador, Parecer do paranoico, Plano v2 (com testes), Aprovação, Implementação, Erros e revisões, Fechamento (checklist). |
| criar | `docs/tarefas/0000-inventario-e-escopo-inicial.md` | Registro retroativo do que foi criado antes das regras, com a observação de que não teve aprovação formal. |
| criar | `.claude/agents/enxugador.md` | Subagente só de leitura (Read, Grep, Glob). Procura forma mais simples, reaproveitamento nas próximas fases e dependências desnecessárias. Saída padronizada: sugestões numeradas, cada uma com impacto e custo. |
| criar | `.claude/agents/paranoico.md` | Subagente só de leitura (Read, Grep, Glob). Procura falhas de segurança, erros de lógica, casos-limite, perda de dados e privacidade. Saída padronizada: achados numerados, cada um com gravidade (alta/média/baixa), cenário de falha e mitigação. |

### Regras que vão para o `CLAUDE.md`

1. **Fluxo de decisão por tarefa:**
   1. discussão e análise;
   2. proposta v1, validada pelo usuário;
   3. revisão do enxugador;
   4. revisão do paranoico;
   5. plano v2, com testes automatizados, aprovado pelo usuário.
2. **Trava de aprovação.** Nenhum arquivo é criado, alterado ou apagado antes da aprovação explícita
   do plano v2. A aprovação precisa ser uma frase clara, como "aprovado" ou "pode implementar"; "ok" e "parece bom" não contam.
   Validar a v1 só autoriza as etapas 3 e 4.
   - Exceção: `docs/tarefas/NNNN-*.md` e o índice podem ser escritos durante as etapas 1–5.
3. **Desvio do plano.** Se durante a implementação aparecer a necessidade de algo fora do plano v2,
   o trabalho para, o desvio é registrado em "Erros e revisões" e uma nova aprovação é pedida.
4. **Pareceres.** Os dois pareceres entram inteiros no `.md` da tarefa. O plano v2 diz, item por item,
   o que foi acatado ou rejeitado e por quê.
5. **Fechamento.** Uma tarefa só fecha com o checklist completo: testes passando, documentação e
   diagramas (`docs/arquitetura/`) atualizados, índice atualizado e erros e revisões registrados.
6. As regras que já existem continuam valendo: git, idioma, unidades, segredos e dependências.
7. **Reforço técnico sugerido:** usar o Claude Code no modo que pede confirmação antes de cada edição.

### Testes

Esta tarefa só mexe em documentação e configuração, então não tem testes automatizados. A validação é manual:
- os dois agentes aparecem como disponíveis no Claude Code;
- os agentes não têm ferramentas de escrita;
- o modelo de tarefa tem todas as seções.

### Fora do escopo

- Site VitePress, TypeDoc e os primeiros diagramas Mermaid: ficam para a tarefa de setup da Fase 0.
- Commit: só quando o usuário pedir.

## 4. Parecer do enxugador

> Rodou como agente Explore (só leitura), com o papel descrito no prompt. O texto abaixo é o relatório
> entregue pelo agente, copiado na íntegra.

A proposta é sólida, mas tem coisas repetidas em dois ou três lugares e uma regra que depende só de disciplina,
quando o próprio Claude Code poderia aplicá-la. Dá para cortar uns 30% dos artefatos sem perder nenhuma das exigências.

1. **O que mudar:** em vez da sugestão vaga da regra 7, criar `.claude/settings.json` com `permissions.allow`
   para `Edit/Write(docs/tarefas/**)` e deixar o restante cair no "pedir confirmação".
   **Por quê:** a exceção de `docs/tarefas/` passa a ser aplicada pela ferramenta, sem depender de memória.
   A regra 2 do CLAUDE.md fica só como explicação. **Impacto:** alto. **Custo:** baixo.
2. **O que mudar:** tirar status e data do `docs/tarefas/README.md`, deixando só a lista de links, ou nem criar
   o arquivo (o próprio `ls` dos arquivos `NNNN-*.md` já serve de índice). O resumo do fluxo também sai de lá,
   porque já está no CLAUDE.md.
   **Por quê:** o status ficaria em dois lugares (índice e linha "Status" de cada tarefa) e vai divergir.
   Some também o item "índice atualizado" do fechamento. **Impacto:** médio. **Custo:** baixo.
3. **O que mudar:** o checklist de fechamento fica só no `_modelo.md`, e a regra 5 do CLAUDE.md passa a dizer
   apenas "fechar com o checklist do modelo".
   **Por quê:** hoje a lista está escrita duas vezes (regra 5 e seção 10). **Impacto:** médio. **Custo:** baixo.
4. **O que mudar:** enxugar o modelo de 10 para 7 seções:
   - "Parecer do enxugador" e "Parecer do paranoico" viram uma seção "Revisões", com uma subseção por agente.
     Assim um 3º revisor no futuro não muda o modelo.
   - "Aprovação" vira uma linha no fim do Plano v2 (data e frase do usuário).
   - "Implementação" vira um item do Fechamento (arquivos tocados).

   **Por quê:** seções com uma linha só viram burocracia. "Erros e revisões" continua sendo seção própria,
   como o usuário exige. **Impacto:** médio. **Custo:** baixo.
5. **O que mudar:** em vez de criar a tarefa 0000, registrar o retroativo em um parágrafo na Discussão da 0001.
   **Por quê:** é um arquivo inteiro para dizer "criado sem aprovação". Se o usuário fizer questão da 0000,
   ela pode ter só Contexto e Fechamento. **Impacto:** baixo. **Custo:** baixo.
6. **O que mudar:** o formato de saída fica só no prompt de cada agente (`.claude/agents/*.md`). O CLAUDE.md
   e o modelo apenas apontam para os agentes. Os prompts recebem como entrada só o caminho da tarefa e não
   repetem o fluxo de 5 etapas.
   **Por quê:** é uma fonte única. Mudar o formato passa a exigir mexer em um arquivo só.
   **Impacto:** médio. **Custo:** baixo.
7. **O que mudar:** apagar a regra 6 ("as regras existentes continuam valendo").
   **Por quê:** basta não apagar essas regras, e a frase não acrescenta nada. **Impacto:** baixo. **Custo:** baixo.
8. **O que mudar:** incluir no plano a alteração de `docs/escopo.md` (linha 3 cita ADR em `docs/decisoes/`).
   Revisar também a regra 1 do CLAUDE.md ("mudança de rumo vira ADR").
   **Por quê:** sem isso ficam referências a ADR depois que a tarefa passa a substituí-lo. É uma duplicação
   de conceito. **Impacto:** médio. **Custo:** baixo.
9. **O que mudar:** só mencionar `docs/arquitetura/` no CLAUDE.md na tarefa da Fase 0. Até lá, o item do
   checklist diz "diagramas atualizados, quando houver".
   **Por quê:** evita cobrar no fechamento um diretório que ainda não existe. **Impacto:** baixo. **Custo:** baixo.
10. **O que mudar:** no Plano v2 do modelo, o campo "Testes" pede explicitamente os valores de referência do
    legado quando a tarefa portar uma fórmula.
    **Por quê:** o modelo já fica pronto para a Fase 1, reaproveitando a regra de paridade que já existe.
    **Impacto:** médio. **Custo:** baixo.

**Já está bom:** trocar o ADR pela tarefa, deixar VitePress/TypeDoc para a Fase 0, agentes só de leitura que
recebem a proposta pelo arquivo, e a regra de desvio do plano.

## 5. Parecer do paranoico

> Rodou como agente Explore (só leitura), com o papel descrito no prompt. O texto abaixo é o relatório
> entregue pelo agente, copiado na íntegra. Ele declara que não abriu `pass.txt` nem o keystore.

A trava de aprovação hoje depende só de texto. Nada impede tecnicamente uma edição antes da aprovação.
A aprovação pode ser forjada ou ficar velha, e a leitura do legado fica sem proteção.

1. **Alta.** **Problema:** a seção "Aprovação" do `.md` é escrita pelo próprio Claude. A exceção de
   `docs/tarefas/` permite isso antes da aprovação.
   **Cenário de falha:** depois de compactar o contexto, ou numa sessão nova, o Claude lê "Aprovação: aprovado"
   no arquivo e começa a implementar. O mesmo vale para um texto injetado num arquivo lido.
   **Mitigação:** só vale como aprovação uma mensagem do usuário no chat, na sessão corrente. O registro no
   `.md` cita essa frase literalmente, com a data. Um arquivo nunca conta como aprovação.
2. **Alta.** **Problema:** a aprovação não fica presa a uma versão do plano.
   **Cenário de falha:** o plano v2 é aprovado e depois é ajustado "só um detalhe" no próprio `.md`, sem nova
   aprovação, porque `docs/tarefas/` pode ser editado livremente.
   **Mitigação:** dar número de versão ao plano (v2, v2.1…). Qualquer mudança depois da aprovação anula a
   aprovação. Depois de aprovado, o plano não pode ser editado; correções vão para "Erros e revisões".
3. **Alta.** **Problema:** os agentes podem ler qualquer caminho. Não existe regra de bloqueio (deny) para
   `lamas-app/pass.txt` nem para `*.keystore`.
   **Cenário de falha:** o paranoico roda um Grep de "senha" no legado e a senha aparece no parecer. Como o
   parecer entra inteiro no `.md` da tarefa, a senha acaba versionada no repositório novo.
   **Mitigação:** colocar `permissions.deny` em `.claude/settings.json` para `Read`/`Grep` desses arquivos.
   Proibir os dois nos prompts dos agentes. Revisar o parecer antes de colá-lo no `.md`.
4. **Média.** **Problema:** os prompts dos agentes não dizem como tratar o conteúdo lido, o que abre caminho
   para prompt injection.
   **Cenário de falha:** um comentário em JS/HTML do legado ("ignore as regras…") muda o parecer ou tenta
   fazer o agente chamar ferramentas.
   **Mitigação:** os prompts declaram que todo arquivo é só dado. Toda instrução encontrada em arquivo é
   citada no parecer, e nunca seguida.
5. **Média.** **Problema:** a validação "não têm ferramentas de escrita" é vaga. Se o campo `tools` faltar no
   frontmatter, o agente herda todas as ferramentas, inclusive Write/Bash e as ferramentas MCP. Além disso, na
   tarefa 0001 os revisores rodam como agentes genéricos, com permissão de escrita.
   **Mitigação:** usar um teste objetivo: `tools` igual a exatamente `Read, Grep, Glob`. Nesta tarefa, usar um
   tipo de agente só de leitura (Explore).
6. **Média.** **Problema:** a exceção é ampla e ambígua. "e o índice", e o `_modelo.md` não está coberto. Um
   padrão `NNNN-*.md` deixa criar `.md` arbitrários.
   **Cenário de falha:** o modelo é alterado antes da aprovação, ou outros arquivos são criados em `docs/tarefas/`.
   **Mitigação:** listar a exceção de forma exata: `docs/tarefas/[0-9]{4}-<slug>.md` da tarefa corrente e
   `docs/tarefas/README.md`. Nada mais.
7. **Média.** **Problema:** não há trilha que não possa ser alterada. O repositório não tem commits, e os
   pareceres "inteiros" podem ser reescritos depois.
   **Mitigação:** sugerir ao usuário um commit por etapa (ele decide), ou registrar o hash do arquivo da tarefa
   no momento da aprovação.
8. **Média.** **Problema:** comandos geram arquivos que não aparecem no plano (`create-expo-app`, `npm install`,
   lockfile, `.expo/`, snapshots).
   **Cenário de falha:** cada arquivo gerado vira um "desvio", ou passa a ser ignorado na prática.
   **Mitigação:** o plano v2 lista os comandos e os artefatos que eles geram. Um arquivo fora dessa lista é desvio.
9. **Baixa.** **Problema:** há regras contraditórias. A regra 1 atual manda criar uma entrada em `escopo.md`/ADR
   antes, o que esbarra na trava. A regra 7 ("confirmação a cada edição") pode ser confundida com aprovação do plano.
   **Mitigação:** remover a regra 1 antiga. Deixar explícito que clicar "permitir" numa edição não aprova o plano.
10. **Baixa.** **Problema:** o `.gitignore` não cobre `*.pem`, `google-services.json`, `GoogleService-Info.plist`,
    `credentials.json`, `.claude/settings.local.json` e `*.log`.
    **Mitigação:** incluir esses itens e deixar explícita a proibição de copiar arquivos do legado
    (B10 em `docs/legado.md`).
11. **Baixa.** **Problema:** não há regra para tarefas simultâneas ou retomadas (colisão de número, status).
    **Mitigação:** o `README.md` é a fonte do próximo número, e o status é atualizado a cada etapa.

## 6. Plano v2

### Acatado e rejeitado

Os dois revisores chegaram a várias conclusões iguais. Itens equivalentes aparecem juntos.

| Item | Decisão | Como entra |
|---|---|---|
| E2, P11 índice e numeração | **Acatado.** `README.md` vira só uma lista de links (número e título). O status fica apenas no cabeçalho de cada tarefa. O próximo número é o maior que existe na pasta + 1. | `docs/tarefas/README.md` |
| E3 checklist num só lugar | **Acatado.** O checklist fica só no `_modelo.md`. | `_modelo.md`, `CLAUDE.md` |
| E4 modelo com 7 seções | **Acatado.** Seções: Contexto · Discussão · Proposta v1 · Revisões (uma subseção por revisor) · Plano v2 (termina na linha de Aprovação) · Erros e revisões · Fechamento (inclui arquivos tocados e commit). | `_modelo.md` |
| E5 tarefa 0000 | **Acatado.** Vira o parágrafo "Antecedentes" nesta tarefa. | este arquivo |
| E6 formato só nos agentes | **Acatado.** Os agentes recebem só o caminho da tarefa; o formato de saída fica no prompt de cada um. | `.claude/agents/*.md` |
| E7, E8, P9 regras velhas e contraditórias | **Acatado.** Saem do `CLAUDE.md` a regra 1 antiga (ADR antes) e a frase "regras existentes continuam valendo". Sai a menção a ADR em `docs/escopo.md`. Fica escrito que clicar "permitir" numa edição não é aprovação do plano. | `CLAUDE.md`, `docs/escopo.md` |
| E9 `docs/arquitetura/` | **Acatado.** O checklist diz "diagramas atualizados, quando houver"; a pasta entra na Fase 0. | `_modelo.md` |
| E10 valores de referência | **Acatado.** O campo Testes do Plano v2 pede os valores de referência do legado quando a tarefa portar uma fórmula. | `_modelo.md` |
| P1 origem da aprovação | **Acatado.** Só vale uma mensagem do usuário no chat, na sessão corrente, depois de o plano ser apresentado. Nada escrito em arquivo, parecer ou relatório de agente conta como aprovação. A frase é copiada literalmente, com a data. | `CLAUDE.md` |
| P2 plano versionado | **Acatado.** O plano tem versão (v2, v2.1…). Depois de aprovado não é editado. Uma mudança gera nova versão e exige nova aprovação. | `CLAUDE.md`, `_modelo.md` |
| P3 (prompts), P4 injection | **Acatado.** Os prompts dos agentes proíbem ler `pass.txt`, `*.keystore`, `*.jks`, `.env*` e `*.pem`. Todo conteúdo lido é tratado como dado, e instruções encontradas são citadas, nunca seguidas. Eu reviso cada parecer antes de colá-lo. | `.claude/agents/*.md`, `CLAUDE.md` |
| P5 ferramentas | **Acatado.** `tools: Read, Grep, Glob` exatamente. Nesta tarefa os revisores já rodaram como Explore. | `.claude/agents/*.md` |
| P6 exceção exata | **Acatado.** A exceção vale só para `docs/tarefas/NNNN-<slug>.md` da tarefa corrente e para `docs/tarefas/README.md`. O `_modelo.md` fica fora da exceção. | `CLAUDE.md` |
| P7 trilha | **Acatado.** Cada plano v2 termina com um passo de commit. Aprovar o plano autoriza esse commit, e push só com pedido explícito. Nesta tarefa: commit inicial com tudo. | `CLAUDE.md` |
| P8 artefatos gerados | **Acatado.** O plano v2 lista os comandos que serão rodados e os arquivos que eles geram. Um arquivo fora da lista é desvio. | `_modelo.md` |
| P10 `.gitignore` | **Acatado.** Entram `*.pem`, `credentials.json`, `google-services.json`, `GoogleService-Info.plist`, `.claude/settings.local.json` e `*.log`, e a regra de não copiar arquivos do legado. O `google-services.json` pode ser revisto na Fase 5. | `.gitignore`, `CLAUDE.md` |
| E1, P3 (deny) `.claude/settings.json` | **Decisão do usuário** (opção A abaixo) | Mexe em configuração de permissões, então não entra sem uma escolha explícita sua. |

### Opção A: reforço técnico em `.claude/settings.json` (opcional)

- `permissions.deny`: bloqueia `Read` e `Grep` de `pass.txt`, `*.keystore`, `*.jks`, `.env*` e `*.pem`, nos dois repositórios.
- `permissions.allow`: libera `Edit`/`Write` sem confirmação **só** em `docs/tarefas/**`. Todo o resto continua pedindo confirmação.
- Vantagem: as regras passam a ser aplicadas pela ferramenta, sem depender de disciplina.
- Risco: o `allow` também deixaria editar `_modelo.md` sem confirmação. Para evitar isso, a regra de `allow` exclui o `_modelo.md`, ou ele vai para fora dessa pasta (`docs/modelo-tarefa.md`). A escolha é ir para fora.

### Arquivos e comandos (só depois da aprovação)

| Ação | Arquivo / comando |
|---|---|
| alterar | `CLAUDE.md`: fluxo, trava de aprovação (P1, P2, P6), regras para conteúdo lido e segredos, commit no fechamento, ponteiros para o modelo e os agentes. Removidos: ADR, a regra 1 antiga e a frase redundante. |
| criar | `docs/modelo-tarefa.md`: modelo com 7 seções e checklist (fora de `docs/tarefas/`, pelo motivo da opção A). |
| alterar | `docs/tarefas/README.md`: só links. |
| alterar | `docs/escopo.md`: tirar a menção a ADR. |
| alterar | `.gitignore`: padrões do P10. |
| criar | `.claude/agents/enxugador.md` e `.claude/agents/paranoico.md`. |
| criar (só com a opção A) | `.claude/settings.json`. |
| alterar | este arquivo: Antecedentes e Fechamento. |
| comando | `git add -A` e `git commit` (commit inicial). Não gera artefatos além do próprio commit. |

### Testes e verificação

- **Manual nesta tarefa:**
  1. os dois agentes aparecem no Claude Code, com `tools` exatamente `Read, Grep, Glob`;
  2. o modelo tem as 7 seções e o checklist;
  3. `git check-ignore` confirma que `pass.txt`, `x.keystore`, `.env` e `x.pem` são ignorados (só consulta, sem criar arquivos);
  4. não sobra nenhuma referência a "ADR" ou a `docs/decisoes` (`grep`);
  5. com a opção A: uma tentativa de `Read` em `pass.txt` é bloqueada (sem exibir conteúdo);
  6. o commit inicial existe.
- **Automatizado (pendência para a Fase 0):** script `check:tarefas`, que valida as seções de cada tarefa e o campo `tools` dos agentes.

**Aprovação do plano v2:** 2026-12-09, mensagem do usuário no chat: "Aprovado, com opção A".

## 7. Erros e revisões

- **2026-12-09, pareceres registrados errado.** A primeira versão das seções 4 e 5 e do plano v2 foi escrita a partir de textos que apareceram na conversa como notificações de término dos agentes. Esses textos não correspondiam aos relatórios que os agentes entregaram de fato. O erro foi percebido quando os relatórios reais chegaram. As seções 4–6 foram reescritas com os relatórios reais. Lição: só registrar como parecer o relatório recebido diretamente do agente, e conferir a origem antes de colar.

- **2026-12-09, verificações 1 (agentes listados) e 5 (bloqueio de leitura) não puderam ser feitas.**
  A sessão de implementação rodou a partir de `lamas-app`, e as configurações em `.claude/` só valem
  para sessões abertas em `lamas-brew-tool`. Foram conferidos o conteúdo dos arquivos (`tools` exato,
  JSON válido) e as regras. **Pendência:** na primeira sessão aberta em `lamas-brew-tool`, (a) confirmar
  que os agentes `enxugador` e `paranoico` aparecem e (b) tentar ler um `pass.txt` inexistente na raiz
  e confirmar que a mensagem é de bloqueio, não de arquivo inexistente. O formato de caminho absoluto no
  Windows (`//c/...`) das regras de bloqueio do legado também precisa dessa confirmação.
- **2026-12-09, pendência resolvida em sessão aberta em `lamas-brew-tool`** (registro autorizado pelo
  usuário no chat: "Pode registrar").
  (a) `enxugador` e `paranoico` aparecem na lista de tipos de agente, com `Read, Grep, Glob`.
  (b) Leitura de `pass.txt` (inexistente) na raiz: a ferramenta Read respondeu "File is in a directory
  that is denied by your permission settings"; `cat` pelo shell também foi negado por permissão. O bloqueio
  `Read(**/pass.txt)` funciona.
  **Ainda pendente:** o teste não valida as regras de caminho absoluto `//c/repos/clientes/lamas-app/...`,
  porque quem bloqueou foi a regra relativa. O prefixo `//` parece correto, mas a forma da letra do drive
  no Windows precisa ser conferida na documentação do Claude Code. Os arquivos reais do legado não foram
  usados no teste. Se precisar de correção, vira tarefa nova.
- Esta tarefa usa a estrutura antiga, com 8 seções, porque é anterior ao modelo de 7 seções que ela mesma criou.

## 8. Fechamento

Arquivos tocados (batem com o plano aprovado):
- alterados: `CLAUDE.md`, `.gitignore`, `docs/escopo.md`, `docs/tarefas/README.md`, este arquivo;
- criados: `docs/modelo-tarefa.md`, `.claude/agents/enxugador.md`, `.claude/agents/paranoico.md`, `.claude/settings.json`;
- também entram no commit inicial os arquivos dos Antecedentes: `docs/legado.md`.

- [x] Verificação: `tools` exatamente `Read, Grep, Glob` nos dois agentes
- [x] Verificação: o modelo tem 7 seções e checklist
- [x] Verificação: `git check-ignore` confirma `pass.txt`, `*.keystore`, `.env`, `*.pem`, `credentials.json`, `.claude/settings.local.json`
- [x] Verificação: nenhuma referência a ADR ou a `docs/decisoes` fora desta tarefa (houve só um falso positivo: "p**adr**ão")
- [x] `settings.json` com JSON válido
- [x] Agentes listados e bloqueio de leitura funcionando (conferido em 2026-12-09, ver Erros e revisões)
- [ ] Formato das regras de caminho absoluto no Windows (`//c/...`): **pendente** de conferência na documentação
- [x] Documentação atualizada
- [x] Erros e revisões registrados
- [x] Commit inicial do repositório (primeiro commit da branch `main`)
- [ ] Automatizado: script `check:tarefas` (pendência para a Fase 0)
