import { Router } from "express";
import { prisma } from "../lib/prisma";
import { autenticar } from "../middlewares/autenticar";
import { intervaloDoMes, mesAnterior } from "../lib/datas";
import { zQueryMes } from "../lib/validacao";
import { resumirMes, variacaoPercentual } from "../lib/resumo";
import { gerarRecorrenciasDoMes } from "../lib/recorrencias";

export const dashboardRoutes = Router();
dashboardRoutes.use("/dashboard", autenticar);

/**
 * GET /dashboard?mes=YYYY-MM (padrão: mês atual)
 * Totais de receitas, despesas e saldo do mês (em centavos), despesas por
 * categoria e o comparativo com o mês anterior. Transferências não entram.
 */
dashboardRoutes.get("/dashboard", async (req, res) => {
  const { mes } = zQueryMes.parse(req.query);
  const anterior = mesAnterior(mes);
  await gerarRecorrenciasDoMes(req.userId, anterior);
  await gerarRecorrenciasDoMes(req.userId, mes);

  const { inicio, fim } = intervaloDoMes(mes);
  const inicioAnterior = intervaloDoMes(anterior).inicio;

  const lancamentos = await prisma.transaction.findMany({
    where: {
      userId: req.userId,
      tipo: { in: ["RECEITA", "DESPESA"] },
      data: { gte: inicioAnterior, lt: fim },
    },
    select: { tipo: true, valorCentavos: true, categoryId: true, data: true },
  });

  const doMes = resumirMes(lancamentos.filter((l) => l.data >= inicio));
  const doAnterior = resumirMes(lancamentos.filter((l) => l.data < inicio));

  const categorias = await prisma.category.findMany({
    where: { userId: req.userId, id: { in: [...doMes.despesasPorCategoria.keys()] } },
    select: { id: true, nome: true },
  });
  const nomePorId = new Map(categorias.map((c) => [c.id, c.nome]));

  const despesasPorCategoria = [...doMes.despesasPorCategoria.entries()]
    .map(([categoryId, totalCentavos]) => ({
      categoryId,
      categoria: nomePorId.get(categoryId) ?? "Sem categoria",
      totalCentavos,
    }))
    .sort((a, b) => b.totalCentavos - a.totalCentavos);

  res.json({
    mes,
    receitasCentavos: doMes.receitasCentavos,
    despesasCentavos: doMes.despesasCentavos,
    saldoCentavos: doMes.saldoCentavos,
    despesasPorCategoria,
    mesAnterior: {
      mes: anterior,
      receitasCentavos: doAnterior.receitasCentavos,
      despesasCentavos: doAnterior.despesasCentavos,
      saldoCentavos: doAnterior.saldoCentavos,
    },
    variacaoPercentual: {
      receitas: variacaoPercentual(doMes.receitasCentavos, doAnterior.receitasCentavos),
      despesas: variacaoPercentual(doMes.despesasCentavos, doAnterior.despesasCentavos),
      saldo: variacaoPercentual(doMes.saldoCentavos, doAnterior.saldoCentavos),
    },
  });
});
