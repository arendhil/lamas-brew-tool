# Fluxo de um campo

Como um valor digitado vira resultado. Vale para todas as calculadoras, exceto o conversor, que usa as mesmas
funções de leitura sem o hook.

```mermaid
sequenceDiagram
  actor U as Usuario
  participant F as QuantityField
  participant H as useQuantityField
  participant R as readQuantity
  participant P as parseDecimal
  participant V as validate
  participant S as Tela
  participant B as Funcao de src/brewing
  participant D as formatDecimal
  U->>F: digita o texto
  F->>H: onChangeText
  H->>R: texto, grandeza, unidade, faixa
  R->>P: texto
  P-->>R: vazio, invalido ou numero
  R->>V: numero na unidade escolhida
  V-->>R: ok, abaixo, acima ou grande demais
  R-->>H: estado e valor na unidade base
  H-->>F: mensagem de erro, se houver
  H-->>S: base ou undefined
  S->>B: valores na unidade base
  B-->>S: resultado sem arredondar
  S->>D: resultado e casas decimais
  D-->>U: texto com virgula decimal
```

Passo a passo:
1. `src/components/quantity-field.tsx`: o hook guarda o texto e a unidade escolhida.
2. `src/components/quantity-input.ts`:
   - `readQuantity` usa `parseDecimal` de `src/i18n/number.ts`, que aceita vírgula ou ponto e não tem
     separador de milhar;
   - depois chama `validate` de `src/brewing/units.ts`, com a faixa do campo na unidade base;
   - por fim converte o número para a unidade base com `convert`.
3. Se o estado não for `ok`, `errorMessage` monta a mensagem: número inválido, grande demais ou fora da
   faixa. A faixa aparece na unidade escolhida. A tela recebe `base` como `undefined` e mostra "—".
4. A tela chama as funções puras de `src/brewing/` só com valores válidos, na unidade base.
5. O resultado é formatado com `formatDecimal`, com vírgula decimal e as casas de cada tela.

## Troca de unidade

```mermaid
flowchart LR
  ok{"Valor atual valido?"}
  ok -- sim --> pin["Guarda o valor exato na base (pinnedBase) e reescreve o texto na nova unidade"]
  ok -- nao --> keep["So troca a unidade; o texto e relido nela"]
```

O valor exato fica guardado (`pinnedBase`). Assim, trocar de unidade e voltar não acumula erro de
arredondamento. Quando o usuário edita o texto, o valor guardado é descartado.
