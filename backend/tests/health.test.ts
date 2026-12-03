import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

// Mock do Prisma: os testes rodam sem banco de dados.
const { queryRawMock } = vi.hoisted(() => ({ queryRawMock: vi.fn() }));

vi.mock("../src/lib/prisma", () => ({
  prisma: { $queryRaw: queryRawMock },
}));

import { app } from "../src/app";

describe("GET /health", () => {
  beforeEach(() => {
    queryRawMock.mockReset();
  });

  it("retorna 200 com status ok quando o banco responde", async () => {
    queryRawMock.mockResolvedValue([{ "?column?": 1 }]);

    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "ok" });
    expect(queryRawMock).toHaveBeenCalledTimes(1);
  });

  it("retorna 503 no formato { erro } quando o banco está fora", async () => {
    queryRawMock.mockRejectedValue(new Error("connection refused"));

    const res = await request(app).get("/health");

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ erro: "Banco de dados indisponível", detalhes: [] });
  });
});

describe("rota inexistente", () => {
  it("retorna 404 com { erro }", async () => {
    const res = await request(app).get("/nao-existe");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("erro", "Rota não encontrada");
  });
});
