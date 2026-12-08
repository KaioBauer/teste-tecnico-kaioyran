import { useState } from "react";
import { api } from "../api/client";
import type { Recorrencia } from "../api/tipos";
import { formatarCentavos } from "../lib/dinheiro";
import { nomeDoMes } from "../lib/datas";
import { Avatar } from "./Avatar";
import { Erro } from "./Erro";
import { Icone } from "./Icone";
import { Confirmacao } from "./Modal";
import "./LinhaLancamento.css";

type Props = {
  lista: Recorrencia[];
  onAlterada: (mensagem: string) => void;
};

/** Lançamentos recorrentes do usuário, com opção de pausar/retomar e excluir. */
export function ListaRecorrencias({ lista, onAlterada }: Props) {
  const [erro, setErro] = useState<unknown>(null);
  const [excluindo, setExcluindo] = useState<Recorrencia | null>(null);

  async function alternar(r: Recorrencia) {
    setErro(null);
    try {
      await api.patch(`/recurrences/${r.id}`, { ativo: !r.ativo });
      onAlterada(r.ativo ? "Recorrência pausada" : "Recorrência retomada");
    } catch (e) {
      setErro(e);
    }
  }

  async function excluir(r: Recorrencia) {
    await api.delete(`/recurrences/${r.id}`);
    setExcluindo(null);
    onAlterada("Recorrência excluída");
  }

  return (
    <section className="painel">
      <div className="painel-topo">
        <h2>Lançamentos recorrentes</h2>
        <span className="muted">Gerados automaticamente todo mês</span>
      </div>
      <Erro erro={erro} />

      {lista.length === 0 ? (
        <p className="vazio">
          Nenhuma recorrência. Ao criar um lançamento, ligue “Repetir todo mês” para ele se repetir sozinho.
        </p>
      ) : (
        <div className="lista-lancamentos">
          {lista.map((r) => (
            <div key={r.id} className={`linha-lancamento${r.ativo ? "" : " inativa"}`}>
              <Avatar nome={r.categoria.nome} />
              <div className="linha-texto">
                <div className="linha-titulo">
                  {r.descricao}
                  {!r.ativo && <span className="badge">Pausada</span>}
                </div>
                <small>
                  Todo dia {r.diaDoMes} · {r.categoria.nome} · {r.conta.nome} · desde {nomeDoMes(r.inicio)}
                  {r.fim && ` até ${nomeDoMes(r.fim)}`}
                </small>
              </div>
              <div className="linha-valor">
                <strong className={`numero ${r.tipo === "RECEITA" ? "valor-receita" : "valor-despesa"}`}>
                  {r.tipo === "RECEITA" ? "+ " : "− "}
                  {formatarCentavos(r.valorCentavos)}
                </strong>
              </div>
              <div className="linha-acoes">
                <button
                  className="btn-icone"
                  title={r.ativo ? "Pausar" : "Retomar"}
                  aria-label={`${r.ativo ? "Pausar" : "Retomar"} ${r.descricao}`}
                  onClick={() => alternar(r)}
                >
                  <Icone nome={r.ativo ? "pausa" : "play"} tamanho={16} />
                </button>
                <button
                  className="btn-icone perigo"
                  title="Excluir"
                  aria-label={`Excluir ${r.descricao}`}
                  onClick={() => setExcluindo(r)}
                >
                  <Icone nome="lixeira" tamanho={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="muted" style={{ marginTop: 12, fontSize: 12 }}>
        Pausar ou excluir não apaga os lançamentos já gerados; só para de gerar os próximos meses.
      </p>

      {excluindo && (
        <Confirmacao
          titulo={`Excluir a recorrência “${excluindo.descricao}”?`}
          mensagem="Os lançamentos já gerados continuam na lista."
          onConfirmar={() => excluir(excluindo)}
          onFechar={() => setExcluindo(null)}
        />
      )}
    </section>
  );
}
