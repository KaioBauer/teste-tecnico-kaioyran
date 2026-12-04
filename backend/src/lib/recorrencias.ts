import { prisma } from "./prisma";

type Recorrencia = {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string;
  tipo: "RECEITA" | "DESPESA";
  valorCentavos: number;
  descricao: string;
  diaDoMes: number;
  inicio: string;
  fim: string | null;
  ativo: boolean;
};

/**
 * Lançamentos que as recorrências devem gerar no mês "YYYY-MM": só as ativas e
 * cujo período (inicio..fim) inclui o mês. Função pura (sem banco).
 */
export function lancamentosDoMes(recorrencias: Recorrencia[], mes: string) {
  const [ano, numero] = mes.split("-").map(Number);
  return recorrencias
    .filter((r) => r.ativo && r.inicio <= mes && (r.fim === null || r.fim >= mes))
    .map((r) => ({
      userId: r.userId,
      accountId: r.accountId,
      categoryId: r.categoryId,
      tipo: r.tipo,
      valorCentavos: r.valorCentavos,
      descricao: r.descricao,
      data: new Date(Date.UTC(ano, numero - 1, r.diaDoMes)),
      recurrenceId: r.id,
    }));
}

/**
 * Geração "preguiçosa": cria os lançamentos das recorrências do usuário para o
 * mês, se ainda não existirem. É idempotente: o unique (recurrenceId, data) +
 * skipDuplicates garante que consultar o mesmo mês de novo não duplica nada.
 */
export async function gerarRecorrenciasDoMes(userId: string, mes: string): Promise<number> {
  const recorrencias = await prisma.recurrence.findMany({
    where: { userId, ativo: true, inicio: { lte: mes }, OR: [{ fim: null }, { fim: { gte: mes } }] },
  });
  const dados = lancamentosDoMes(recorrencias, mes);
  if (dados.length === 0) return 0;

  const { count } = await prisma.transaction.createMany({ data: dados, skipDuplicates: true });
  return count;
}
