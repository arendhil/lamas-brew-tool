import { useCallback, useRef, useState } from "react";

/**
 * Lista de linhas que crescem e encolhem (tarefas 0011 e 0016). Ids de um contador, nunca o índice:
 * remover uma linha do meio não mistura os campos das outras. Cada linha devolve o seu valor por
 * `onChange(id, valor)`, ou `undefined` se algum campo dela está inválido.
 *
 * `initialCount` linhas começam com ids 0…initialCount − 1 (o editor usa o id para achar o item inicial).
 * O valor de cada linha precisa ser estável entre renderizações (primitivo ou memoizado): a comparação é
 * por identidade.
 */
export function useItemList<T>(initialCount: number, max: number) {
  const nextId = useRef(initialCount);
  const [ids, setIds] = useState<readonly number[]>(() =>
    Array.from({ length: initialCount }, (_, index) => index),
  );
  const [items, setItems] = useState<ReadonlyMap<number, T | undefined>>(
    () => new Map(),
  );

  const onChange = useCallback((id: number, value: T | undefined) => {
    setItems((current) => {
      if (current.has(id) && current.get(id) === value) return current;
      return new Map(current).set(id, value);
    });
  }, []);
  const remove = useCallback((id: number) => {
    setIds((current) => current.filter((other) => other !== id));
    setItems((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  }, []);
  const add = useCallback(() => {
    const id = nextId.current;
    nextId.current += 1;
    setIds((current) => (current.length < max ? [...current, id] : current));
  }, [max]);

  const list = ids.map((id) => items.get(id));
  // Todas as linhas completas; uma linha que ainda não informou o valor conta como incompleta.
  const values = list.every((value) => value !== undefined)
    ? (list as T[])
    : undefined;

  return { ids, add, remove, onChange, values, canAdd: ids.length < max };
}
