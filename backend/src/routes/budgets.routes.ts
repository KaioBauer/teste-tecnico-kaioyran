import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";
import { violouUnique } from "../lib/prismaErros";
import { intervaloDoMes } from "../lib/datas";
import { zCentavos, zId, zMes, zQueryMes } from "../lib/validacao";
import { categoriaDoUsuario } from "../lib/referencias";
import { situacaoOrcamento } from "../lib/orcamento";
import { gerarRecorrenciasDoMes } from "../lib/recorrencias";

export const budgetsRoutes = Router();
budgetsRoutes.use("/budgets", autenticar);

const orcamentoSchema = z.object({
  categoryId: zId("a categoria"),
  mes: zMes,
  limiteCentavos: zCentavos,
});

const campos = {
  id: true,
  mes: true,
  limiteCentavos: true,
  category: { select: { id: true, nome: true } },
} as const;

type Orcamento = {
  id: string;
  mes: string;
  limiteCentavos: number;
  category: { id: string; nome: string };
};

const formatar = (o: Orcamento) => ({
  id: o.id,
  mes: o.mes,
  limiteCentavos: o.limiteCentavos,
  categoria: o.category,
});

const JA_EXISTE = "Já existe um orçamento para essa categoria nesse mês";

async function buscarOrcamento(id: string, userId: string) {
  const orcamento = await prisma.budget.findFirst({ where: { id, userId }, select: campos });
  if (!orcamento) throw new AppError(404, "Orçamento não encontrado");
  return orcamento;
}

/**
 * Situação dos orçamentos do mês:
 * [{ budgetId, categoryId, categoria, gasto, limite, percentual, status: OK | ALERTA_80 | ESTOURADO }]
 * gasto e limite em centavos; ordenado do mais crítico para o menos.
 */
budgetsRoutes.get("/budgets/status", async (req, res) => {
  const { mes } = zQueryMes.parse(req.query);
  const { inicio, fim } = intervaloDoMes(mes);
  await gerarRecorrenciasDoMes(req.userId, mes);

  const orcamentos = await prisma.budget.findMany({ where: { userId: req.userId, mes }, select: campos });

  const gastos = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId: req.userId,
      tipo: "DESPESA",
      data: { gte: inicio, lt: fim },
      categoryId: { in: orcamentos.map((o) => o.category.id) },
    },
    _sum: { valorCentavos: true },
  });
  const gastoPorCategoria = new Map(gastos.map((g) => [g.categoryId, g._sum.valorCentavos ?? 0]));

  const status = orcamentos
    .map((o) => {
      const gasto = gastoPorCategoria.get(o.category.id) ?? 0;
      return {
        budgetId: o.id,
        categoryId: o.category.id,
        categoria: o.category.nome,
        gasto,
        limite: o.limiteCentavos,
        ...situacaoOrcamento(gasto, o.limiteCentavos),
      };
    })
    .sort((a, b) => b.percentual - a.percentual);

  res.json(status);
});

budgetsRoutes.get("/budgets", async (req, res) => {
  const { mes } = z.object({ mes: zMes.optional() }).parse(req.query);
  const orcamentos = await prisma.budget.findMany({
    where: { userId: req.userId, ...(mes ? { mes } : {}) },
    select: campos,
    orderBy: [{ mes: "desc" }, { category: { nome: "asc" } }],
  });
  res.json(orcamentos.map(formatar));
});

budgetsRoutes.post("/budgets", async (req, res) => {
  const dados = orcamentoSchema.parse(req.body);
  await categoriaDoUsuario(req.userId, dados.categoryId, "DESPESA");
  try {
    const orcamento = await prisma.budget.create({
      data: { ...dados, userId: req.userId },
      select: campos,
    });
    res.status(201).json(formatar(orcamento));
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, JA_EXISTE);
    throw err;
  }
});

budgetsRoutes.put("/budgets/:id", async (req, res) => {
  const { id } = await buscarOrcamento(req.params.id, req.userId);
  const dados = orcamentoSchema.parse(req.body);
  await categoriaDoUsuario(req.userId, dados.categoryId, "DESPESA");
  try {
    const orcamento = await prisma.budget.update({ where: { id }, data: dados, select: campos });
    res.json(formatar(orcamento));
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, JA_EXISTE);
    throw err;
  }
});

budgetsRoutes.delete("/budgets/:id", async (req, res) => {
  const { id } = await buscarOrcamento(req.params.id, req.userId);
  await prisma.budget.delete({ where: { id } });
  res.status(204).end();
});
