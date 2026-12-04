import { prisma } from "./prisma";
import { AppError } from "../errors/AppError";

function campoInvalido(campo: string, mensagem: string): AppError {
  return new AppError(400, "Dados inválidos", [{ campo, mensagem }]);
}

/** Garante que a conta é do usuário; senão 400 apontando o campo. */
export async function contaDoUsuario(userId: string, accountId: string, campo = "accountId") {
  const conta = await prisma.account.findFirst({
    where: { id: accountId, userId },
    select: { id: true, nome: true },
  });
  if (!conta) throw campoInvalido(campo, "Conta não encontrada");
  return conta;
}

/** Garante que a categoria é do usuário e do tipo esperado; senão 400 apontando o campo. */
export async function categoriaDoUsuario(
  userId: string,
  categoryId: string,
  tipo: "RECEITA" | "DESPESA",
  campo = "categoryId",
) {
  const categoria = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { id: true, nome: true, tipo: true },
  });
  if (!categoria) throw campoInvalido(campo, "Categoria não encontrada");
  if (categoria.tipo !== tipo) {
    throw campoInvalido(campo, `A categoria "${categoria.nome}" é de ${categoria.tipo}, não de ${tipo}`);
  }
  return categoria;
}
