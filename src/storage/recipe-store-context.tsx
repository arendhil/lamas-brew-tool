// Acesso das telas ao banco de receitas (tarefa 0016). O provider recebe a função que abre o banco: no app,
// `openDatabase` (expo-database.ts); nos testes, o banco em memória. Este arquivo não importa nenhum dos
// dois, então nada de banco entra nas telas fora da pilha de receitas. Desde a tarefa 0017 (plano v2.1), o
// mesmo banco aberto também dá o store da brassagem ativa.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { createActiveBrewStore, type ActiveBrewStore } from "./active-brew";
import { NewerDatabaseError, type Database } from "./database";
import { createRecipeStore, type RecipeStore } from "./recipes";

export type RecipeStoreState =
  | { readonly status: "loading" }
  | {
      readonly status: "ready";
      readonly store: RecipeStore;
      readonly brews: ActiveBrewStore;
    }
  | { readonly status: "error"; readonly newer: boolean };

type ContextValue = {
  readonly state: RecipeStoreState;
  readonly retry: () => void;
};

const RecipeStoreContext = createContext<ContextValue | undefined>(undefined);

type RecipeStoreProviderProps = {
  open: () => Promise<Database>;
  children: ReactNode;
};

export function RecipeStoreProvider({
  open,
  children,
}: RecipeStoreProviderProps) {
  const [state, setState] = useState<RecipeStoreState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    open().then(
      (db) => {
        if (active) {
          setState({
            status: "ready",
            store: createRecipeStore(db),
            brews: createActiveBrewStore(db),
          });
        }
      },
      (error: unknown) => {
        if (active) {
          setState({
            status: "error",
            newer: error instanceof NewerDatabaseError,
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [open, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }, []);

  return (
    <RecipeStoreContext.Provider value={{ state, retry }}>
      {children}
    </RecipeStoreContext.Provider>
  );
}

/** Estado da abertura do banco e "tentar de novo" (para quem mostra carregando ou erro). */
export function useRecipeStoreState(): ContextValue {
  const value = useContext(RecipeStoreContext);
  if (value === undefined) {
    throw new Error("useRecipeStoreState fora do RecipeStoreProvider");
  }
  return value;
}

/** O store pronto. Só nas telas de receita, que só são mostradas depois que o banco abriu. */
export function useRecipeStore(): RecipeStore {
  const { state } = useRecipeStoreState();
  if (state.status !== "ready") {
    throw new Error("useRecipeStore antes de o banco abrir");
  }
  return state.store;
}

/** O store da brassagem ativa (tarefa 0017), do mesmo banco das receitas. */
export function useActiveBrewStore(): ActiveBrewStore {
  const { state } = useRecipeStoreState();
  if (state.status !== "ready") {
    throw new Error("useActiveBrewStore antes de o banco abrir");
  }
  return state.brews;
}
