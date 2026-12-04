import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";
import { zCentavos, zId, zMes } from "../lib/validacao";
import { categoriaDoUsuario, contaDoUsuario } from "../lib/referencias";

export const recurrencesRoutes = Router();
recurrencesRoutes.use("/recurrences", autenticar);

const recorrenciaSchema = z
  .object({
    descricao: z.string({ error: "Informe a descrição" }).trim().min(1, "Informe a descrição").max(200),
    valorCentavos: zCentavos,
    tipo: z.enum(["RECEITA", "DESPESA"], { error: "Tipo deve ser RECEITA ou DESPESA" }),
    accountId: zId("a conta"),
    categoryId: zId("a categoria"),
    diaDoMes: z
      .number({ error: "Informe o dia do mês" })
      .int("Dia do mês deve ser um número inteiro")
      .min(1, "Dia do mês deve ser entre 1 e 28")
      .max(28, "Dia do mês deve ser entre 1 e 28"),
    inicio: zMes,
    fim: zMes.nullish().transform((f) => f ?? null),
    ativo: z.boolean().optional(),
  })
  .refine((r) => r.fim === null || r.fim >= r.inicio, {
    path: ["fim"],
    message: "O fim deve ser igual ou depois do início",
  });

const campos = {
  id: true,
  descricao: true,
  valorCentavos: true,
  tipo: true,
  diaDoMes: true,
  inicio: true,
  fim: true,
  ativo: true,
  account: { select: { id: true, nome: true } },
  category: { select: { id: true, nome: true } },
} as const;

type RecorrenciaSelecionada = {
  account: { id: string; nome: string };
  category: { id: string; nome: string };
} & Record<string, unknown>;

const formatar = ({ account, category, ...resto }: RecorrenciaSelecionada) => ({
  ...resto,
  conta: account,
  categoria: category,
});

async function buscarRecorrencia(id: string, userId: string) {
  const recorrencia = await prisma.recurrence.findFirst({ where: { id, userId }, select: { id: true } });
  if (!recorrencia) throw new AppError(404, "Recorrência não encontrada");
  return recorrencia;
}

async function validarReferencias(userId: string, dados: z.infer<typeof recorrenciaSchema>) {
  await contaDoUsuario(userId, dados.accountId);
  await categoriaDoUsuario(userId, dados.categoryId, dados.tipo);
}

recurrencesRoutes.get("/recurrences", async (req, res) => {
  const lista = await prisma.recurrence.findMany({
    where: { userId: req.userId },
    select: campos,
    orderBy: [{ ativo: "desc" }, { diaDoMes: "asc" }],
  });
  res.json(lista.map(formatar));
});

recurrencesRoutes.post("/recurrences", async (req, res) => {
  const dados = recorrenciaSchema.parse(req.body);
  await validarReferencias(req.userId, dados);
  const recorrencia = await prisma.recurrence.create({
    data: { ...dados, ativo: dados.ativo ?? true, userId: req.userId },
    select: campos,
  });
  res.status(201).json(formatar(recorrencia));
});

/** Editar não altera os lançamentos já gerados; só vale para os meses ainda não gerados. */
recurrencesRoutes.put("/recurrences/:id", async (req, res) => {
  const { id } = await buscarRecorrencia(req.params.id, req.userId);
  const dados = recorrenciaSchema.parse(req.body);
  await validarReferencias(req.userId, dados);
  const recorrencia = await prisma.recurrence.update({ where: { id }, data: dados, select: campos });
  res.json(formatar(recorrencia));
});

/** Ativa/desativa sem precisar mandar o corpo inteiro. */
recurrencesRoutes.patch("/recurrences/:id", async (req, res) => {
  const { id } = await buscarRecorrencia(req.params.id, req.userId);
  const { ativo } = z.object({ ativo: z.boolean({ error: "Informe ativo (true/false)" }) }).parse(req.body);
  const recorrencia = await prisma.recurrence.update({ where: { id }, data: { ativo }, select: campos });
  res.json(formatar(recorrencia));
});

/** Os lançamentos já gerados continuam existindo (recurrenceId vira null). */
recurrencesRoutes.delete("/recurrences/:id", async (req, res) => {
  const { id } = await buscarRecorrencia(req.params.id, req.userId);
  await prisma.recurrence.delete({ where: { id } });
  res.status(204).end();
});
