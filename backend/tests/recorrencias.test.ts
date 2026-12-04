import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    recurrence: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    transaction: { createMany: vi.fn(), findMany: vi.fn() },
    account: { findFirst: vi.fn() },
    category: { findFirst: vi.fn() },
  },
}));

vi.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));

import { app } from "../src/app";
import { gerarToken } from "../src/lib/jwt";
import { gerarRecorrenciasDoMes, lancamentosDoMes } from "../src/lib/recorrencias";

const auth = { Authorization: `Bearer ${gerarToken("u1")}` };

const aluguel = {
  id: "rec1",
  userId: "u1",
  accountId: "nubank",
  categoryId: "moradia",
  tipo: "DESPESA" as const,
  valorCentavos: 120000,
  descricao: "Aluguel",
  diaDoMes: 10,
  inicio: "2026-11",
  fim: null as string | null,
  ativo: true,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("lançamentos gerados por recorrência", () => {
  it("gera o lançamento no dia certo do mês, vinculado à recorrência", () => {
    expect(lancamentosDoMes([aluguel], "2026-12")).toEqual([
      {
        userId: "u1",
        accountId: "nubank",
        categoryId: "moradia",
        tipo: "DESPESA",
        valorCentavos: 120000,
        descricao: "Aluguel",
        data: new Date("2026-12-10T00:00:00Z"),
        recurrenceId: "rec1",
      },
    ]);
  });

  it("recorrência desativada não gera mês novo", () => {
    expect(lancamentosDoMes([{ ...aluguel, ativo: false }], "2026-12")).toEqual([]);
  });

  it("respeita o período: nada antes do início nem depois do fim", () => {
    const comFim = { ...aluguel, fim: "2027-01" };
    expect(lancamentosDoMes([comFim], "2026-10")).toEqual([]);
    expect(lancamentosDoMes([comFim], "2027-01")).toHaveLength(1);
    expect(lancamentosDoMes([comFim], "2027-02")).toEqual([]);
  });

  it("consultar o mesmo mês duas vezes não duplica: skipDuplicates + unique (recurrenceId, data)", async () => {
    prismaMock.recurrence.findMany.mockResolvedValue([aluguel]);
    prismaMock.transaction.createMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

    const primeira = await gerarRecorrenciasDoMes("u1", "2026-12");
    const segunda = await gerarRecorrenciasDoMes("u1", "2026-12");

    expect(primeira).toBe(1);
    expect(segunda).toBe(0);
    for (const [args] of prismaMock.transaction.createMany.mock.calls) {
      expect(args.skipDuplicates).toBe(true);
    }
    // A consulta já filtra só as ativas e do período
    expect(prismaMock.recurrence.findMany.mock.calls[0][0].where).toMatchObject({ userId: "u1", ativo: true });
  });

  it("GET /transactions?mes= gera as recorrências antes de listar", async () => {
    prismaMock.recurrence.findMany.mockResolvedValue([aluguel]);
    prismaMock.transaction.createMany.mockResolvedValue({ count: 1 });
    prismaMock.transaction.findMany.mockResolvedValue([]);

    const res = await request(app).get("/transactions?mes=2026-12").set(auth);

    expect(res.status).toBe(200);
    expect(prismaMock.transaction.createMany).toHaveBeenCalledTimes(1);
  });
});

describe("/recurrences", () => {
  const corpo = {
    descricao: "Aluguel",
    valorCentavos: 120000,
    tipo: "DESPESA",
    accountId: "nubank",
    categoryId: "moradia",
    diaDoMes: 10,
    inicio: "2026-12",
  };

  it("dia do mês fora de 1–28 → 400", async () => {
    for (const diaDoMes of [0, 29, 31]) {
      const res = await request(app).post("/recurrences").set(auth).send({ ...corpo, diaDoMes });
      expect(res.status, String(diaDoMes)).toBe(400);
      expect(res.body.detalhes[0].campo).toBe("diaDoMes");
    }
  });

  it("fim antes do início → 400", async () => {
    const res = await request(app).post("/recurrences").set(auth).send({ ...corpo, fim: "2026-11" });
    expect(res.status).toBe(400);
    expect(res.body.detalhes[0].campo).toBe("fim");
  });

  it("cria recorrência com conta e categoria do usuário → 201", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "nubank", nome: "Nubank" });
    prismaMock.category.findFirst.mockResolvedValue({ id: "moradia", nome: "Moradia", tipo: "DESPESA" });
    prismaMock.recurrence.create.mockResolvedValue({
      id: "rec1",
      ...corpo,
      fim: null,
      ativo: true,
      account: { id: "nubank", nome: "Nubank" },
      category: { id: "moradia", nome: "Moradia" },
    });

    const res = await request(app).post("/recurrences").set(auth).send(corpo);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: "rec1", ativo: true, conta: { nome: "Nubank" } });
    expect(prismaMock.recurrence.create.mock.calls[0][0].data).toMatchObject({ userId: "u1", fim: null });
  });

  it("PATCH desativa; recorrência de outro usuário → 404", async () => {
    prismaMock.recurrence.findFirst.mockResolvedValueOnce({ id: "rec1" }).mockResolvedValueOnce(null);
    prismaMock.recurrence.update.mockResolvedValue({
      id: "rec1",
      ativo: false,
      account: { id: "nubank", nome: "Nubank" },
      category: { id: "moradia", nome: "Moradia" },
    });

    const ok = await request(app).patch("/recurrences/rec1").set(auth).send({ ativo: false });
    const outro = await request(app).patch("/recurrences/rec-do-b").set(auth).send({ ativo: false });

    expect(ok.status).toBe(200);
    expect(prismaMock.recurrence.update.mock.calls[0][0].data).toEqual({ ativo: false });
    expect(outro.status).toBe(404);
  });
});
