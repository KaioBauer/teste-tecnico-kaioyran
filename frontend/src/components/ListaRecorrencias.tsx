import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Recorrencia } from "../api/tipos";
import { formatarCentavos } from "../lib/dinheiro";
import { nomeDoMes } from "../lib/datas";
import { Erro } from "./Erro";

type Props = {
  /** Muda quando a tela de lançamentos salva algo (para recarregar a lista). */
  versao: number;
  onAlterada: () => void;
};

/** Lançamentos recorrentes do usuário, com opção de desativar/reativar e excluir. */
export function ListaRecorrencias({ versao, onAlterada }: Props) {
  const [lista, setLista] = useState<Recorrencia[]>([]);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    const controle = new AbortController();
    api
      .get<Recorrencia[]>("/recurrences", { signal: controle.signal })
      .then(({ data }) => setLista(data))
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      });
    return () => controle.abort();
  }, [versao]);

  async function alternar(r: Recorrencia) {
    setErro(null);
    try {
      const { data } = await api.patch<Recorrencia>(`/recurrences/${r.id}`, { ativo: !r.ativo });
      setLista((anterior) => anterior.map((item) => (item.id === r.id ? data : item)));
      onAlterada();
    } catch (e) {
      setErro(e);
    }
  }

  async function excluir(r: Recorrencia) {
    const pergunta = `Excluir a recorrência "${r.descricao}"? Os lançamentos já gerados continuam na lista.`;
    if (!window.confirm(pergunta)) return;
    setErro(null);
    try {
      await api.delete(`/recurrences/${r.id}`);
      onAlterada();
    } catch (e) {
      setErro(e);
    }
  }

  if (lista.length === 0 && !erro) return null;

  return (
    <div className="painel" style={{ marginTop: 20 }}>
      <h2>Lançamentos recorrentes</h2>
      <Erro erro={erro} />
      <table className="tabela">
        <thead>
          <tr>
            <th>Descrição</th>
            <th>Quando</th>
            <th>Conta</th>
            <th className="numero">Valor</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((r) => (
            <tr key={r.id} className={r.ativo ? "" : "inativo"}>
              <td>
                {r.descricao} <span className="etiqueta">{r.categoria.nome}</span>
              </td>
              <td>
                Todo dia {r.diaDoMes}, desde {nomeDoMes(r.inicio)}
                {r.fim && ` até ${nomeDoMes(r.fim)}`}
                {!r.ativo && " · desativada"}
              </td>
              <td>{r.conta.nome}</td>
              <td className={`numero ${r.tipo === "RECEITA" ? "valor-receita" : "valor-despesa"}`}>
                {formatarCentavos(r.valorCentavos)}
              </td>
              <td>
                <button className="btn-link" onClick={() => alternar(r)}>
                  {r.ativo ? "Desativar" : "Reativar"}
                </button>
                <button className="btn-link perigo" onClick={() => excluir(r)}>
                  Excluir
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Desativar ou excluir não apaga os lançamentos já gerados; só para de gerar os próximos meses.
      </p>
    </div>
  );
}
