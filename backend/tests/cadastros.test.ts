import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    account: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    category: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    transaction: { count: vi.fn() },
    budget: { count: vi.fn() },
    recurrence: { count: vi.fn() },
  },
}));

vi.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));

import { app } from "../src/app";
import { gerarToken } from "../src/lib/jwt";

const auth = { Authorization: `Bearer ${gerarToken("u1")}` };
const erroUnique = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });

beforeEach(() => {
  vi.resetAllMocks();
  prismaMock.recurrence.count.mockResolvedValue(0);
});

describe("/accounts", () => {
  it("GET lista só as contas do usuário do token", async () => {
    const contas = [{ id: "a1", nome: "Carteira", tipo: "CARTEIRA" }];
    prismaMock.account.findMany.mockResolvedValue(contas);

    const res = await request(app).get("/accounts").set(auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(contas);
    expect(prismaMock.account.findMany.mock.calls[0][0].where).toEqual({ userId: "u1" });
  });

  it("POST cria a conta vinculada ao usuário → 201", async () => {
    const conta = { id: "a2", nome: "Nubank", tipo: "BANCO" };
    prismaMock.account.create.mockResolvedValue(conta);

    const res = await request(app).post("/accounts").set(auth).send({ nome: " Nubank ", tipo: "BANCO" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(conta);
    expect(prismaMock.account.create.mock.calls[0][0].data).toEqual({
      nome: "Nubank",
      tipo: "BANCO",
      userId: "u1",
    });
  });

  it("POST com tipo inválido → 400", async () => {
    const res = await request(app).post("/accounts").set(auth).send({ nome: "X", tipo: "POUPANCA" });

    expect(res.status).toBe(400);
    expect(res.body.detalhes[0].campo).toBe("tipo");
    expect(prismaMock.account.create).not.toHaveBeenCalled();
  });

  it("POST com nome repetido → 409", async () => {
    prismaMock.account.create.mockRejectedValue(erroUnique);

    const res = await request(app).post("/accounts").set(auth).send({ nome: "Carteira", tipo: "CARTEIRA" });

    expect(res.status).toBe(409);
    expect(res.body.erro).toBe("Já existe uma conta com esse nome");
  });

  it("PUT em conta de outro usuário → 404", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);

    const res = await request(app).put("/accounts/a9").set(auth).send({ nome: "X", tipo: "BANCO" });

    expect(res.status).toBe(404);
    expect(prismaMock.account.findFirst.mock.calls[0][0].where).toEqual({ id: "a9", userId: "u1" });
    expect(prismaMock.account.update).not.toHaveBeenCalled();
  });

  it("DELETE de conta com lançamentos → 409", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "a1", nome: "Carteira", tipo: "CARTEIRA" });
    prismaMock.transaction.count.mockResolvedValue(3);

    const res = await request(app).delete("/accounts/a1").set(auth);

    expect(res.status).toBe(409);
    expect(prismaMock.account.delete).not.toHaveBeenCalled();
  });

  it("DELETE de conta sem lançamentos → 204", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "a1", nome: "Carteira", tipo: "CARTEIRA" });
    prismaMock.transaction.count.mockResolvedValue(0);

    const res = await request(app).delete("/accounts/a1").set(auth);

    expect(res.status).toBe(204);
    expect(prismaMock.account.delete).toHaveBeenCalledWith({ where: { id: "a1" } });
  });
});

describe("/categories", () => {
  it("POST com tipo inválido → 400", async () => {
    const res = await request(app).post("/categories").set(auth).send({ nome: "Lazer", tipo: "OUTRO" });

    expect(res.status).toBe(400);
    expect(res.body.erro).toBe("Dados inválidos");
  });

  it("PUT atualiza categoria do usuário → 200", async () => {
    prismaMock.category.findFirst.mockResolvedValue({ id: "c1", nome: "Lazer", tipo: "DESPESA" });
    prismaMock.category.update.mockResolvedValue({ id: "c1", nome: "Diversão", tipo: "DESPESA" });

    const res = await request(app).put("/categories/c1").set(auth).send({ nome: "Diversão", tipo: "DESPESA" });

    expect(res.status).toBe(200);
    expect(res.body.nome).toBe("Diversão");
  });

  it("DELETE de categoria com orçamento → 409", async () => {
    prismaMock.category.findFirst.mockResolvedValue({ id: "c1", nome: "Lazer", tipo: "DESPESA" });
    prismaMock.transaction.count.mockResolvedValue(0);
    prismaMock.budget.count.mockResolvedValue(1);

    const res = await request(app).delete("/categories/c1").set(auth);

    expect(res.status).toBe(409);
    expect(prismaMock.category.delete).not.toHaveBeenCalled();
  });

  it("DELETE de categoria de outro usuário → 404", async () => {
    prismaMock.category.findFirst.mockResolvedValue(null);

    const res = await request(app).delete("/categories/c9").set(auth);

    expect(res.status).toBe(404);
    expect(res.body.erro).toBe("Categoria não encontrada");
  });
});
