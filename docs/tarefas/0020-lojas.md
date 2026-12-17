# 0020 — Lojas

- **Status:** fechada
- **Aberta em:** 2026-12-17

## 1. Contexto
O app de 2016 tinha a tela "Lojas" (loja virtual e as lojas de Campinas, São Paulo e Belo Horizonte, com
endereço, horário, telefone, e-mail e mapa; `docs/legado.md`). Na 0019 o usuário decidiu refazê-la completa,
com os dados atualizados, neste lançamento (fatia 2 da Fase 5). Em 2026-12-17 o usuário enviou os dados atuais e
pediu que a tela entre antes do build de teste que vai para o cliente avaliar. A 0019 fica parada no passo do
build (os commits 1 e 2 estão na branch `feat/eas`).

## 2. Discussão

### Dados enviados pelo usuário (2026-12-17)
**Campinas**
- Endereço: Rua Presidente Wenceslau, 35, Jd. Flamboyant, 13090-509, Campinas-SP
- Horário: segunda a sexta, das 9:00 às 18:00; sábado, das 9:00 às 13:00. Não abre em feriados.
- Telefone: (19) 3257-3220
- WhatsApp: (19) 99810-6557
- E-mail: campinas@lamasbrewshop.com.br

**São Paulo**
- Endereço: Rua Fabia, 383, Vila Romana, 05051-030, São Paulo-SP
- Horário: segunda a sexta, das 9:00 às 18:00; sábado, das 9:00 às 13:00. Não abre em feriados.
- Telefone: (11) 98555-2581
- WhatsApp: (19) 99810-6557
- E-mail: sampa@lamasbrewshop.com.br

### Diferenças para o legado
- Belo Horizonte não veio na lista.
- A loja virtual (loja.lamasbrewshop.com.br) e o SAC ((19) 2517-6814) não vieram.
- O WhatsApp de São Paulo é o mesmo de Campinas, com DDD 19.

### Como a tela pode funcionar
- **Ações por toque, sem dependência nova:** o `Linking` do React Native abre o discador (`tel:`), o WhatsApp
  (`https://wa.me/55…`), o e-mail (`mailto:`) e o mapa (endereço numa URL de busca do Google Maps, que abre o app
  de mapas ou o navegador). Nada é enviado sem a pessoa tocar, e o app continua sem rede própria.
- **Dados:** num módulo de conteúdo em `src/`, com os números guardados só com dígitos e os links montados por
  uma função pura e testada (DDD, código do país 55, nada de caracteres soltos).
- **Onde fica a tela:** sobra uma vaga de aba no Android (limite de 5), que a arquitetura deixou livre. A tela
  pode virar a quinta aba ou ficar dentro da aba Sobre (um botão "Lojas" que abre a tela na pilha do Sobre).
- **Branch:** como o build de teste precisa da 0019 e da 0020 juntas, a branch `feat/lojas` sai de `feat/eas`.

### Decisões do usuário (2026-12-17)
| Pergunta | Resposta |
|---|---|
| Onde fica a tela | **Dentro do Sobre:** um botão "Lojas" na aba Sobre abre a tela. A quinta vaga de aba continua livre. |
| Loja virtual e SAC | **Os dois:** link para loja.lamasbrewshop.com.br e o SAC (19) 2517-6814, como no app antigo. |
| WhatsApp de São Paulo igual ao de Campinas | **Está certo:** as duas lojas usam o mesmo WhatsApp. |
| Belo Horizonte | **Fechou, fica de fora.** |

## 3. Proposta v1
1. **Conteúdo (`src/content/shops.ts`, novo, sem React):**
   - a loja virtual (nome, endereço do site, SAC) e as lojas de Campinas e São Paulo (nome, endereço, CEP, cidade,
     horário, telefone, WhatsApp, e-mail), com os números guardados só com dígitos (DDD incluído);
   - funções que montam os links: `phoneUrl` (`tel:+55…`), `whatsAppUrl` (`https://wa.me/55…`), `mailUrl`
     (`mailto:…`), `mapUrl` (busca do endereço completo no Google Maps, codificado) e `formatPhone` (exibe
     `(19) 3257-3220` e `(19) 99810-6557`).
2. **Tela (`src/app/about/shops.tsx`, nova, rota `/about/shops`):**
   - um cartão para a loja virtual (abrir o site, ligar para o SAC) e um para cada loja física (endereço, que abre
     o mapa; horário; telefone, que liga; WhatsApp, que abre a conversa; e-mail, que abre o app de e-mail);
   - cada ação é um botão com rótulo acessível ("Ligar para (19) 3257-3220");
   - abre com `Linking.openURL`, sem `canOpenURL` (que no Android 11+ exige declarar os apps consultados). Se
     falhar (por exemplo, sem app de e-mail), um aviso diz que não foi possível abrir e mostra o dado para copiar.
3. **Sobre:** `src/app/about/index.tsx` ganha o botão "Lojas"; `src/app/about/_layout.tsx` registra a tela com o
   título "Lojas".
4. **Textos:** rótulos e avisos em `src/i18n/pt-BR.ts`. Os dados das lojas (endereços, horários) ficam no módulo
   de conteúdo, porque são dados da Lamas e não textos da interface.
5. **Testes:**
   - `src/content/shops.test.ts`: os links de cada loja (telefone com +55 e DDD, WhatsApp, e-mail, mapa com o
     endereço codificado) e a formatação dos números de 10 e 11 dígitos;
   - `src/__tests__/shops.test.tsx`: Sobre → Lojas; a tela mostra as duas lojas e a loja virtual, e não Belo
     Horizonte; tocar em cada ação chama `Linking.openURL` com o link certo; uma falha mostra o aviso.
6. **Docs:** `docs/arquitetura/README.md` (módulo `src/content/`, a tela, navegação), `docs/escopo.md` (fatia 2
   feita), `docs/legado.md` (os dados de 2016 foram atualizados na 0020; BH fechou), este arquivo e
   `docs/tarefas/README.md`.
7. **Branch e commit:** `feat/lojas`, criada a partir de `feat/eas` (o build de teste da 0019 precisa das duas);
   último passo, o commit "Tarefa 0020: lojas". Depois, o build da 0019 sai desta branch.

Sem dependência nova. Não entra: mapa dentro do app; horário especial de feriados; "aberto agora".

**Validação da v1:** 2026-12-17 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta já é enxuta: não traz dependência nova, a rota fica dentro do Sobre e os dados ficam num módulo puro. Dá para cortar funções, testes repetidos e uma promessa ("mostrar o dado para copiar") que pode puxar uma dependência.

1. **O que mudar:** guardar os telefones como o usuário enviou (`"(19) 3257-3220"`) e tirar os dígitos com `replace(/\D/g, "")` na hora de montar o link. Sai `formatPhone` e o teste dos casos de 10 e 11 dígitos. **Por quê:** fica uma conversão só em vez de duas. O dado no arquivo fica igual ao que a Lamas manda, o que facilita atualizar depois. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** trocar as quatro funções soltas (`phoneUrl`, `whatsAppUrl`, `mailUrl`, `mapUrl`) por uma função pura `shopActions(shop)`. Ela devolve a lista `{ kind, value, url }` de cada loja (e da loja virtual: site e SAC). A tela só percorre essa lista com `.map`. **Por quê:** a tela fica sem lógica e um único teste puro cobre todos os links. Quando um dado faltar (a loja virtual não tem WhatsApp), basta não entrar na lista, sem `if` na tela. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** quando `openURL` falhar, mostrar só um `Alert` ("Não foi possível abrir") e não oferecer cópia. Se quiserem copiar, basta deixar o `Text` do dado com `selectable`. **Por quê:** o número ou e-mail já aparece no próprio botão. "Mostrar o dado para copiar" leva naturalmente a `expo-clipboard`, que é dependência nova e não está no plano. **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** não repetir os links no teste de tela. `src/content/shops.test.ts` confere todos os links. `src/__tests__/shops.test.tsx` fica com: Sobre → Lojas, as lojas certas aparecem sem Belo Horizonte, um toque chama `openURL` com a URL vinda de `shopActions`, e o aviso de falha. **Por quê:** cada link seria testado duas vezes, e uma mudança de dado quebraria dois arquivos. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** no Sobre, usar `Link href="/about/shops" asChild` com `Pressable`, como já faz `src/app/(calculators)/index.tsx`. Os cartões ficam com estilo local em `shops.tsx`, sem criar componente novo. `ListItemCard` não serve, porque exige as props de "remover". **Por quê:** é um uso só e não justifica uma abstração. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar (pensando no futuro):** deixar dentro de `shops.tsx` uma função `openExternal(url)` (`openURL` com o aviso de falha). Se a 0021 puser o link da política de privacidade no Sobre, ela é movida para um lugar comum nesse momento. **Por quê:** fica pronta para ser reaproveitada sem criar módulo antes da hora. `src/content/` também já serve de lugar natural para textos institucionais da 0021. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** o horário é o mesmo nas duas lojas, mas convém mantê-lo em cada loja. Só registro que não vale criar uma constante compartilhada, porque os horários podem mudar separadamente. **Impacto:** baixo. **Custo:** nenhum.

**Já está bom:** sem dependência nova, sem `canOpenURL`, os dados da Lamas fora do i18n, o mapa por URL de busca (funciona no iOS depois) e a quinta aba ainda livre.

Não encontrei nenhum texto com instruções embutidas nos arquivos lidos.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0020-lojas.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\src\app\about\index.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\about\_layout.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\list-item-card.tsx
- C:\repos\clientes\lamas-brew-tool\src\__tests__\architecture-docs.test.ts
- C:\repos\clientes\lamas-brew-tool\src\__tests__\navigation.test.tsx (trechos por busca)
- C:\repos\clientes\lamas-brew-tool\src\app (busca por Link, Pressable e router.push)

### Paranoico
## Parecer do paranoico
A proposta é de baixo risco técnico: só tem dados estáticos e links abertos por toque. Os riscos que sobram estão em três lugares: a troca da branch do build da 0019, que o plano aprovado da 0019 não prevê; dados de 2016 que nunca foram conferidos (domínio e SAC); e testes que podem repetir os próprios dados em vez de conferi-los.

1. **Gravidade:** média. **Problema:** a proposta diz "o build da 0019 sai desta branch" (`feat/lojas`). O plano v2/v2.1 da 0019, aprovado em 2026-12-16, não cita essa branch nem prevê uma pausa. Um plano da 0020 não pode mudar o plano de outra tarefa. **Cenário de falha:** o build e as conferências do passo 8 da 0019 rodam com código da 0020, e o commit 3 de fechamento da 0019 cai em `feat/lojas`. O registro da 0019 deixa de bater com o que foi aprovado, e o merge em `main` fica sem dono claro. **Mitigação:** registrar a pausa em "Erros e revisões" da 0019 e pedir lá um plano v2.2 com aprovação própria (de qual branch sai o build e onde fica o commit 3). Com `requireCommit: true`, o build só pega o que está commitado, então o build sai depois do commit da 0020 e com `feat/lojas` em checkout.

2. **Gravidade:** média. **Problema:** `loja.lamasbrewshop.com.br` e o SAC (19) 2517-6814 vêm do legado, onde aparecem como "provavelmente desatualizados ❓" (`docs/legado.md`, linha 139). O usuário pediu os dois, e isso não se discute. Mesmo assim, ninguém conferiu se ainda valem. **Cenário de falha:** o subdomínio deixou de existir ou o domínio foi parar com terceiros, e o app passa a abrir um site de outra pessoa (até de phishing) com a marca Lamas. Ou o SAC liga para um número que hoje é de outra pessoa. **Mitigação:** antes do build, abrir o site e confirmar que é a loja atual. Usar sempre `https://`, nunca `http://`. Pedir ao cliente, nesta rodada de avaliação, que confirme o SAC e o site, e registrar isso no fechamento.

3. **Gravidade:** média. **Problema:** os testes podem comparar a saída das funções com valores derivados das mesmas constantes de `shops.ts`. Se for assim, um erro de digitação nos dados passa. **Cenário de falha:** um dígito trocado no WhatsApp (por exemplo `9981O6557`, ou o DDD 11 em vez de 19 em São Paulo) e o teste continua verde. **Mitigação:** os valores esperados ficam escritos literalmente no teste, copiados da mensagem do usuário: `tel:+551932573220`, `tel:+5511985552581`, `https://wa.me/5519998106557` (nas duas lojas), os dois e-mails e o SAC. As funções também devem rejeitar números que não tenham 10 ou 11 dígitos.

4. **Gravidade:** baixa. **Problema:** a URL do mapa precisa ser codificada com `encodeURIComponent`. `encodeURI` não codifica `&`, `#` e `,`, e o formato do Google Maps não está fixado na proposta. **Cenário de falha:** um endereço com `&` ou `#` corta a busca, ou "Rua Fabia, 383" leva a outro lugar. **Mitigação:** fixar `https://www.google.com/maps/search/?api=1&query=<encodeURIComponent(endereço completo com CEP)>`, testar a string literal e abrir cada link no aparelho antes de mandar o build ao cliente.

5. **Gravidade:** baixa. **Problema:** o aviso de falha "mostra o dado para copiar", mas a proposta não diz como. Um botão "copiar" exigiria o `expo-clipboard`, que é dependência nova e não está no plano. **Cenário de falha:** isso só aparece na implementação e vira desvio. **Mitigação:** definir no v2 que a cópia é feita com `<Text selectable>`, sem dependência nova. Registrar também que no iOS o `mailto:` sem o app Mail pode não falhar: o sistema oferece reinstalar o Mail, e o aviso não aparece. Isso é aceitável.

6. **Gravidade:** baixa. **Problema:** os horários ("segunda a sexta…", "Não abre em feriados") são texto em pt-BR, mas ficam no módulo de conteúdo, fora do i18n. Isso contraria a regra "i18n desde o início". **Cenário de falha:** a primeira tradução sai com os horários em português. **Mitigação:** guardar o horário estruturado (dias e horas) e montar o texto pelo i18n, ou registrar no v2 a exceção, com a justificativa, e uma linha no backlog.

7. **Gravidade:** baixa. **Problema:** o v2 tem de listar os comandos (`git switch -c feat/lojas` a partir de `feat/eas`, `npm run check`) e dizer que nenhum deles gera arquivo. Se a captura de tela de teste (snapshot) for usada, ela cria `__snapshots__`, que não está listado. **Mitigação:** não usar snapshot, ou listar o arquivo.

Nenhum texto com instrução embutida nos arquivos lidos. Os blocos de contexto ("Aprovado", "V1 validada") são mensagens anteriores ao coordenador e não valem como aprovação.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0020-lojas.md`, `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0019-eas-e-publicacao.md` (busca e trecho final), `C:\repos\clientes\lamas-brew-tool\docs\legado.md` (trechos), `C:\repos\clientes\lamas-brew-tool\src\app\about\index.tsx`, `C:\repos\clientes\lamas-brew-tool\src\app\about\_layout.tsx`, `C:\repos\clientes\lamas-brew-tool\src\__tests__\architecture-docs.test.ts` (busca), mais as listagens de `src/app` e dos testes. Não abri nenhum arquivo proibido (`pass.txt`, keystore, `.env*`, `*.pem`, credenciais).

### Conferência do site (2026-12-17, item 2 do paranoico)
- `https://loja.lamasbrewshop.com.br` não abriu: o nome não existe mais no DNS.
- `https://lamasbrewshop.com.br` abre em HTTPS e é a loja virtual da Lamas Brew Shop (categorias de kits, insumos
  e equipamentos; rodapé com contato@lamasbrewshop.com.br). Mostra o telefone (19) 3257-3220 e o WhatsApp (19)
  99810-6557. O SAC (19) 2517-6814 não apareceu na página.

## 5. Plano v2

### Decisões do usuário durante a revisão (2026-12-17)
| Pergunta | Resposta |
|---|---|
| Link da loja virtual (o antigo não existe mais) | **https://lamasbrewshop.com.br** |
| SAC (19) 2517-6814, que não aparece no site atual | **Sem SAC:** o cartão da loja virtual tem só o link; os contatos ficam nas lojas físicas. |

### Enxugador, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado, com o item 3 do paranoico** | Os telefones ficam como o usuário enviou (`"(19) 3257-3220"`); o link usa só os dígitos. Sai `formatPhone`. A função recusa (lança erro) número que não tenha 10 ou 11 dígitos, e o teste confere isso. |
| 2 | **Acatado** | `shopActions(shop)` devolve a lista `{ kind, value, url }` de cada loja: mapa, telefone, WhatsApp e e-mail; na loja virtual, só o site. A tela percorre a lista. |
| 3 | **Acatado** | Falha ao abrir: `Alert` "Não foi possível abrir". O dado fica num `Text` com `selectable`, para copiar. |
| 4 | **Acatado** | Os links ficam testados só em `src/content/shops.test.ts`; o teste de tela confere um toque e a falha. |
| 5 | **Acatado** | Botão do Sobre com `Link href="/about/shops" asChild`; cartões com estilo local em `shops.tsx`. |
| 6 | **Acatado** | `openExternal(url)` dentro de `shops.tsx`. |
| 7 | **Acatado** | Horário mantido em cada loja. |

### Paranoico, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado** | Depois da aprovação deste plano, registro na 0019 ("Erros e revisões") a pausa antes do build e escrevo lá o plano v2.2: o build sai de `feat/lojas` depois do commit da 0020, e o commit 3 da 0019 fica nessa branch. O v2.2 pede aprovação própria; sem ela, o build não é pedido. |
| 2 | **Acatado** | Site conferido (seção 4): o endereço antigo não existe mais; o app usa `https://lamasbrewshop.com.br`, decidido pelo usuário. O SAC sai. O link é aberto no aparelho nas conferências da 0019. |
| 3 | **Acatado** | Valores esperados escritos literalmente no teste, copiados da mensagem do usuário: `tel:+551932573220`, `tel:+5511985552581`, `https://wa.me/5519998106557` (nas duas lojas), `mailto:campinas@lamasbrewshop.com.br`, `mailto:sampa@lamasbrewshop.com.br`, `https://lamasbrewshop.com.br`. |
| 4 | **Acatado** | Mapa: `https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent(endereço completo com CEP)`. O teste confere a string literal das duas lojas. |
| 5 | **Acatado** | `Text selectable`, sem dependência nova. No iOS, um `mailto:` sem o app Mail pode não falhar (o sistema oferece instalar o Mail); aceito. |
| 6 | **Acatado** | Horário estruturado no conteúdo (`weekdays` e `saturday` com abertura e fechamento; `holidays: false`) e o texto montado pelo i18n ("Segunda a sexta, das {open} às {close}", "Sábado, das {open} às {close}", "Não abre em feriados"). Endereços e nomes ficam no conteúdo: são dados da Lamas. |
| 7 | **Acatado** | Sem snapshot. Nenhum comando gera arquivo. |

### Arquivos
Novos:
- `src/content/shops.ts`: tipos, a loja virtual e as lojas de Campinas e São Paulo, `shopActions`.
- `src/content/shops.test.ts`
- `src/app/about/shops.tsx`: a tela (rota `/about/shops`) e `openExternal`.
- `src/__tests__/shops.test.tsx`

Alterados:
- `src/app/about/index.tsx` (botão "Lojas"), `src/app/about/_layout.tsx` (tela com o título "Lojas")
- `src/i18n/pt-BR.ts` (rótulos, horários e o aviso de falha)
- `src/testing/render-app.tsx` (a rota `about/shops`)
- `docs/arquitetura/README.md` (camada e módulo `src/content/`, a tela, a navegação), `docs/escopo.md` (fatia 2
  feita), `docs/legado.md` (dados de 2016 atualizados na 0020: BH fechou, o endereço da loja virtual mudou, o SAC
  saiu), `docs/tarefas/0019-eas-e-publicacao.md` (pausa e plano v2.2, item 1 do paranoico), este arquivo e
  `docs/tarefas/README.md`.

### Testes automatizados
- `src/content/shops.test.ts`: os links literais de cada loja (mapa, telefone, WhatsApp, e-mail) e o site da loja
  virtual; a lista da loja virtual tem só o site; nenhuma loja de Belo Horizonte; um número com 9 ou 12 dígitos
  é recusado.
- `src/__tests__/shops.test.tsx`: Sobre → Lojas (`/about/shops`); a tela mostra a loja virtual, Campinas e São
  Paulo, com os horários montados pelo i18n, e não mostra Belo Horizonte nem o SAC; tocar no telefone de Campinas
  chama `Linking.openURL` com o link de `shopActions`; uma falha do `openURL` mostra o aviso.

### Comandos
1. `git switch -c feat/lojas` (a partir de `feat/eas`).
2. `npx jest <arquivo>`, `npx tsc --noEmit`, `npx eslint <pasta>`, `npm run check`, `git status`.
3. Commit: "Tarefa 0020: lojas".

Nenhum comando gera arquivo. Sem dependência nova.

**Aprovação:** 2026-12-17 — "Aprovado"

## 6. Erros e revisões
Nenhum desvio. Ajustes dentro dos arquivos do plano:
1. Um caso do teste de `phoneDigits` tinha 11 dígitos (válido) e foi trocado por um de 9 e um de 12.
2. O botão "Lojas" do Sobre usa `Link asChild`, que marca o botão com role "link"; o teste de tela o encontra pelo
   texto, só na aba em foco (como já se faz desde a 0017).

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado (v2):
  - novos: `src/content/shops.ts`, `src/content/shops.test.ts`, `src/app/about/shops.tsx`,
    `src/__tests__/shops.test.tsx`;
  - alterados: `src/app/about/index.tsx`, `src/app/about/_layout.tsx`, `src/i18n/pt-BR.ts`,
    `src/testing/render-app.tsx`, `docs/arquitetura/README.md`, `docs/escopo.md`, `docs/legado.md`,
    `docs/tarefas/0019-eas-e-publicacao.md` (pausa e plano v2.2), este arquivo e `docs/tarefas/README.md`.

  Branch `feat/lojas`, a partir de `feat/eas`. Sem dependência nova; nenhum arquivo gerado.
- [x] Testes passando: `npm run check` (typecheck, lint, format:check e Jest) com 31 suítes e 653 testes. Novos:
  10 em `src/content/shops.test.ts` (links literais, telefones recusados) e 3 em `src/__tests__/shops.test.tsx`
  (Sobre → Lojas, o que a tela mostra, o toque e a falha).
- [x] Documentação atualizada: `docs/escopo.md` (fatia 2 da Fase 5 feita) e `docs/legado.md` (dados de 2016
  atualizados)
- [x] `docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado):
  `README.md` (camada `src/content/`, a tela, a navegação)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: nenhuma. Abrir cada link no aparelho
  entra nas conferências da 0019 (plano v2.2).
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0020: lojas"
