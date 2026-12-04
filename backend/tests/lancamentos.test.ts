import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    $transaction: vi.fn(),
    account: { findFirst: vi.fn(), findMany: vi.fn() },
    category: { findFirst: vi.fn(), findMany: vi.fn() },
    transaction: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      groupBy: vi.fn(),
    },
    budget: { findMany: vi.fn() },
    recurrence: { findMany: vi.fn() },
  },
}));

vi.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));

import { app } from "../src/app";
import { gerarToken } from "../src/lib/jwt";

const authA = { Authorization: `Bearer ${gerarToken("userA")}` };

const lancamentoValido = {
  descricao: "Mercado",
  valorCentavos: 18990,
  data: "2026-12-02",
  tipo: "DESPESA",
  accountId: "conta1",
  categoryId: "cat1",
};

beforeEach(() => {
  vi.resetAllMocks();
  prismaMock.recurrence.findMany.mockResolvedValue([]);
  prismaMock.$transaction.mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops));
  // create devolve o que recebeu, com as relações
  prismaMock.transaction.create.mockImplementation(async ({ data }) => ({
    id: `t-${data.tipo}`,
    criadoEm: new Date(),
    ...data,
    account: { id: data.accountId, nome: data.accountId },
    category: null,
  }));
});

describe("/transactions", () => {
  it("usuário A recebe 404 ao buscar lançamento do usuário B", async () => {
    prismaMock.transaction.findFirst.mockResolvedValue(null);

    const res = await request(app).get("/transactions/lanc-do-b").set(authA);

    expect(res.status).toBe(404);
    expect(res.body.erro).toBe("Lançamento não encontrado");
    expect(prismaMock.transaction.findFirst.mock.calls[0][0].where).toEqual({
      id: "lanc-do-b",
      userId: "userA",
    });
  });

  it("lançamento sem valor → 400", async () => {
    const { valorCentavos: _, ...semValor } = lancamentoValido;

    const res = await request(app).post("/transactions").set(authA).send(semValor);

    expect(res.status).toBe(400);
    expect(res.body.detalhes).toContainEqual(expect.objectContaining({ campo: "valorCentavos" }));
    expect(prismaMock.transaction.create).not.toHaveBeenCalled();
  });

  it("data inválida → 400", async () => {
    const res = await request(app)
      .post("/transactions")
      .set(authA)
      .send({ ...lancamentoValido, data: "2026-02-31" });

    expect(res.status).toBe(400);
    expect(res.body.detalhes).toContainEqual({ campo: "data", mensagem: "Data inválida (use AAAA-MM-DD)" });
  });

  it("valor negativo ou com fração de centavo → 400", async () => {
    for (const valorCentavos of [-100, 0, 10.5]) {
      const res = await request(app)
        .post("/transactions")
        .set(authA)
        .send({ ...lancamentoValido, valorCentavos });
      expect(res.status, String(valorCentavos)).toBe(400);
    }
  });

  it("conta de outro usuário → 400 no campo accountId", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);

    const res = await request(app).post("/transactions").set(authA).send(lancamentoValido);

    expect(res.status).toBe(400);
    expect(res.body.detalhes).toEqual([{ campo: "accountId", mensagem: "Conta não encontrada" }]);
  });

  it("categoria de tipo diferente do lançamento → 400", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "conta1", nome: "Nubank" });
    prismaMock.category.findFirst.mockResolvedValue({ id: "cat1", nome: "Salário", tipo: "RECEITA" });

    const res = await request(app).post("/transactions").set(authA).send(lancamentoValido);

    expect(res.status).toBe(400);
    expect(res.body.detalhes[0].campo).toBe("categoryId");
  });

  it("cria lançamento válido → 201 com data YYYY-MM-DD", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "conta1", nome: "Nubank" });
    prismaMock.category.findFirst.mockResolvedValue({ id: "cat1", nome: "Alimentação", tipo: "DESPESA" });

    const res = await request(app).post("/transactions").set(authA).send(lancamentoValido);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ valorCentavos: 18990, data: "2026-12-02", tipo: "DESPESA" });
    expect(prismaMock.transaction.create.mock.calls[0][0].data.userId).toBe("userA");
  });

  it("filtra por mês, categoria e conta", async () => {
    prismaMock.transaction.findMany.mockResolvedValue([]);

    const res = await request(app)
      .get("/transactions?mes=2026-12&categoria=cat1&conta=conta1")
      .set(authA);

    expect(res.status).toBe(200);
    expect(prismaMock.transaction.findMany.mock.calls[0][0].where).toEqual({
      userId: "userA",
      data: { gte: new Date("2026-12-01T00:00:00Z"), lt: new Date("2027-01-01T00:00:00Z") },
      categoryId: "cat1",
      accountId: "conta1",
    });
  });

  it("mês em formato inválido → 400", async () => {
    const res = await request(app).get("/transactions?mes=12-2026").set(authA);
    expect(res.status).toBe(400);
  });

  it("não deixa excluir uma perna de transferência por /transactions → 422", async () => {
    prismaMock.transaction.findFirst.mockResolvedValue({ id: "t1", transferId: "tr1" });

    const res = await request(app).delete("/transactions/t1").set(authA);

    expect(res.status).toBe(422);
    expect(prismaMock.transaction.delete).not.toHaveBeenCalled();
  });
});

describe("/transfers", () => {
  it("cria 2 lançamentos vinculados pelo mesmo transferId, numa transação do banco", async () => {
    prismaMock.account.findFirst
      .mockResolvedValueOnce({ id: "nubank", nome: "Nubank" })
      .mockResolvedValueOnce({ id: "carteira", nome: "Carteira" });

    const res = await request(app).post("/transfers").set(authA).send({
      contaOrigemId: "nubank",
      contaDestinoId: "carteira",
      valorCentavos: 30000,
      data: "2026-12-04",
    });

    expect(res.status).toBe(201);
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);

    const [saida, entrada] = prismaMock.transaction.create.mock.calls.map((c) => c[0].data);
    expect(saida).toMatchObject({ tipo: "TRANSF_SAIDA", accountId: "nubank", categoryId: null });
    expect(entrada).toMatchObject({ tipo: "TRANSF_ENTRADA", accountId: "carteira", categoryId: null });
    expect(saida.transferId).toBe(entrada.transferId);
    expect(res.body.transferId).toBe(saida.transferId);
    expect(saida.descricao).toBe("Transferência para Carteira");
  });

  it("transferência para a mesma conta → 422", async () => {
    const res = await request(app).post("/transfers").set(authA).send({
      contaOrigemId: "nubank",
      contaDestinoId: "nubank",
      valorCentavos: 1000,
      data: "2026-12-04",
    });

    expect(res.status).toBe(422);
    expect(prismaMock.transaction.create).not.toHaveBeenCalled();
  });

  it("DELETE remove as duas pernas; transferência de outro usuário → 404", async () => {
    prismaMock.transaction.deleteMany.mockResolvedValueOnce({ count: 2 }).mockResolvedValueOnce({ count: 0 });

    const ok = await request(app).delete("/transfers/tr1").set(authA);
    const outro = await request(app).delete("/transfers/tr-do-b").set(authA);

    expect(ok.status).toBe(204);
    expect(prismaMock.transaction.deleteMany.mock.calls[0][0].where).toEqual({
      transferId: "tr1",
      userId: "userA",
    });
    expect(outro.status).toBe(404);
  });
});

describe("POST /transactions/import", () => {
  it("importa as linhas válidas e devolve as rejeitadas com motivo", async () => {
    prismaMock.account.findMany.mockResolvedValue([{ id: "carteira", nome: "Carteira" }]);
    prismaMock.category.findMany.mockResolvedValue([{ id: "alim", nome: "Alimentação", tipo: "DESPESA" }]);
    prismaMock.transaction.createMany.mockResolvedValue({ count: 1 });

    const csv = [
      "data;descricao;valor;tipo;categoria;conta",
      "2026-12-01;Feira;45.20;DESPESA;Alimentação;Carteira",
      "2026-12-02;Sem valor;;DESPESA;Alimentação;Carteira",
    ].join("\n");

    const res = await request(app)
      .post("/transactions/import")
      .set(authA)
      .attach("arquivo", Buffer.from(csv), "lancamentos.csv");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ importadas: 1, rejeitadas: [{ linha: 3, motivo: "Valor vazio" }] });
    expect(prismaMock.transaction.createMany.mock.calls[0][0].data).toEqual([
      expect.objectContaining({ userId: "userA", valorCentavos: 4520, categoryId: "alim" }),
    ]);
  });

  it("sem arquivo → 400", async () => {
    const res = await request(app).post("/transactions/import").set(authA);
    expect(res.status).toBe(400);
  });
});

describe("GET /budgets/status", () => {
  it("calcula gasto, percentual e status de cada orçamento", async () => {
    prismaMock.budget.findMany.mockResolvedValue([
      { id: "b1", mes: "2026-12", limiteCentavos: 10000, category: { id: "alim", nome: "Alimentação" } },
      { id: "b2", mes: "2026-12", limiteCentavos: 10000, category: { id: "lazer", nome: "Lazer" } },
      { id: "b3", mes: "2026-12", limiteCentavos: 10000, category: { id: "saude", nome: "Saúde" } },
    ]);
    prismaMock.transaction.groupBy.mockResolvedValue([
      { categoryId: "alim", _sum: { valorCentavos: 8500 } },
      { categoryId: "lazer", _sum: { valorCentavos: 11000 } },
    ]);

    const res = await request(app).get("/budgets/status?mes=2026-12").set(authA);

    expect(res.status).toBe(200);
    expect(res.body.map((b: { categoria: string; status: string }) => [b.categoria, b.status])).toEqual([
      ["Lazer", "ESTOURADO"],
      ["Alimentação", "ALERTA_80"],
      ["Saúde", "OK"],
    ]);
    expect(res.body[1]).toMatchObject({ gasto: 8500, limite: 10000, percentual: 85 });
  });
});

describe("GET /dashboard", () => {
  it("soma receitas e despesas do mês e compara com o anterior", async () => {
    const d = (s: string) => new Date(`${s}T00:00:00Z`);
    prismaMock.transaction.findMany.mockResolvedValue([
      { tipo: "RECEITA", valorCentavos: 500000, categoryId: "sal", data: d("2026-12-05") },
      { tipo: "DESPESA", valorCentavos: 120000, categoryId: "mor", data: d("2026-12-10") },
      { tipo: "DESPESA", valorCentavos: 30000, categoryId: "alim", data: d("2026-12-11") },
      { tipo: "RECEITA", valorCentavos: 400000, categoryId: "sal", data: d("2026-11-05") },
      { tipo: "DESPESA", valorCentavos: 100000, categoryId: "mor", data: d("2026-11-10") },
    ]);
    prismaMock.category.findMany.mockResolvedValue([
      { id: "mor", nome: "Moradia" },
      { id: "alim", nome: "Alimentação" },
    ]);

    const res = await request(app).get("/dashboard?mes=2026-12").set(authA);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      mes: "2026-12",
      receitasCentavos: 500000,
      despesasCentavos: 150000,
      saldoCentavos: 350000,
      despesasPorCategoria: [
        { categoryId: "mor", categoria: "Moradia", totalCentavos: 120000 },
        { categoryId: "alim", categoria: "Alimentação", totalCentavos: 30000 },
      ],
      mesAnterior: { mes: "2026-11", receitasCentavos: 400000, despesasCentavos: 100000, saldoCentavos: 300000 },
      variacaoPercentual: { receitas: 25, despesas: 50, saldo: 16.7 },
    });

    // transferências ficam de fora já na consulta
    expect(prismaMock.transaction.findMany.mock.calls[0][0].where.tipo).toEqual({ in: ["RECEITA", "DESPESA"] });
  });
});
