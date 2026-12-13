# Lamas Brew Tool

Calculadora cervejeira para Android e iOS, feita com Expo (React Native) e TypeScript. É a reconstrução
de um app de 2016, feito em PhoneGap e retirado das lojas por incompatibilidade com as APIs atuais.

**Situação:** Fase 1 (calculadoras). O app ainda não está publicado nas lojas. Fases e decisões em
aberto: [`docs/escopo.md`](docs/escopo.md).

## Pré-requisitos

- Node.js (versão usada no desenvolvimento em 2026-12: Node 26.12, com o npm que vem junto). Confira os
  requisitos do Expo SDK 58 se usar outra versão.
- App **Expo Go** no celular, para testar sem build nativo (ver [Testar no celular](#testar-no-celular)).
- Opcional: Android Studio com um emulador. Simulador de iOS só existe no macOS (Xcode).

## Testar no celular

Hoje o caminho é o **Expo Go**. Quando houver builds de desenvolvimento pelo EAS, eles entram aqui.

1. Instale o Expo Go no celular (Play Store ou App Store). Ele precisa ser compatível com o SDK do
   projeto (ver [Stack e versões](#stack-e-versões)). No Android, versões anteriores do Expo Go podem
   ser instaladas pela página do Expo; no iOS, não.
2. Na pasta do projeto, instale as dependências (na primeira vez e sempre que o `package-lock.json`
   mudar):

   ```sh
   npm ci
   ```

3. Ainda na pasta do projeto, depois do `npm ci`, inicie o servidor de desenvolvimento:

   ```sh
   npx expo start
   ```

   `npm start` faz o mesmo e é o recomendado, porque usa sempre o Expo instalado no projeto. Fora da
   pasta, ou antes do `npm ci`, o `npx` baixaria o Expo mais recente, que pode ser de outro SDK.
4. Leia o QR code que aparece no terminal: no Android, pelo próprio Expo Go; no iOS, pela câmera.

Dicas:

- Celular e computador precisam estar na mesma rede Wi-Fi. Use uma rede confiável: qualquer aparelho
  da rede consegue baixar o app em desenvolvimento. No firewall do Windows, libere só redes privadas.
- Fora da mesma rede, `npx expo start --tunnel`. Atenção: na primeira vez ele instala um pacote de
  túnel, e o app fica acessível numa URL pública enquanto o servidor roda. Se ele alterar o
  `package.json` ou o `package-lock.json`, essas mudanças não vão para o commit.
- Se algo ficar preso no cache: `npx expo start --clear`.
- No terminal, `r` recarrega o app (o próprio terminal lista os outros atalhos). No celular, sacudir o
  aparelho abre o menu de desenvolvimento.

## Comandos

Scripts (`npm run <script>`). `npm start` é o mesmo que `npx expo start`:

| Script | O que faz |
|---|---|
| `start` | Inicia o servidor de desenvolvimento (Expo Go, emulador ou simulador). |
| `android` | Inicia e abre no Android. Precisa de emulador aberto ou aparelho conectado. |
| `ios` | Inicia e abre no simulador de iOS. **Só no macOS.** |
| `typecheck` | Verifica os tipos com o TypeScript (`tsc --noEmit`). |
| `lint` | Roda o ESLint (`expo lint`). |
| `format` | Formata o código com o Prettier. **Altera arquivos.** |
| `format:check` | Só confere a formatação, sem alterar nada. |
| `test` | Roda os testes com o Jest. |
| `check` | Roda `typecheck`, `lint`, `format:check` e `test`, nessa ordem. |

Testes e qualidade:

- Rode `npm run check` antes de todo commit.
- Durante o desenvolvimento: `npx jest --watch`.
- Os testes ficam ao lado do código (`*.test.ts`) ou em `src/__tests__/`. A lógica cervejeira
  (`src/brewing/`) tem cobertura obrigatória.

## Build para as lojas

Ainda não configurado. Será feito com EAS (Expo Application Services); ver
[`docs/escopo.md`](docs/escopo.md). As credenciais de build ficam no EAS, nunca no git.

## Stack e versões

- Expo SDK 58 (React Native 0.88, React 19.3, expo-router 58)
- TypeScript 6.0 (modo strict)
- Jest 30 com `jest-expo` e Testing Library; ESLint 9 e Prettier 3

A fonte da verdade das versões é o [`package.json`](package.json) (e o `package-lock.json`). Instale
dependências com `npx expo install <pacote>`, que escolhe a versão compatível com o SDK; usar
`npm install` direto pode causar conflitos de peer dependency (`ERESOLVE`).

## Estrutura

- `src/app/`: só rotas do expo-router (cada arquivo é uma tela).
- `src/brewing/`: lógica cervejeira pura, sem React nem Expo (o lint impede esses imports).
- `src/components/`: campos e componentes reutilizáveis entre as telas.
- `src/i18n/`: textos da interface (pt-BR).
- `src/theme.ts`: cores e espaçamentos.

## Documentação e convenções

- [`CLAUDE.md`](CLAUDE.md): regras do projeto, fluxo de decisão e convenções. Em caso de divergência
  com este README, vale o `CLAUDE.md`.
- [`docs/tarefas/`](docs/tarefas/README.md): uma tarefa por arquivo, com decisões e planos.
- [`docs/backlog.md`](docs/backlog.md): itens deixados para o futuro.
- [`docs/legado.md`](docs/legado.md): inventário do app antigo (telas, fórmulas e bugs conhecidos).
- [`docs/arquitetura/`](docs/arquitetura/README.md): módulos, modelo de domínio e fluxo de um campo, com
  diagramas. O GitHub desenha os diagramas Mermaid; no VS Code, o preview precisa de uma extensão de Mermaid.
