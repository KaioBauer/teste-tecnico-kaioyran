import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { violouUnique } from "../lib/prismaErros";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";

export const categoriesRoutes = Router();
categoriesRoutes.use("/categories", autenticar);

const categoriaSchema = z.object({
  nome: z.string({ error: "Informe o nome" }).trim().min(1, "Informe o nome").max(60),
  tipo: z.enum(["RECEITA", "DESPESA"], { error: "Tipo deve ser RECEITA ou DESPESA" }),
});

const campos = { id: true, nome: true, tipo: true } as const;
const NOME_REPETIDO = "Já existe uma categoria com esse nome e tipo";

/** Busca a categoria do usuário logado; de outro usuário (ou inexistente) → 404. */
async function buscarCategoria(id: string, userId: string) {
  const categoria = await prisma.category.findFirst({ where: { id, userId }, select: campos });
  if (!categoria) throw new AppError(404, "Categoria não encontrada");
  return categoria;
}

categoriesRoutes.get("/categories", async (req, res) => {
  const categorias = await prisma.category.findMany({
    where: { userId: req.userId },
    select: campos,
    orderBy: [{ tipo: "asc" }, { nome: "asc" }],
  });
  res.json(categorias);
});

categoriesRoutes.post("/categories", async (req, res) => {
  const dados = categoriaSchema.parse(req.body);
  try {
    const categoria = await prisma.category.create({
      data: { ...dados, userId: req.userId },
      select: campos,
    });
    res.status(201).json(categoria);
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, NOME_REPETIDO);
    throw err;
  }
});

categoriesRoutes.put("/categories/:id", async (req, res) => {
  const dados = categoriaSchema.parse(req.body);
  const { id } = await buscarCategoria(req.params.id, req.userId);
  try {
    const categoria = await prisma.category.update({
      where: { id },
      data: dados,
      select: campos,
    });
    res.json(categoria);
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, NOME_REPETIDO);
    throw err;
  }
});

categoriesRoutes.delete("/categories/:id", async (req, res) => {
  const { id } = await buscarCategoria(req.params.id, req.userId);

  const [lancamentos, orcamentos, recorrencias] = await Promise.all([
    prisma.transaction.count({ where: { categoryId: id } }),
    prisma.budget.count({ where: { categoryId: id } }),
    prisma.recurrence.count({ where: { categoryId: id } }),
  ]);
  if (lancamentos > 0 || orcamentos > 0 || recorrencias > 0) {
    throw new AppError(409, "A categoria possui lançamentos, orçamentos ou recorrências e não pode ser excluída");
  }

  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});
