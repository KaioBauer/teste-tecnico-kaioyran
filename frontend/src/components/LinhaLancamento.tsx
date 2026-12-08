import type { ReactNode } from "react";
import { formatarCentavos } from "../lib/dinheiro";
import { formatarData } from "../lib/datas";
import { tituloTransferencia, type ItemLista } from "../lib/lancamentos";
import { Avatar } from "./Avatar";
import { Icone } from "./Icone";
import "./LinhaLancamento.css";

type Props = { item: ItemLista; mostrarData?: boolean; acoes?: ReactNode };

/** Linha de lançamento: avatar, descrição, "Categoria · Conta" e o valor com sinal. */
export function LinhaLancamento({ item, mostrarData, acoes }: Props) {
  if (item.tipo === "transferencia") {
    const descricaoPropria = /^Transferência (para|de) /.test(item.descricao) ? null : item.descricao;
    return (
      <div className="linha-lancamento">
        <Avatar nome="T" conteudo={<Icone nome="lancamentos" tamanho={16} />} />
        <div className="linha-texto">
          <div className="linha-titulo">
            {tituloTransferencia(item)}
            {!mostrarData && <span className="badge badge-contorno">Transferência</span>}
          </div>
          <small>{mostrarData ? "Transferência" : (descricaoPropria ?? "Entre suas contas")}</small>
        </div>
        <div className="linha-valor">
          <strong className="numero valor-neutro">{formatarCentavos(item.valorCentavos)}</strong>
          {mostrarData && <small>{formatarData(item.data)}</small>}
        </div>
        {acoes && <div className="linha-acoes">{acoes}</div>}
      </div>
    );
  }

  const l = item.lancamento;
  const receita = l.tipo === "RECEITA";
  return (
    <div className="linha-lancamento">
      <Avatar nome={l.categoria?.nome ?? l.descricao} />
      <div className="linha-texto">
        <div className="linha-titulo">
          {l.descricao}
          {l.recurrenceId && (
            <span className="badge badge-contorno">
              <Icone nome="repetir" tamanho={11} />
              Recorrente
            </span>
          )}
        </div>
        <small>
          {l.categoria?.nome ?? "Sem categoria"} · {l.conta.nome}
        </small>
      </div>
      <div className="linha-valor">
        <strong className={`numero ${receita ? "valor-receita" : "valor-despesa"}`}>
          {receita ? "+ " : "− "}
          {formatarCentavos(l.valorCentavos)}
        </strong>
        {mostrarData && <small>{formatarData(l.data)}</small>}
      </div>
      {acoes && <div className="linha-acoes">{acoes}</div>}
    </div>
  );
}
