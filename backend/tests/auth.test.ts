import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), create: vi.fn() },
  },
}));

vi.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));

import { app } from "../src/app";
import { gerarToken } from "../src/lib/jwt";

const usuario = { id: "u1", nome: "Ana", email: "ana@teste.com" };

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /auth/register", () => {
  it("cria o usuário com senha em hash e retorna token", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue(usuario);

    const res = await request(app)
      .post("/auth/register")
      .send({ nome: "Ana", email: " ANA@teste.com ", senha: "123456" });

    expect(res.status).toBe(201);
    expect(res.body.usuario).toEqual(usuario);
    expect(typeof res.body.token).toBe("string");

    const { data } = prismaMock.user.create.mock.calls[0][0];
    expect(data.email).toBe("ana@teste.com");
    expect(data.senhaHash).not.toBe("123456");
    expect(await bcrypt.compare("123456", data.senhaHash)).toBe(true);
  });

  it("retorna 409 para e-mail já cadastrado", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...usuario, senhaHash: "x" });

    const res = await request(app)
      .post("/auth/register")
      .send({ nome: "Ana", email: "ana@teste.com", senha: "123456" });

    expect(res.status).toBe(409);
    expect(res.body.erro).toBe("E-mail já cadastrado");
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("retorna 400 com detalhes por campo para payload inválido", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "nao-e-email", senha: "123" });

    expect(res.status).toBe(400);
    const campos = res.body.detalhes.map((d: { campo: string }) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(["nome", "email", "senha"]));
  });
});

describe("POST /auth/login", () => {
  it("retorna token com credenciais corretas", async () => {
    const senhaHash = await bcrypt.hash("123456", 4);
    prismaMock.user.findUnique.mockResolvedValue({ ...usuario, senhaHash });

    const res = await request(app)
      .post("/auth/login")
      .send({ email: "ana@teste.com", senha: "123456" });

    expect(res.status).toBe(200);
    expect(res.body.usuario).toEqual(usuario);
    expect(typeof res.body.token).toBe("string");
  });

  it("retorna 401 com senha errada", async () => {
    const senhaHash = await bcrypt.hash("123456", 4);
    prismaMock.user.findUnique.mockResolvedValue({ ...usuario, senhaHash });

    const res = await request(app)
      .post("/auth/login")
      .send({ email: "ana@teste.com", senha: "errada" });

    expect(res.status).toBe(401);
    expect(res.body.erro).toBe("E-mail ou senha inválidos");
  });

  it("retorna 401 para e-mail inexistente (mesma mensagem)", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .post("/auth/login")
      .send({ email: "ninguem@teste.com", senha: "123456" });

    expect(res.status).toBe(401);
    expect(res.body.erro).toBe("E-mail ou senha inválidos");
  });
});

describe("middleware de autenticação", () => {
  it("rota protegida sem token → 401", async () => {
    const res = await request(app).get("/accounts");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ erro: "Token não informado", detalhes: [] });
  });

  it("token inválido → 401", async () => {
    const res = await request(app).get("/accounts").set("Authorization", "Bearer abc.def.ghi");

    expect(res.status).toBe(401);
    expect(res.body.erro).toBe("Token inválido ou expirado");
  });

  it("GET /auth/me retorna o usuário do token", async () => {
    prismaMock.user.findUnique.mockResolvedValue(usuario);

    const res = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${gerarToken("u1")}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(usuario);
    expect(prismaMock.user.findUnique.mock.calls[0][0].where).toEqual({ id: "u1" });
  });
});
