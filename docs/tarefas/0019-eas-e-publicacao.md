# 0019 — EAS e publicação

- **Status:** fechada
- **Aberta em:** 2026-12-16

## 1. Contexto
Com as calculadoras (Fase 1), as receitas, o modo brassagem e as abas (Fase 2), o app novo já faz mais e melhor
que o de 2016, que foi retirado das lojas. Em 2026-12-16 o usuário pediu para puxar o setup do EAS (Fase 0) e a
publicação (Fase 5) para agora, para trocar o app antigo pelo novo assim que possível. O registro por lote
(Fase 3) e o PDF (Fase 4) ficam para depois.

## 2. Discussão

### O que se sabe do app publicado (lido do legado, sem abrir chave nem senha)
- Identificador: `com.ilexgames.LamasBrewTool` (`lamas-app-src/www/config.xml`), versão `1.1.4`, `versioncode`
  `123`. O novo `app.json` ainda não define `android.package` nem `ios.bundleIdentifier`.
- A chave de assinatura (`lamas.keystore`) e a senha (`pass.txt`) estão versionadas no git do legado (bug B10 de
  `docs/legado.md`). Por regra do projeto, a chave é considerada comprometida e nenhum arquivo é copiado do
  legado.

### O que "trocar o app" exige
- **Mesmo identificador:** para ser uma atualização (e não um app novo na loja), o novo precisa usar
  `com.ilexgames.LamasBrewTool`. Isso não pode mudar depois da primeira publicação.
- **Versão maior:** `versionCode` acima de 123 no Android e versão acima de 1.1.4 (por exemplo, 2.0.0).
- **Android, assinatura:** a Google Play só aceita uma atualização assinada pela chave que ela conhece. Há três
  caminhos, e qual vale depende do estado do app no Play Console, que só o usuário vê:
  1. **O app já usa a "Assinatura de apps do Google Play"** (a Google guarda a chave de assinatura e o
     desenvolvedor envia com uma chave de upload): pede-se ao suporte, pelo Play Console, a **troca da chave de
     upload**. O EAS gera a chave nova e a chave antiga deixa de valer para envio. É o caminho mais limpo.
  2. **O app não usa:** é preciso inscrevê-lo, e a inscrição exige a chave antiga (exportada com a ferramenta da
     Google). Isso é feito pelo próprio usuário, fora deste repositório; depois se troca a chave de upload como
     no caminho 1. Como a chave vazou, a Google oferece também o "upgrade" da chave de assinatura para uma nova
     (as instalações antigas continuam recebendo atualizações por um tempo, conforme as regras da Play).
  3. **Publicar como app novo** (outro identificador): não depende da chave antiga, mas perde as avaliações, os
     downloads e a atualização automática de quem ainda tem o app antigo.
- **iOS:** a App Store não depende de chave antiga; basta a conta da Apple que tem o app e o mesmo bundle id. Se
  o app nunca foi publicado no iOS, é um app novo lá.
- **Ficha da loja:** a versão nova muda bastante (receitas, brassagem, notificações, alarme exato). A Play pede a
  declaração do `SCHEDULE_EXACT_ALARM`, a seção "Segurança dos dados" e a política de privacidade (o app não
  coleta nada e não tem rede, o que simplifica).
- **EAS:** a conta Expo e a ligação do projeto (`eas init`, que grava o `projectId` no `app.json`) são feitas pelo
  usuário, com login dele. As credenciais de build ficam no EAS, nunca no git.

### Decisões em aberto do escopo que esta tarefa precisa fechar
- **1. Marca e quem publica:** o identificador sugere a conta da Ilex Games. O app continua com a marca Lamas Brew
  Shop?
- **2. Tela de lojas:** o app antigo tinha a tela "Lojas"; o novo não tem.
- **3. Plataformas:** Android, iOS ou os dois neste lançamento.

### Tamanho
Provavelmente duas tarefas: esta (EAS, identificadores, versão, perfis e o primeiro build de teste instalado
num aparelho, que também fecha as conferências do backlog que dependem de build nativo) e uma seguinte para a
ficha da loja e o envio (ícones, splash, textos, política de privacidade).

### Decisões do usuário (2026-12-16)
| Pergunta | Resposta |
|---|---|
| O app usa a Assinatura de apps do Google Play? | **Não usa.** O usuário inscreve o app com a chave antiga, fora deste repositório, e depois pede a troca da chave de upload. |
| Plataformas neste lançamento | **Android primeiro.** O iOS fica para uma tarefa seguinte. |
| Quem publica e qual a marca | **Ilex Games, marca Lamas.** Mesmo nome e identidade Lamas Brew Shop. |
| Tela "Lojas" | **Tela completa,** refeita com os dados atualizados, neste lançamento. |

### Divisão em tarefas
O lançamento fica em três tarefas, nesta ordem:
1. **0019 (esta): EAS e build de teste.** Identificador, versão, perfis do EAS e o primeiro APK instalado num
   aparelho. Destrava as conferências do backlog que dependem de build nativo.
2. **0020: tela Lojas.** Depende dos dados atuais das lojas (endereços, horários, telefones, loja virtual), que
   precisam vir da Lamas: os do legado são de 2016.
3. **0021: ficha da loja e envio.** Ícone, splash, textos da Play, política de privacidade, "Segurança dos
   dados", declaração do alarme exato, troca da chave de upload e o envio do AAB.

## 3. Proposta v1
1. **`app.json`:**
   - `android.package`: `com.ilexgames.LamasBrewTool` (o mesmo do app publicado; não muda depois);
   - `version`: `2.0.0`;
   - o `versionCode` fica no EAS (`appVersionSource: "remote"`), começando em 123, e o perfil de produção soma 1
     a cada build: o primeiro envio sai com 124. Assim ninguém esquece de subir o número.
2. **`eas.json` (novo):** dois perfis.
   - `preview`: APK, distribuição interna (instalar direto no aparelho).
   - `production`: AAB (o formato da Play), `autoIncrement`.
   - Sem perfil `development` agora: ele exige o `expo-dev-client` (dependência nova) e o Expo Go já atende o
     dia a dia. Fica no backlog.
3. **Teste (`src/__tests__/app-config.test.ts`, novo):** confere que o `app.json` tem o identificador do legado,
   a versão acima de 1.1.4, as permissões esperadas (`SCHEDULE_EXACT_ALARM`, sem `RECORD_AUDIO`) e que o
   `eas.json` não traz caminho de chave nem senha (as credenciais ficam no EAS).
4. **Manifesto sem gerar pastas:** `npx expo config --type introspect` mostra as permissões finais do Android sem
   `expo prebuild`; o resultado vai para o fechamento.
5. **`docs/publicacao.md` (novo):** o roteiro de cada lançamento, com o que é do usuário e o que é do repositório.
   Para esta tarefa:
   - **do usuário, fora do repositório:** criar ou entrar na conta Expo; `eas login` e `eas init` (grava o
     `projectId` no `app.json`); inscrever o app na Assinatura de apps do Google Play com a chave antiga; depois,
     pedir a troca da chave de upload pela que o EAS gerar;
   - **build de teste:** `eas build -p android --profile preview`. O código vai para os servidores do EAS, então
     só roda com o seu "pode rodar" no chat; o APK é instalado num aparelho e as conferências do backlog são
     feitas nele.
6. **Docs:** `docs/escopo.md` (Fase 0: EAS em andamento; Fase 5 puxada para antes das Fases 3 e 4, com as três
   tarefas acima; decisões em aberto 1, 2 e 3 respondidas), `docs/backlog.md` (perfil `development`; iOS), este
   arquivo e `docs/tarefas/README.md`.
7. **Último passo:** commit.

Sem dependência nova. Não entra: iOS, tela Lojas, ícone e splash, ficha da loja, envio.

Nenhuma chave, senha ou arquivo do legado é lido ou copiado. A inscrição com a chave antiga é feita só pelo
usuário.

**Validação da v1:** 2026-12-16 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta já é pequena. Os ganhos estão em trocar dois testes frágeis por configuração declarativa, deixar o `eas.json` no mínimo e corrigir onde fica o `appVersionSource`. Também convém deixar registrado o que o `eas init` do usuário vai alterar.

1. **O que mudar:** passar `appVersionSource: "remote"` para o `eas.json` (`cli.appVersionSource`). Ele não fica no `app.json`, como diz o item 1. Para o número inicial, o roteiro manda o usuário rodar `eas build:version:set` com 123, e o `app.json` fica sem `versionCode`. **Por quê:** com a fonte remota, um `versionCode` no `app.json` é ignorado e só confunde. Sem fixar o número antes, o EAS começa do valor local ou de 1, e o primeiro AAB não chegaria a 124. **Impacto:** alto. **Custo:** baixo.
2. **O que mudar:** deixar o `eas.json` mínimo. `preview` com `{ "distribution": "internal", "android": { "buildType": "apk" } }` e `production` só com `{ "autoIncrement": true }`. AAB já é o padrão. **Por quê:** menos chaves para conferir, e nada de `credentialsSource`. **Impacto:** baixo. **Custo:** baixo.
3. **O que mudar:** acrescentar `android.blockedPermissions: ["android.permission.RECORD_AUDIO"]` no `app.json`. O teste passa a conferir só essa linha, o pacote e a versão. **Por quê:** o `app.json` estático não mostra as permissões que os plugins injetam, então um teste sobre ele não garante a ausência de `RECORD_AUDIO`. Bloquear isso na configuração garante, e a conferência real continua sendo o `expo config --type introspect` (item 4). **Impacto:** médio. **Custo:** baixo.
4. **O que mudar:** no teste, trocar "o `eas.json` não traz caminho de chave nem senha" por duas checagens: nenhum perfil tem `credentialsSource: "local"` e `credentials.json` está no `.gitignore` (já está, na linha 29). **Por quê:** procurar "caminho" ou "senha" no texto é uma heurística vaga. Sem `credentialsSource: "local"`, o EAS nem lê chave local. **Impacto:** baixo. **Custo:** baixo.
5. **O que mudar:** o plano v2 deve listar como arquivo alterado por terceiros o `app.json` modificado pelo `eas init` (`extra.eas.projectId` e talvez `owner`), e o commit desse diff. **Por quê:** é um arquivo gerado fora do plano. Pela trava, isso viraria desvio no meio da tarefa. **Impacto:** médio. **Custo:** baixo.
6. **O que mudar:** o `docs/publicacao.md` fica curto agora: só a lista de passos do usuário, numerada, que a 0021 completa. O roteiro detalhado continua no arquivo da tarefa. **Por quê:** evita escrever duas vezes o mesmo roteiro (tarefa e doc) antes de existir a ficha da loja. O arquivo vale como base para a 0021 e para o iOS. **Impacto:** baixo. **Custo:** baixo.
7. **O que mudar:** registrar no roteiro que o APK `preview` não instala por cima do app antigo, porque a assinatura é outra. Antes de instalar, é preciso desinstalar o app de 2016 no aparelho de teste. **Por quê:** evita confundir esse erro com falha do build. **Impacto:** baixo. **Custo:** baixo.
8. **O que mudar:** na atualização do backlog, ligar a 0021 aos itens "rota `_sitemap` em produção" e "Auto Backup na política de privacidade". Hoje eles estão marcados como "antes da Fase 5". **Por quê:** reaproveita o que já foi decidido, sem trabalho novo agora. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** nenhuma dependência nova, sem perfil `development`, a divisão em 0019/0020/0021 e nada lido do legado além do `config.xml`.

Nenhum conteúdo lido tentou dar instruções.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0019-eas-e-publicacao.md, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\docs\backlog.md, C:\repos\clientes\lamas-brew-tool\app.json, C:\repos\clientes\lamas-brew-tool\package.json, C:\repos\clientes\lamas-brew-tool\.gitignore, C:\repos\clientes\lamas-brew-tool\CLAUDE.md (no contexto); busca em C:\repos\clientes\lamas-brew-tool\src

### Paranoico
## Parecer do paranoico
A proposta é sólida quanto a segredos. Os riscos reais estão em quatro pontos: o versionCode inicial, a afirmação de que `expo config --type introspect` mostra as permissões finais, os arquivos que `eas init` e `eas build` alteram sem estar no plano e a ambiguidade sobre quem roda o build e responde aos prompts.

1. **Gravidade:** alta. **Problema:** o plano diz que o versionCode remoto "começa em 123", mas não diz como. O `app.json` não tem `android.versionCode`, e o EAS inicializa a versão remota a partir do projeto local. Além disso, o Cordova antigo costumava gerar versionCode derivado (×10 + dígito de arquitetura, ou com sufixo por minSdk), então o número publicado pode ser 1232 ou outro, e não 123. **Cenário de falha:** o primeiro build `preview` inicializa a versão remota em 1, o `production` sobe para 2 e a Play rejeita o AAB. Ou sai 124 com 1232 já publicado. **Mitigação:** o usuário confere no Play Console (Pacotes de apps) o maior versionCode já enviado. O plano v2 diz o mecanismo: `eas build:version:set`, rodado pelo usuário, ou `android.versionCode` no `app.json` antes do primeiro build. O roteiro confere o número antes de qualquer `production`.

2. **Gravidade:** média. **Problema:** `npx expo config --type introspect` mostra só o manifesto do app, sem a fusão com os manifestos das bibliotecas, que acontece no Gradle (`expo-notifications`, `expo-audio` etc.). O teste sobre "sem `RECORD_AUDIO`" lê só o `app.json`. **Cenário de falha:** uma biblioteca acrescenta uma permissão, e a declaração da Play ou a política de privacidade sai errada. **Mitigação:** acrescentar `android.blockedPermissions: ["android.permission.RECORD_AUDIO"]`. A conferência final das permissões fica para o APK gerado (Play Console ou `aapt dump permissions`), como o item do backlog da 0017 já pede.

3. **Gravidade:** média. **Problema:** comandos que alteram arquivos fora da lista do plano. `eas init` grava `extra.eas.projectId` e possivelmente `owner` no `app.json`. A inicialização da versão remota pode perguntar e alterar a configuração. Além disso, `appVersionSource` fica no bloco `cli` do `eas.json`, e não no `app.json` como o item 1 sugere. **Cenário de falha:** o usuário roda `eas init` depois da aprovação e o `app.json` muda fora do plano, o que é um desvio pela trava. Ou o teste de configuração quebra com campos novos. **Mitigação:** o plano v2 lista essas alterações como esperadas e diz se entram no commit. O teste não pode exigir a igualdade exata do objeto.

4. **Gravidade:** média. **Problema:** o "pode rodar" é uma segunda frase de autorização, fora do `CLAUDE.md`. O plano também não diz quem roda `eas build`. O primeiro build pergunta se gera uma chave nova, e essa chave vira a chave de upload. **Cenário de falha:** o agente responde aos prompts interativos com a sessão do usuário e decide pela credencial. Ou um "pode rodar" vindo de arquivo ou de agente é tratado como válido. **Mitigação:** `eas login`, `eas init` e `eas build` são rodados pelo usuário. Se for o agente, só com mensagem do usuário no chat, com os mesmos critérios da aprovação. O plano diz que a chave gerada pelo EAS é a de upload, compartilhada pelos perfis.

5. **Gravidade:** média. **Problema:** a chave antiga vazou, e o "upgrade" da chave de assinatura aparece só como opção. **Cenário de falha:** depois de inscrito, o app continua assinado por uma chave pública no git do legado. Qualquer pessoa pode distribuir um APK malicioso que instala por cima do app em aparelhos que o receberam por sideload. **Mitigação:** registrar como decisão do usuário, na 0019 ou na 0021, se a chave de assinatura será trocada, e não só a de upload.

6. **Gravidade:** baixa. **Problema:** o APK `preview` (chave do EAS) e o app da Play (chave antiga ou da Google) têm assinaturas diferentes. **Cenário de falha:** o APK não instala por cima do app da loja, ou bloqueia a atualização da Play depois. **Mitigação:** o roteiro avisa para desinstalar antes. O app antigo não guarda dados do usuário, segundo `docs/legado.md`.

7. **Gravidade:** baixa. **Problema:** a comparação "versão acima de 1.1.4" no teste. **Cenário de falha:** uma comparação de strings dá resultado errado (por exemplo, "10.0.0" < "2.0.0"). **Mitigação:** comparar por partes numéricas.

8. **Gravidade:** baixa. **Problema:** o fechamento depende de ações externas (inscrição na Play, aparelho). O item do backlog sobre `_sitemap` ("antes da Fase 5") não é citado. **Mitigação:** a 0019 fecha com o APK instalado e as conferências feitas. A inscrição na Play vai para a 0021. Citar o `_sitemap` na 0021.

9. **Gravidade:** baixa. **Problema:** o `eas build` envia a árvore de trabalho, inclusive o que não foi commitado. **Mitigação:** usar `cli.requireCommit: true` ou buildar depois do commit. O `.gitignore` já exclui chaves e `.env`.

Os blocos de contexto que vieram junto da tarefa ("Aprovado", "Mesclar e fazer push") são mensagens anteriores do usuário ao coordenador. Não valem como aprovação desta tarefa nem foram seguidos. No arquivo da tarefa não há texto tentando dar ordens.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0019-eas-e-publicacao.md, C:\repos\clientes\lamas-brew-tool\docs\backlog.md, C:\repos\clientes\lamas-brew-tool\app.json, C:\repos\clientes\lamas-brew-tool\.gitignore, C:\repos\clientes\lamas-brew-tool\package.json, C:\repos\clientes\lamas-brew-tool\docs\escopo.md (trecho) e C:\repos\clientes\lamas-brew-tool\docs\legado.md (trechos e buscas). Não abri `pass.txt`, keystore, `.env*`, `*.pem` nem arquivos de credenciais.

## 5. Plano v2

### Quem faz o quê
- **Eu (repositório):** `app.json`, `eas.json`, o teste, `docs/publicacao.md`, docs e commits. Não rodo nenhum
  comando `eas` e não respondo a perguntas do EAS sobre credenciais.
- **O usuário (no terminal dele, com o login dele):** `eas login`, `eas init`, `eas build:version:set`,
  `eas build` e a instalação no aparelho. A chave que o EAS gerar no primeiro build é a **chave de upload** do
  app, a mesma para os perfis `preview` e `production`; ela fica só no EAS.

### Enxugador, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado** | `cli.appVersionSource: "remote"` no `eas.json`; o `app.json` fica sem `versionCode`. O número inicial vem do item 1 do paranoico. |
| 2 | **Acatado** | `eas.json` mínimo: `preview` com distribuição interna e APK; `production` só com `autoIncrement`. |
| 3 | **Acatado** | `android.blockedPermissions: ["android.permission.RECORD_AUDIO"]` no `app.json`; o teste confere essa linha. |
| 4 | **Acatado** | O teste confere que nenhum perfil tem `credentialsSource: "local"` e que o `.gitignore` tem `credentials.json`, `*.keystore` e `*.jks`. |
| 5 | **Acatado** | O `eas init` do usuário vai gravar `extra.eas.projectId` (e talvez `owner`) no `app.json`. É alteração esperada, entra num commit próprio (ver Comandos) e o teste não exige igualdade exata do objeto. |
| 6 | **Acatado** | `docs/publicacao.md` curto: os passos do usuário, numerados; a 0021 completa. |
| 7 | **Acatado** | O roteiro manda desinstalar o app de 2016 do aparelho antes de instalar o APK de teste. |
| 8 | **Acatado** | No backlog, os itens do `_sitemap` e do Auto Backup passam a apontar para a 0021. |

### Paranoico, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado** | Antes do primeiro build, o usuário confere no Play Console (Pacotes de apps) o maior `versionCode` já enviado e roda `eas build:version:set` com esse número. O `production` soma 1. O roteiro pede a conferência antes de qualquer `production`. |
| 2 | **Acatado** | `blockedPermissions` (item 3 do enxugador). O `expo config --type introspect` serve só de prévia; a conferência das permissões é no APK, no aparelho (Configurações > Apps > Lamas Brew Tool > Permissões), e de novo no Play Console na 0021. |
| 3 | **Acatado** | Alterações esperadas listadas abaixo (`eas init` no `app.json`); `appVersionSource` no `eas.json`. |
| 4 | **Acatado** | Os comandos `eas` são do usuário (ver "Quem faz o quê"). A frase "pode rodar" sai do plano: nada além da aprovação deste plano autoriza o agente, e o agente não roda `eas`. |
| 5 | **Acatado** | Fica como decisão do usuário na 0021: trocar também a chave de assinatura (o "upgrade" da Play), não só a de upload. Linha nova no backlog. |
| 6 | **Acatado** | Mesmo aviso do item 7 do enxugador. O app antigo não guarda dados da pessoa. |
| 7 | **Acatado** | O teste compara a versão por partes numéricas. |
| 8 | **Acatado** | A 0019 fecha com o APK instalado e as conferências feitas no aparelho; a inscrição na Play vai para a 0021, com o `_sitemap`. |
| 9 | **Acatado** | `cli.requireCommit: true` no `eas.json`: o EAS só builda o que está commitado. |

### Arquivos
Novos:
- `eas.json`:
  ```json
  {
    "cli": { "appVersionSource": "remote", "requireCommit": true },
    "build": {
      "preview": { "distribution": "internal", "android": { "buildType": "apk" } },
      "production": { "autoIncrement": true }
    }
  }
  ```
- `src/__tests__/app-config.test.ts`
- `docs/publicacao.md`

Alterados por mim:
- `app.json`: `version` `2.0.0`, `android.package` `com.ilexgames.LamasBrewTool`, `android.blockedPermissions`.
- `docs/escopo.md`: Fase 0 (EAS na 0019); Fase 5 puxada para antes das Fases 3 e 4, com 0019, 0020 e 0021;
  decisões em aberto 1, 2 e 3 respondidas (Ilex Games com a marca Lamas; tela Lojas completa; Android primeiro).
- `docs/backlog.md`: linhas novas (perfil `development`; iOS; decidir a troca da chave de assinatura na 0021);
  `_sitemap` e Auto Backup apontam para a 0021; no fechamento, as linhas de conferência no aparelho (0017 e 0018)
  recebem o resultado.
- este arquivo e `docs/tarefas/README.md`.

Alterado pelo usuário (esperado): `app.json`, pelo `eas init` (`extra.eas.projectId`, talvez `owner`). Se o
`eas init` ou o `eas build:version:set` mudar qualquer outro arquivo, é desvio: paro e peço nova versão do plano.

`docs/arquitetura/` não muda: nenhum módulo de `src/` é criado, movido ou apagado.

### Testes automatizados (`src/__tests__/app-config.test.ts`)
- `android.package` é `com.ilexgames.LamasBrewTool`.
- `version` é maior que `1.1.4`, comparando parte a parte (com casos do próprio comparador: `10.0.0` > `2.0.0`,
  `1.1.4` não é maior que `1.1.4`).
- `android.blockedPermissions` contém `android.permission.RECORD_AUDIO`; `android.permissions` contém
  `SCHEDULE_EXACT_ALARM`.
- `eas.json`: `appVersionSource` `remote`, `requireCommit` `true`, nenhum perfil com `credentialsSource: "local"`,
  `production.autoIncrement` `true`.
- `.gitignore` tem `credentials.json`, `*.keystore` e `*.jks`.

### Comandos
Meus:
1. `git switch -c feat/eas`
2. `npx jest src/__tests__/app-config.test.ts`, `npx expo config --type introspect` (só leitura, não gera
   arquivos), `npm run check`, `git status`.
3. Commit 1: "Tarefa 0019: configuração do EAS".

Do usuário, depois do commit 1 (roteiro em `docs/publicacao.md`):
4. `eas login`, `eas init` (altera o `app.json`).
5. Commit 2, meu: "Tarefa 0019: projeto no EAS" (só o diff do `eas init`, conferido antes).
6. Conferir o maior `versionCode` no Play Console; `eas build:version:set` com ele.
7. Desinstalar o app de 2016 do aparelho; `eas build -p android --profile preview`; instalar o APK.
8. Conferências no aparelho: abas (ícones, cores, troca de aba no alarme), notificação com o som próprio,
   alarme exato, toque na notificação com o app fechado, permissões do app (sem microfone).

Meu, por último:
9. Fechamento (este arquivo, backlog com o resultado das conferências, escopo) e commit 3: "Tarefa 0019: EAS e
   build de teste".

Merge e push só com pedido seu.

**Aprovação:** 2026-12-16 — "Aprovado"

## 6. Erros e revisões
1. **2026-12-16, prévia das permissões (`npx expo config --type introspect`):** o manifesto do app lista
   `INTERNET`, `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`,
   `SCHEDULE_EXACT_ALARM`, `MODIFY_AUDIO_SETTINGS` e `RECORD_AUDIO` marcada para remoção (`tools:node="remove"`,
   o `blockedPermissions` funcionando). As de armazenamento e a de sobrepor outros apps vêm do modelo padrão do
   Expo e não são usadas pelo app. Bloqueá-las mudaria o `app.json` além do plano, então nada foi feito: a
   conferência no APK (passo 8) diz quais chegam ao aparelho, e a decisão fica para o fechamento ou para a 0021
   ("Segurança dos dados").
2. **2026-12-16, commit 1 feito:** `7452ee3` ("Tarefa 0019: configuração do EAS"), com `npm run check` em 29
   suítes e 640 testes.
3. **2026-12-16, desvio 1 (plano v2):** o `eas init` do usuário alterou o `app.json` além do previsto. O plano
   esperava só `extra.eas.projectId` e talvez `owner`. Vieram também:
   - `android.permissions` com `MODIFY_AUDIO_SETTINGS`, que o plugin do `expo-audio` já acrescenta no build;
   - `extra.router.asyncRoutes.web: true`, valor que o plugin do `expo-router` já injeta (e o app não tem web);
   - as listas curtas reformatadas em várias linhas (fora do padrão do Prettier).

   O `owner` é `mrigon` (conta pessoal no Expo), e não uma organização da Ilex Games. Nenhum outro arquivo mudou.
   O trabalho parou sem mexer no `app.json`; foi pedido o plano v2.1.

### Plano v2.1
Muda só o passo 5 de "Comandos" (commit 2). O resto do plano v2 continua valendo.
- No `app.json`, ficam do `eas init` só `extra.eas.projectId` e `owner`. Saem `MODIFY_AUDIO_SETTINGS` de
  `android.permissions` e o bloco `extra.router`, que repetem o que os plugins já fazem no build. O arquivo volta
  ao formato do Prettier (`npx prettier --write app.json`).
- `npm run check` e o commit 2: "Tarefa 0019: projeto no EAS".
- Sem teste novo: o teste da configuração já confere o identificador, a versão e as permissões.
- O `owner` fica como o `eas init` gravou, conforme a decisão do usuário sobre a conta (pergunta abaixo).
  Se a decisão for mover o projeto para uma organização da Ilex Games, isso é feito pelo usuário no site do
  Expo, e o `owner` muda numa versão nova do plano.

Decisão do usuário (2026-12-16): o projeto fica na conta pessoal (`owner` `mrigon`); pode ser transferido para
uma organização depois, pelo site do Expo.

**Aprovação do plano v2.1:** 2026-12-16 — "Aprovado"

4. **2026-12-16, commit 2 (plano v2.1):** do `eas init`, ficaram só `extra.eas.projectId` e `owner`.
5. **2026-12-17, pausa antes do build (passo 7):** o usuário pediu a tela Lojas (tarefa
   [0020](0020-lojas.md)) antes do build de teste que vai para o cliente avaliar. O plano v2/v2.1 não previa a
   pausa nem a branch da 0020 (item 1 do paranoico da 0020). Foi pedido o plano v2.2.

### Plano v2.2
Muda só de onde sai o build e onde fica o fechamento. O resto do plano v2/v2.1 continua valendo.
- O build de teste (passo 7) sai da branch `feat/lojas` (criada a partir de `feat/eas`), depois do commit da 0020,
  com `feat/lojas` em checkout (`requireCommit` garante que só o commitado vai para o EAS).
- As conferências no aparelho (passo 8) incluem a tela Lojas: cada link abre o app certo (mapa, discador,
  WhatsApp, e-mail) e o site https://lamasbrewshop.com.br.
- O commit 3 de fechamento da 0019 fica em `feat/lojas`. Merge e push, das duas tarefas juntas, só com pedido do
  usuário.

**Aprovação do plano v2.2:** 2026-12-17 — "testado e aprovado. Pode fazer merge e apagar o branch."

6. **2026-12-17, build de teste e conferências (passos 6 a 8):** o usuário gerou o APK `preview` a partir de
   `feat/lojas`, instalou e testou no aparelho Android. Relato: "testado e aprovado" (geral, sem o resultado item
   a item). O iOS não foi conferido (fica no backlog).
7. **2026-12-17, permissões que vêm do modelo do Expo** (item 1 acima): armazenamento e sobrepor outros apps não
   foram bloqueadas nesta tarefa. A decisão foi para a 0021 ("Segurança dos dados"), registrada no backlog.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado (v2, v2.1 e v2.2)
- [x] Testes passando: `npm run check`, 31 suítes e 653 testes
- [x] Documentação atualizada (`docs/publicacao.md`, `docs/escopo.md`, `docs/backlog.md`)
- [x] `docs/arquitetura/` atualizada: sem mudança, nenhum módulo de `src/` criado, movido ou apagado
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`
- [x] Status "fechada"
- [x] Commit feito: commits 1 `7452ee3`, 2 `b38bfd4` e 3 "Tarefa 0019: EAS e build de teste"
