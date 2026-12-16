# Publicação

Roteiro de cada lançamento. Os comandos `eas` são rodados pelo usuário, no terminal dele e com o login dele; o
agente não roda `eas` nem responde a perguntas sobre credenciais. As credenciais de build ficam no EAS, nunca no
git. A 0021 completa este roteiro com a ficha da loja e o envio.

- **App:** `com.ilexgames.LamasBrewTool`, conta da Ilex Games, marca Lamas Brew Shop. O identificador não muda.
- **Versão:** `version` no `app.json` (a que a pessoa vê). O `versionCode` do Android fica no EAS
  (`appVersionSource: "remote"`) e sobe sozinho a cada build `production`.
- **Perfis (`eas.json`):** `preview` gera um APK para instalar direto; `production` gera o AAB da Play. O EAS só
  builda o que está commitado (`requireCommit`).

## Primeira vez (tarefa [0019](tarefas/0019-eas-e-publicacao.md))
1. Entrar na conta Expo: `eas login`.
2. Ligar o projeto: `eas init`. Ele grava `extra.eas.projectId` (e talvez `owner`) no `app.json`; esse diff vai
   para um commit.
3. No Play Console (Pacotes de apps), anotar o **maior `versionCode` já enviado** do app de 2016 (pode não ser 123:
   o Cordova às vezes gerava números como 1232). Fixar esse número no EAS:
   `eas build:version:set -p android`. O primeiro `production` sai com o número seguinte.
4. No aparelho de teste, **desinstalar o app de 2016**: o APK de teste tem outra assinatura e não instala por
   cima.
5. Gerar o APK de teste: `eas build -p android --profile preview`. Na primeira vez, o EAS pergunta se gera uma
   chave: a chave gerada é a **chave de upload** do app, a mesma para os dois perfis, e fica só no EAS.
6. Instalar o APK pelo link do EAS e conferir: abas, notificação com o som próprio, alarme exato, toque na
   notificação com o app fechado e as permissões do app (Configurações > Apps > Lamas Brew Tool > Permissões).

## Envio à Play (a completar na tarefa 0021)
- Inscrever o app na Assinatura de apps do Google Play com a chave antiga (feito só pelo usuário, fora deste
  repositório) e pedir a troca da chave de upload pela do EAS. Decidir se a chave de assinatura também é trocada.
- Ficha da loja, política de privacidade, "Segurança dos dados" e a declaração do alarme exato.
- `eas build -p android --profile production` e o envio do AAB.
