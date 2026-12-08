import type { Lancamento } from "../api/tipos";

/**
 * Item de lista: um lançamento comum, ou uma transferência mostrada numa
 * linha só (a API devolve as duas pernas — saída e entrada — separadas).
 */
export type ItemLista =
  | { tipo: "lancamento"; id: string; data: string; lancamento: Lancamento }
  | {
      tipo: "transferencia";
      id: string;
      data: string;
      transferId: string;
      valorCentavos: number;
      descricao: string;
      origem: string | null;
      destino: string | null;
    };

/** Junta as duas pernas de cada transferência, mantendo a ordem da API. */
export function agruparTransferencias(lancamentos: Lancamento[]): ItemLista[] {
  const itens: ItemLista[] = [];
  const porTransferencia = new Map<string, Extract<ItemLista, { tipo: "transferencia" }>>();

  for (const l of lancamentos) {
    if (!l.transferId) {
      itens.push({ tipo: "lancamento", id: l.id, data: l.data, lancamento: l });
      continue;
    }
    let item = porTransferencia.get(l.transferId);
    if (!item) {
      item = {
        tipo: "transferencia",
        id: l.transferId,
        data: l.data,
        transferId: l.transferId,
        valorCentavos: l.valorCentavos,
        descricao: l.descricao,
        origem: null,
        destino: null,
      };
      porTransferencia.set(l.transferId, item);
      itens.push(item);
    }
    if (l.tipo === "TRANSF_SAIDA") item.origem = l.conta.nome;
    else item.destino = l.conta.nome;
  }

  return itens;
}

/** "Nubank → Carteira" (ou só o lado conhecido, quando a lista está filtrada por conta). */
export function tituloTransferencia(item: { origem: string | null; destino: string | null }) {
  if (item.origem && item.destino) return `${item.origem} → ${item.destino}`;
  if (item.origem) return `Saída de ${item.origem}`;
  return `Entrada em ${item.destino}`;
}

/** Soma das receitas ou despesas (transferências não entram nos totais). */
export function somar(lancamentos: Lancamento[], tipo: "RECEITA" | "DESPESA") {
  return lancamentos.filter((l) => l.tipo === tipo).reduce((total, l) => total + l.valorCentavos, 0);
}
