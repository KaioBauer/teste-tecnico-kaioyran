import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Categoria, Conta } from "../api/tipos";

/** Carrega as contas e categorias do usuário (usadas em selects e filtros). */
export function useCadastros() {
  const [contas, setContas] = useState<Conta[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    const controle = new AbortController();
    Promise.all([
      api.get<Conta[]>("/accounts", { signal: controle.signal }),
      api.get<Categoria[]>("/categories", { signal: controle.signal }),
    ])
      .then(([c, cat]) => {
        setContas(c.data);
        setCategorias(cat.data);
        setCarregado(true);
      })
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      });
    return () => controle.abort();
  }, []);

  return { contas, categorias, carregado, erro };
}
