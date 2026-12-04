/** Tipos das respostas da API (valores sempre em centavos). */

export type Ref = { id: string; nome: string };

export type Conta = Ref & { tipo: "CARTEIRA" | "BANCO" | "CARTAO" };
export type Categoria = Ref & { tipo: "RECEITA" | "DESPESA" };

export type TipoLancamento = "RECEITA" | "DESPESA" | "TRANSF_SAIDA" | "TRANSF_ENTRADA";

export type Lancamento = {
  id: string;
  tipo: TipoLancamento;
  valorCentavos: number;
  data: string;
  descricao: string;
  transferId: string | null;
  recurrenceId: string | null;
  conta: Ref;
  categoria: Ref | null;
};

export type Totais = { receitasCentavos: number; despesasCentavos: number; saldoCentavos: number };

export type Dashboard = Totais & {
  mes: string;
  despesasPorCategoria: { categoryId: string; categoria: string; totalCentavos: number }[];
  mesAnterior: Totais & { mes: string };
  variacaoPercentual: { receitas: number | null; despesas: number | null; saldo: number | null };
};

export type StatusOrcamento = {
  budgetId: string;
  categoryId: string;
  categoria: string;
  gasto: number;
  limite: number;
  percentual: number;
  status: "OK" | "ALERTA_80" | "ESTOURADO";
};

export type Orcamento = { id: string; mes: string; limiteCentavos: number; categoria: Ref };

export type Recorrencia = {
  id: string;
  descricao: string;
  valorCentavos: number;
  tipo: "RECEITA" | "DESPESA";
  diaDoMes: number;
  inicio: string;
  fim: string | null;
  ativo: boolean;
  conta: Ref;
  categoria: Ref;
};

export type ResultadoImportacao = {
  importadas: number;
  rejeitadas: { linha: number; motivo: string }[];
};
