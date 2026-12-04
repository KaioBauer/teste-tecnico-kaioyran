import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { violouUnique } from "../lib/prismaErros";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";

export const accountsRoutes = Router();
accountsRoutes.use("/accounts", autenticar);

const contaSchema = z.object({
  nome: z.string({ error: "Informe o nome" }).trim().min(1, "Informe o nome").max(60),
  tipo: z.enum(["CARTEIRA", "BANCO", "CARTAO"], {
    error: "Tipo deve ser CARTEIRA, BANCO ou CARTAO",
  }),
});

const campos = { id: true, nome: true, tipo: true } as const;
const NOME_REPETIDO = "Já existe uma conta com esse nome";

/** Busca a conta do usuário logado; de outro usuário (ou inexistente) → 404. */
async function buscarConta(id: string, userId: string) {
  const conta = await prisma.account.findFirst({ where: { id, userId }, select: campos });
  if (!conta) throw new AppError(404, "Conta não encontrada");
  return conta;
}

accountsRoutes.get("/accounts", async (req, res) => {
  const contas = await prisma.account.findMany({
    where: { userId: req.userId },
    select: campos,
    orderBy: { nome: "asc" },
  });
  res.json(contas);
});

accountsRoutes.post("/accounts", async (req, res) => {
  const dados = contaSchema.parse(req.body);
  try {
    const conta = await prisma.account.create({
      data: { ...dados, userId: req.userId },
      select: campos,
    });
    res.status(201).json(conta);
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, NOME_REPETIDO);
    throw err;
  }
});

accountsRoutes.put("/accounts/:id", async (req, res) => {
  const dados = contaSchema.parse(req.body);
  const { id } = await buscarConta(req.params.id, req.userId);
  try {
    const conta = await prisma.account.update({ where: { id }, data: dados, select: campos });
    res.json(conta);
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, NOME_REPETIDO);
    throw err;
  }
});

accountsRoutes.delete("/accounts/:id", async (req, res) => {
  const { id } = await buscarConta(req.params.id, req.userId);

  const [lancamentos, recorrencias] = await Promise.all([
    prisma.transaction.count({ where: { accountId: id } }),
    prisma.recurrence.count({ where: { accountId: id } }),
  ]);
  if (lancamentos > 0 || recorrencias > 0) {
    throw new AppError(409, "A conta possui lançamentos ou recorrências e não pode ser excluída");
  }

  await prisma.account.delete({ where: { id } });
  res.status(204).end();
});
