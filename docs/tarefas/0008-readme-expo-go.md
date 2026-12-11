# 0008 — README: testar no celular com o Expo Go

- **Status:** fechada
- **Aberta em:** 2026-12-11

## 1. Contexto
O usuário pediu para o README trazer os comandos que já usamos, por exemplo: "para testar, tenha o
aplicativo Expo Go no dispositivo e utilize o comando `npx expo start`". Ele testou o app no celular
(Android) e "parece estar tudo funcionando corretamente no celular até o momento".

## 2. Discussão
**O que o README já tem** (tarefa 0005): Expo Go nos pré-requisitos e `npm start` ("abre o Metro; leia o
QR code com o Expo Go"). Falta um passo a passo de teste no celular, e o comando que de fato usamos,
`npx expo start`, não aparece (`npm start` roda o mesmo `expo start`).

**O que ficou desatualizado desde a 0005:**
- "Situação: Fase 0 (setup)". Hoje estamos na Fase 1 (calculadoras), com as fatias 1 e 2 feitas.
- "Estrutura" não cita `src/components/` (criada na 0007).

**Cuidados no texto:**
- O Expo Go das lojas roda só o SDK mais recente. Se o app da loja for de outro SDK, o QR code dá erro de
  versão; vale citar a versão do projeto (SDK 58).
- Celular e computador na mesma rede Wi-Fi. Fora dela, `npx expo start --tunnel` (na primeira vez, o Expo
  pede para instalar um pacote de túnel; isso fica como opção, não como passo padrão).
- Ler o QR code: no Android, pelo próprio Expo Go; no iOS, pela câmera.
- Atalhos do terminal: `r` recarrega, `j` abre o depurador; no celular, sacudir abre o menu de
  desenvolvimento.
- `npx expo start --clear` limpa o cache do Metro quando algo fica preso.

**Backlog (decisão do usuário em 2026-12-11):** registrar o teste no Android nos dois itens que pediam
conferência num aparelho (0006: teclado do conversor; 0007: tela do densímetro). Os itens continuam
abertos para o iOS. O relato foi geral ("parece estar tudo funcionando"); o texto não afirma que cada
detalhe do item (por exemplo, a tecla "-") foi conferido.

**Branch:** a 0007 foi mesclada na main em 2026-12-11 (a pedido do usuário). Esta tarefa parte da main.

## 3. Proposta v1
- `README.md`:
  - nova seção "Testar no celular (Expo Go)", logo depois de "Comandos", com o passo a passo:
    instalar o Expo Go (Play Store / App Store), `npm ci` na primeira vez, `npx expo start`, ler o QR code,
    mesma rede Wi-Fi, `--tunnel` como alternativa, `--clear`, atalhos `r`/`j` e o menu ao sacudir, e o
    aviso de versão do SDK;
  - em "Comandos", citar `npx expo start` ao lado de `npm start` (mesmo comando);
  - "Situação": Fase 1 (calculadoras), com link para `docs/escopo.md`;
  - "Estrutura": incluir `src/components/` (campos e componentes reutilizáveis).
- `docs/backlog.md`: nos itens da 0006 (teclado) e da 0007 (tela do densímetro), acrescentar
  "Android: testado pelo usuário com o Expo Go em 2026-12-11, sem problemas relatados; falta iOS."
- Sem código nem dependências. Branch `docs/readme-expo-go`.
- Verificação: `npm run check` (o Prettier ignora `*.md`, então serve só para garantir que nada mais
  mudou) e conferir os links relativos do README.

**Validação da v1:** 2026-12-11 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta é pequena e está no ponto certo. Os ajustes servem para não repetir no README o que ele já diz e para não deixar texto que envelhece rápido.

1. **O que mudar:** juntar "Primeiros passos" (em "Comandos") com a nova seção "Testar no celular (Expo Go)", em vez de manter as duas. A nova seção passa a ser o único passo a passo (`npm ci`, `npx expo start`, QR code). "Comandos" fica só com a tabela de scripts e a nota "`npm start` = `npx expo start`". Em "Pré-requisitos", a linha do Expo Go aponta para a seção. **Por quê:** hoje `npm ci`, `npm start` e o Expo Go já aparecem em "Pré-requisitos" e em "Primeiros passos" (README.md, linhas 13 e 18–23). A v1 repetiria tudo pela terceira vez. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** no aviso de versão, escrever "o Expo Go precisa ser compatível com o SDK do projeto (ver 'Stack e versões')", sem repetir "SDK 58". **Por quê:** o número já está nas linhas 12 e 53. Uma terceira cópia é mais um lugar para esquecer de atualizar quando o SDK mudar (o backlog já prevê essa atualização, linha 12). **Impacto:** baixo. **Custo:** baixo.

3. **O que mudar:** encurtar os atalhos. Basta dizer "`r` recarrega; sacudir o celular abre o menu de desenvolvimento" e deixar `j` de fora. **Por quê:** o próprio `expo start` mostra a lista de atalhos no terminal. Copiá-la gera manutenção sem ganho. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** em "Situação", escrever só "Fase 1 (calculadoras)" mais o link para `docs/escopo.md`, sem citar as fatias. **Por quê:** o detalhe das fatias muda a cada tarefa, e o escopo já é a fonte da verdade. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** na verificação, trocar `npm run check` por `git status`/`git diff --stat`, para confirmar que só `README.md` e `docs/backlog.md` (mais o arquivo da tarefa e o índice) mudaram, e conferir os links do README. **Por quê:** a própria tarefa reconhece que o Prettier ignora `*.md`. O `check` roda typecheck, lint e Jest sem nenhum código alterado, então não verifica o que a tarefa muda. O `git diff --stat` responde direto à pergunta "nada mais mudou?". Se preferirem manter o `check` como rotina antes do commit, tudo bem, mas o plano deve dizer que ele não valida esta mudança. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** no backlog, usar uma nota curta e igual nos dois itens (linhas 18 e 20), por exemplo "Android: relato geral do usuário em 2026-12-11, sem problemas; falta iOS." **Por quê:** evita que a nota soe como uma conferência item a item, o que a própria discussão diz que não aconteceu. A tabela não tem coluna de status, então mexer só no texto do item é o mais simples. Não vale criar uma coluna nova. **Impacto:** baixo. **Custo:** baixo.

7. **Reaproveitamento futuro (sem construir agora):** dar à seção o título "Testar no celular", com o Expo Go como o caminho de hoje. Quando a fase de EAS trouxer development builds (necessários, por exemplo, para alguns recursos de `expo-notifications`), basta acrescentar um parágrafo, sem renomear nem reorganizar. **Impacto:** baixo. **Custo:** baixo.

Não encontrei nos arquivos lidos nenhum texto que tente dar instruções.

**Já está bom:** sem código nem dependências, escopo restrito a dois arquivos, `src/components/` em "Estrutura" e `--tunnel` como opção e não como passo padrão.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\CLAUDE.md (no contexto)
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0008-readme-expo-go.md
- C:\repos\clientes\lamas-brew-tool\README.md
- C:\repos\clientes\lamas-brew-tool\docs\backlog.md (linhas 1–20)
- C:\repos\clientes\lamas-brew-tool\package.json (scripts, via busca)
### Paranoico
## Parecer do paranoico
Tarefa de baixo risco: só documentação, sem código. Os riscos que sobram estão em instruções do README que podem induzir a erro ou expor o ambiente, e no texto do backlog, que pode ser lido depois como "verificado".

1. **Gravidade:** média. **Problema:** o texto do backlog proposto ("Android: testado pelo usuário com o Expo Go em 2026-12-11, sem problemas relatados; falta iOS") não traz a ressalva da Discussão de que o relato foi geral. **Cenário de falha:** numa tarefa futura alguém lê o item 0006 e conclui que a tecla "-" no teclado de temperatura foi conferida no Android. Ela pode faltar em alguns teclados `decimal-pad` do Android. Do mesmo jeito, alguém pode concluir que o aviso acima de 60 °C da 0007 foi visto, e o item é fechado só com o teste no iOS. **Mitigação:** no próprio texto do backlog, dizer que foi um relato geral e que os detalhes do item (tecla "-", vírgula, aviso acima de 60 °C, botões de unidade) não foram conferidos um a um no Android.

2. **Gravidade:** média. **Problema:** `npx expo start` fora da pasta do projeto, ou antes do `npm ci`, faz o npx baixar o pacote `expo` mais recente do registro, que pode ser de outro SDK. **Cenário de falha:** um desenvolvedor novo clona o repositório e roda direto o comando que o README destaca. Ele executa código baixado, de versão diferente da do `package-lock.json`, e recebe erros de versão confusos. **Mitigação:** no passo a passo, deixar explícito "na pasta do projeto, depois do `npm ci`". Manter `npm start` como forma recomendada, porque usa sempre o binário local.

3. **Gravidade:** média. **Problema:** `--tunnel` instala um pacote de túnel (`@expo/ngrok`), que é dependência de fora do ecossistema Expo, e publica o servidor de desenvolvimento numa URL pública. **Cenário de falha:** (a) dependendo da versão do CLI, a instalação altera `package.json` e `package-lock.json`. Se acontecer durante esta tarefa, é um arquivo não listado no plano e vira desvio. (b) Quem tiver a URL baixa o bundle com o código-fonte. **Mitigação:** no README, avisar que o túnel expõe o bundle na internet e que, se ele mexer em `package.json` ou `package-lock.json`, a mudança não deve ir para commit. O Plano v2 deve dizer que `--tunnel` não será rodado nesta tarefa.

4. **Gravidade:** baixa. **Problema:** o Metro escuta na rede local, e na primeira execução no Windows aparece o pedido de liberação do firewall. **Cenário de falha:** em Wi-Fi pública ou compartilhada, qualquer pessoa da rede baixa o bundle. Se o firewall for liberado para "redes públicas", a liberação fica permanente. **Mitigação:** uma linha no README: "use rede confiável; no firewall do Windows, libere só redes privadas".

5. **Gravidade:** baixa. **Problema:** o aviso de SDK com "SDK 58" fixo no texto e a "Situação" com fase e fatias envelhecem. A seção "Stack e versões" já tem "SDK 58" uma vez. **Cenário de falha:** depois de uma atualização de SDK, o README passa a mandar o usuário procurar um Expo Go da versão errada. **Mitigação:** apontar para a fonte da verdade (`package.json` / seção "Stack e versões") em vez de repetir o número. Na "Situação", ficar só em "Fase 1" + link para o escopo, sem listar as fatias. Pode citar que o Expo Go de versões anteriores para Android pode ser instalado pela página do Expo, e que no iOS isso não é possível.

6. **Gravidade:** baixa. **Problema:** arquivos gerados. `npx expo start` cria `.expo/` e pode criar `expo-env.d.ts`, ambos no `.gitignore`. `npm run check` não gera arquivos rastreados. **Mitigação:** o Plano v2 deve listar isso explicitamente, mesmo sendo arquivos ignorados, para não haver discussão de desvio. Também deve deixar claro se `npx expo start` será rodado na verificação.

7. **Gravidade:** baixa. **Problema de processo:** a branch `docs/readme-expo-go` ainda não existe. O arquivo da tarefa e o `docs/tarefas/README.md` estão modificados na `main`, sem commit. **Cenário de falha:** o commit final sai na `main`. **Mitigação:** o Plano v2 deve pôr a criação da branch como primeiro passo, levando as mudanças sem commit. Merge na `main` só a pedido do usuário, como na 0007.

Não encontrei texto que tente dar ordens nos arquivos lidos. A frase "V1 validada" está registrada como validação da v1, o que só autoriza as etapas 3 e 4. Este parecer não aprova nada.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0008-readme-expo-go.md
- C:\repos\clientes\lamas-brew-tool\README.md
- C:\repos\clientes\lamas-brew-tool\docs\backlog.md
- C:\repos\clientes\lamas-brew-tool\package.json
- C:\repos\clientes\lamas-brew-tool\.prettierignore
- C:\repos\clientes\lamas-brew-tool\.gitignore
- listagem de C:\repos\clientes\lamas-brew-tool\src\components\
- busca em C:\repos\clientes\lamas-brew-tool\docs\escopo.md

Não abri nenhum arquivo proibido (pass.txt, *.keystore, *.jks, .env*, *.pem, credenciais) e não fiz buscas por termos de segredos.

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 — um passo a passo só | Acatado | "Primeiros passos" sai de "Comandos" e vira a nova seção. "Comandos" fica com a tabela de scripts e a nota de que `npm start` e `npx expo start` são o mesmo comando. Em "Pré-requisitos", a linha do Expo Go aponta para a seção. |
| E2 / P5 — não repetir "SDK 58" | Acatado | O aviso diz que o Expo Go precisa ser compatível com o SDK do projeto e aponta para "Stack e versões". Acrescenta que, no Android, versões anteriores do Expo Go podem ser instaladas pela página do Expo; no iOS, não. |
| E3 — atalhos curtos | Acatado | Só "`r` recarrega" e "sacudir o celular abre o menu de desenvolvimento"; o terminal mostra os demais. |
| E4 / P5 — "Situação" sem fatias | Acatado | "Fase 1 (calculadoras)" com link para `docs/escopo.md`. |
| E5 — verificação | Acatado em parte | A verificação desta mudança é `git diff --stat` (só os 4 arquivos abaixo) e a conferência dos links relativos do README. `npm run check` continua como rotina antes do commit (o próprio README pede), registrado como não validando Markdown. |
| E6 / P1 — nota do backlog | Acatado (texto do P1) | Mesma nota nos dois itens: "Android: relato geral do usuário com o Expo Go em 2026-12-11, sem problemas; os detalhes deste item não foram conferidos um a um. Falta iOS." |
| E7 — título "Testar no celular" | Acatado | Seção "Testar no celular", com o Expo Go como caminho atual. |
| P2 — `npx` fora da pasta ou antes do `npm ci` | Acatado | O passo a passo diz "na pasta do projeto, depois do `npm ci`". `npx expo start` aparece como pedido pelo usuário, com `npm start` como equivalente recomendado (usa sempre o binário local). |
| P3 — `--tunnel` | Acatado | O README avisa que o túnel instala um pacote extra, expõe o bundle numa URL pública e que mudanças que ele fizer em `package.json`/`package-lock.json` não vão para commit. `--tunnel` não é rodado nesta tarefa. |
| P4 — rede e firewall | Acatado | Uma linha: usar rede confiável; no firewall do Windows, liberar só redes privadas. |
| P6 — arquivos gerados | Acatado | `npx expo start` não é rodado nesta tarefa (o usuário já testou). `npm run check` gera só `.expo/cache/eslint/` (ignorado). |
| P7 — branch | Acatado | Primeiro passo: `git switch -c docs/readme-expo-go`, levando as mudanças sem commit. Merge na `main` só a pedido do usuário. |

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c docs/readme-expo-go` | nenhum |
| Alterar | `README.md` (seção "Testar no celular", "Comandos", "Pré-requisitos", "Situação", "Estrutura") | — |
| Alterar | `docs/backlog.md` (nota nos itens da 0006 e da 0007) | — |
| Alterar | `docs/tarefas/0008-readme-expo-go.md`, `docs/tarefas/README.md` | — |
| Verificar | conferir que os links relativos do README apontam para arquivos existentes | nenhum |
| Verificar | `npm run check` (rotina; não valida Markdown) | `.expo/cache/eslint/` (ignorado) |
| Verificar | `git diff --stat` e `git status`: só os 4 arquivos acima | nenhum |
| Commit | ver "Último passo" | — |

### Testes automatizados
- Nenhum teste novo: a tarefa não muda código. Os testes existentes continuam passando (`npm run check`).

### Último passo
Commit: `Tarefa 0008: README com teste no celular pelo Expo Go`.

**Aprovação do plano v2:** 2026-12-11 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
Nenhum até agora.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: `README.md`, `docs/backlog.md`,
  `docs/tarefas/0008-readme-expo-go.md`, `docs/tarefas/README.md` (`git diff --stat` e `git status`).
  Branch `docs/readme-expo-go`.
- [x] Testes passando: `npm run check` (typecheck, lint, format:check, Jest 10 suítes / 270 testes,
  0 snapshots). Rotina; não valida Markdown. Links relativos e âncoras do README conferidos (todos os
  arquivos existem; âncoras `#testar-no-celular` e `#stack-e-versões` batem com os títulos).
  `npx expo start` e `--tunnel` não foram rodados.
- [x] Documentação atualizada (README: "Testar no celular", "Comandos", "Pré-requisitos", "Situação",
  "Estrutura")
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): não há
- [x] Erros e revisões registrados: nenhum
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: nenhuma nova; os itens da 0006 e
  da 0007 receberam a nota do Android e seguem abertos para o iOS
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0008: README com teste no celular pelo Expo Go"
