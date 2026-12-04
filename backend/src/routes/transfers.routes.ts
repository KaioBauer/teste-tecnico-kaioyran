import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";
import { zCentavos, zData, zId } from "../lib/validacao";
import { contaDoUsuario } from "../lib/referencias";
import { formatarLancamento, incluirRelacoes } from "./transactions.routes";

export const transfersRoutes = Router();
transfersRoutes.use("/transfers", autenticar);

const transferenciaSchema = z.object({
  contaOrigemId: zId("a conta de origem"),
  contaDestinoId: zId("a conta de destino"),
  valorCentavos: zCentavos,
  data: zData,
  descricao: z.string().trim().max(200).optional(),
});

/**
 * Transferência = dois lançamentos vinculados pelo mesmo transferId:
 * TRANSF_SAIDA na origem e TRANSF_ENTRADA no destino, sem categoria.
 * Não conta como receita nem despesa.
 */
transfersRoutes.post("/transfers", async (req, res) => {
  const dados = transferenciaSchema.parse(req.body);

  if (dados.contaOrigemId === dados.contaDestinoId) {
    throw new AppError(422, "A conta de origem e a de destino devem ser diferentes");
  }

  const origem = await contaDoUsuario(req.userId, dados.contaOrigemId, "contaOrigemId");
  const destino = await contaDoUsuario(req.userId, dados.contaDestinoId, "contaDestinoId");

  const transferId = randomUUID();
  const comum = {
    userId: req.userId,
    valorCentavos: dados.valorCentavos,
    data: dados.data,
    transferId,
    categoryId: null,
  };

  // As duas pernas são gravadas juntas: ou as duas, ou nenhuma
  const [saida, entrada] = await prisma.$transaction([
    prisma.transaction.create({
      data: {
        ...comum,
        tipo: "TRANSF_SAIDA",
        accountId: origem.id,
        descricao: dados.descricao || `Transferência para ${destino.nome}`,
      },
      include: incluirRelacoes,
    }),
    prisma.transaction.create({
      data: {
        ...comum,
        tipo: "TRANSF_ENTRADA",
        accountId: destino.id,
        descricao: dados.descricao || `Transferência de ${origem.nome}`,
      },
      include: incluirRelacoes,
    }),
  ]);

  res.status(201).json({
    transferId,
    saida: formatarLancamento(saida),
    entrada: formatarLancamento(entrada),
  });
});

/** Remove as duas pernas da transferência. */
transfersRoutes.delete("/transfers/:id", async (req, res) => {
  const { count } = await prisma.transaction.deleteMany({
    where: { transferId: req.params.id, userId: req.userId },
  });
  if (count === 0) throw new AppError(404, "Transferência não encontrada");
  res.status(204).end();
});
