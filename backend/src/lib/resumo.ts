type Lancamento = {
  tipo: string;
  valorCentavos: number;
  categoryId: string | null;
};

export type ResumoMes = {
  receitasCentavos: number;
  despesasCentavos: number;
  saldoCentavos: number;
  /** categoryId → total de despesas */
  despesasPorCategoria: Map<string, number>;
};

/**
 * Totais do mês. Transferências (TRANSF_SAIDA/TRANSF_ENTRADA) só movem dinheiro
 * entre contas: NÃO contam como receita nem como despesa.
 */
export function resumirMes(lancamentos: Lancamento[]): ResumoMes {
  let receitasCentavos = 0;
  let despesasCentavos = 0;
  const despesasPorCategoria = new Map<string, number>();

  for (const l of lancamentos) {
    if (l.tipo === "RECEITA") {
      receitasCentavos += l.valorCentavos;
    } else if (l.tipo === "DESPESA") {
      despesasCentavos += l.valorCentavos;
      if (l.categoryId) {
        despesasPorCategoria.set(l.categoryId, (despesasPorCategoria.get(l.categoryId) ?? 0) + l.valorCentavos);
      }
    }
  }

  return {
    receitasCentavos,
    despesasCentavos,
    saldoCentavos: receitasCentavos - despesasCentavos,
    despesasPorCategoria,
  };
}

/** Variação percentual (1 casa) entre dois valores; null se o anterior for zero. */
export function variacaoPercentual(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return Math.round(((atual - anterior) * 1000) / Math.abs(anterior)) / 10;
}
