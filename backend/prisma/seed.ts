import { PrismaClient, type CategoryType, type AccountType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const hoje = new Date();
function dia(mesesAtras: number, numero: number) {
  return new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - mesesAtras, numero));
}

// Cada faixa de IDs pertence a um conjunto fixo de dados de demonstração.
function uuid(numero: number) {
  return "00000000-0000-4000-8000-" + String(numero).padStart(12, "0");
}
const userId = uuid(1);
const contas: [string, AccountType][] = [["Carteira", "CARTEIRA"], ["Nubank", "BANCO"], ["Cartão Visa", "CARTAO"]];
const categorias: [string, CategoryType][] = [
  ["Salário", "RECEITA"], ["Freelance", "RECEITA"], ["Alimentação", "DESPESA"],
  ["Transporte", "DESPESA"], ["Moradia", "DESPESA"], ["Lazer", "DESPESA"], ["Saúde", "DESPESA"],
];

// Dia, descrição, valor em centavos, índice da conta e índice da categoria.
const movimentos: [number, string, number, number, number][] = [
  [5, "Salário do mês", 450000, 1, 0], [10, "Aluguel", 120000, 1, 4],
  [2, "Mercado", 18990, 1, 2], [6, "Corrida de aplicativo", 2490, 2, 3],
  [7, "Restaurante", 6500, 2, 2], [8, "Cinema", 4800, 2, 5],
  [11, "Farmácia", 7590, 0, 6], [12, "Almoço", 3600, 0, 2],
  [15, "Passe de ônibus", 12000, 1, 3], [18, "Show", 11900, 2, 5],
  [20, "Projeto freelance", 85000, 1, 1], [24, "Feira", 5200, 0, 2],
];

async function main() {
  const senhaHash = await bcrypt.hash("123456", 10);
  await prisma.$transaction(async tx => {
    const usuario = { nome: "Usuário Teste", email: "teste@teste.com", senhaHash };
    await tx.user.upsert({ where: { id: userId }, create: { id: userId, ...usuario }, update: {} });
    for (const [i, [nome, tipo]] of contas.entries()) {
      const id = uuid(10 + i);
      await tx.account.upsert({ where: { id }, create: { id, userId, nome, tipo }, update: {} });
    }
    for (const [i, [nome, tipo]] of categorias.entries()) {
      const id = uuid(20 + i);
      await tx.category.upsert({ where: { id }, create: { id, userId, nome, tipo }, update: {} });
    }
    // Os mesmos IDs acompanham o mês atual e o anterior quando o calendário muda.
    for (const atraso of [0, 1]) {
      for (const [i, [numero, descricao, valorCentavos, conta, categoria]] of movimentos.entries()) {
        const id = uuid(100 + atraso * 20 + i);
        // O aluguel é recorrente (#24): gerado pela recorrência abaixo, não como avulso.
        // Remove o avulso criado por versões antigas do seed para não duplicar.
        if (descricao === "Aluguel") {
          await tx.transaction.deleteMany({ where: { id } });
          continue;
        }
        const data = dia(atraso, numero);
        const dados = { userId, descricao, valorCentavos, data, accountId: uuid(10 + conta),
          categoryId: uuid(20 + categoria), tipo: categorias[categoria][1] };
        await tx.transaction.upsert({ where: { id }, create: { id, ...dados }, update: { data } });
      }
    }
    for (const entrada of [false, true]) {
      const id = uuid(entrada ? 151 : 150);
      const data = dia(0, 14);
      await tx.transaction.upsert({ where: { id }, update: { data }, create: {
        id, userId, data, valorCentavos: 30000, categoryId: null, transferId: uuid(152),
        accountId: uuid(entrada ? 10 : 11), tipo: entrada ? "TRANSF_ENTRADA" : "TRANSF_SAIDA",
        descricao: entrada ? "Transferência da Nubank" : "Transferência para Carteira",
      } });
    }
    // Aluguel recorrente todo dia 10, a partir do mês anterior. Os lançamentos de
    // cada mês são gerados ao consultar /transactions?mes= ou /dashboard?mes=.
    const aluguel = uuid(300);
    await tx.recurrence.upsert({ where: { id: aluguel }, update: {}, create: {
      id: aluguel, userId, accountId: uuid(11), categoryId: uuid(24), tipo: "DESPESA",
      valorCentavos: 120000, descricao: "Aluguel", diaDoMes: 10,
      inicio: dia(1, 1).toISOString().slice(0, 7),
    } });
    const mes = dia(0, 1).toISOString().slice(0, 7);
    for (const [categoria, proporcao] of [[2, 0.9], [5, 1.2], [3, 0.4]]) {
      const gasto = movimentos.reduce((soma, m) => soma + (m[4] === categoria ? m[2] : 0), 0);
      const id = uuid(200 + categoria);
      const limiteCentavos = Math.ceil(gasto / proporcao);
      await tx.budget.upsert({ where: { id }, update: { mes }, create: {
        id, userId, categoryId: uuid(20 + categoria), mes, limiteCentavos,
      } });
    }
  });
  console.log("Seed concluído: 1 usuário, 3 contas, 7 categorias, 24 lançamentos, 1 recorrência (aluguel) e 3 orçamentos.");
}

main().catch(erro => { console.error(erro); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
