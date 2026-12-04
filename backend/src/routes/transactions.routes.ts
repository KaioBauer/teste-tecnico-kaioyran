import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";
import { formatarData, intervaloDoMes } from "../lib/datas";
import { zCentavos, zData, zId, zMes } from "../lib/validacao";
import { categoriaDoUsuario, contaDoUsuario } from "../lib/referencias";
import { lerCsvLancamentos } from "../lib/csv";
import { gerarRecorrenciasDoMes } from "../lib/recorrencias";

export const transactionsRoutes = Router();
transactionsRoutes.use("/transactions", autenticar);

const lancamentoSchema = z.object({
  descricao: z.string({ error: "Informe a descrição" }).trim().min(1, "Informe a descrição").max(200),
  valorCentavos: zCentavos,
  data: zData,
  tipo: z.enum(["RECEITA", "DESPESA"], {
    error: "Tipo deve ser RECEITA ou DESPESA (transferências usam /transfers)",
  }),
  accountId: zId("a conta"),
  categoryId: zId("a categoria"),
});

const filtroSchema = z.object({
  mes: zMes.optional(),
  categoria: z.string().trim().min(1).optional(),
  conta: z.string().trim().min(1).optional(),
});

/** Campos devolvidos em todas as respostas de lançamento. */
export const incluirRelacoes = {
  account: { select: { id: true, nome: true } },
  category: { select: { id: true, nome: true } },
} satisfies Prisma.TransactionInclude;

type LancamentoComRelacoes = Prisma.TransactionGetPayload<{ include: typeof incluirRelacoes }>;

export function formatarLancamento(t: LancamentoComRelacoes) {
  return {
    id: t.id,
    tipo: t.tipo,
    valorCentavos: t.valorCentavos,
    data: formatarData(t.data),
    descricao: t.descricao,
    transferId: t.transferId,
    recurrenceId: t.recurrenceId,
    conta: t.account,
    categoria: t.category,
  };
}

async function buscarLancamento(id: string, userId: string) {
  const lancamento = await prisma.transaction.findFirst({
    where: { id, userId },
    include: incluirRelacoes,
  });
  if (!lancamento) throw new AppError(404, "Lançamento não encontrado");
  return lancamento;
}

function bloquearTransferencia(lancamento: { transferId: string | null }) {
  if (lancamento.transferId) {
    throw new AppError(422, "Este lançamento faz parte de uma transferência. Use /transfers para alterá-la.");
  }
}

transactionsRoutes.get("/transactions", async (req, res) => {
  const filtro = filtroSchema.parse(req.query);

  const where: Prisma.TransactionWhereInput = { userId: req.userId };
  if (filtro.mes) {
    await gerarRecorrenciasDoMes(req.userId, filtro.mes);
    const { inicio, fim } = intervaloDoMes(filtro.mes);
    where.data = { gte: inicio, lt: fim };
  }
  if (filtro.categoria) where.categoryId = filtro.categoria;
  if (filtro.conta) where.accountId = filtro.conta;

  const lancamentos = await prisma.transaction.findMany({
    where,
    include: incluirRelacoes,
    orderBy: [{ data: "desc" }, { criadoEm: "desc" }],
  });
  res.json(lancamentos.map(formatarLancamento));
});

transactionsRoutes.get("/transactions/:id", async (req, res) => {
  res.json(formatarLancamento(await buscarLancamento(req.params.id, req.userId)));
});

transactionsRoutes.post("/transactions", async (req, res) => {
  const dados = lancamentoSchema.parse(req.body);
  await contaDoUsuario(req.userId, dados.accountId);
  await categoriaDoUsuario(req.userId, dados.categoryId, dados.tipo);

  const lancamento = await prisma.transaction.create({
    data: { ...dados, userId: req.userId },
    include: incluirRelacoes,
  });
  res.status(201).json(formatarLancamento(lancamento));
});

transactionsRoutes.put("/transactions/:id", async (req, res) => {
  const atual = await buscarLancamento(req.params.id, req.userId);
  bloquearTransferencia(atual);

  const dados = lancamentoSchema.parse(req.body);
  await contaDoUsuario(req.userId, dados.accountId);
  await categoriaDoUsuario(req.userId, dados.categoryId, dados.tipo);

  const lancamento = await prisma.transaction.update({
    where: { id: atual.id },
    data: dados,
    include: incluirRelacoes,
  });
  res.json(formatarLancamento(lancamento));
});

transactionsRoutes.delete("/transactions/:id", async (req, res) => {
  const atual = await buscarLancamento(req.params.id, req.userId);
  bloquearTransferencia(atual);

  await prisma.transaction.delete({ where: { id: atual.id } });
  res.status(204).end();
});

// ---------- Importação de CSV ----------

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
});

transactionsRoutes.post("/transactions/import", upload.single("arquivo"), async (req, res) => {
  if (!req.file) {
    throw new AppError(400, 'Envie o arquivo CSV no campo "arquivo" (multipart/form-data)');
  }

  const [contas, categorias] = await Promise.all([
    prisma.account.findMany({ where: { userId: req.userId }, select: { id: true, nome: true } }),
    prisma.category.findMany({
      where: { userId: req.userId },
      select: { id: true, nome: true, tipo: true },
    }),
  ]);

  const { validas, rejeitadas } = lerCsvLancamentos(req.file.buffer.toString("utf8"), contas, categorias);

  if (validas.length > 0) {
    await prisma.transaction.createMany({
      data: validas.map((linha) => ({ ...linha, userId: req.userId })),
    });
  }

  res.json({ importadas: validas.length, rejeitadas });
});
