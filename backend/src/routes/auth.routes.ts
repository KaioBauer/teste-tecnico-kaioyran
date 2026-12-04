import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { gerarToken } from "../lib/jwt";
import { violouUnique } from "../lib/prismaErros";
import { AppError } from "../errors/AppError";
import { autenticar } from "../middlewares/autenticar";

export const authRoutes = Router();

const registroSchema = z.object({
  nome: z.string({ error: "Informe o nome" }).trim().min(1, "Informe o nome").max(100),
  email: z
    .string({ error: "Informe o e-mail" })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Informe um e-mail válido" })),
  senha: z
    .string({ error: "Informe a senha" })
    .min(6, "A senha precisa ter pelo menos 6 caracteres")
    .max(72, "A senha pode ter no máximo 72 caracteres"),
});

const loginSchema = z.object({
  email: z.string({ error: "Informe o e-mail" }).trim().toLowerCase().min(1, "Informe o e-mail"),
  senha: z.string({ error: "Informe a senha" }).min(1, "Informe a senha"),
});

const usuarioPublico = { id: true, nome: true, email: true } as const;

authRoutes.post("/auth/register", async (req, res) => {
  const { nome, email, senha } = registroSchema.parse(req.body);

  const existente = await prisma.user.findUnique({ where: { email } });
  if (existente) throw new AppError(409, "E-mail já cadastrado");

  const senhaHash = await bcrypt.hash(senha, 10);
  try {
    const usuario = await prisma.user.create({
      data: { nome, email, senhaHash },
      select: usuarioPublico,
    });
    res.status(201).json({ token: gerarToken(usuario.id), usuario });
  } catch (err) {
    if (violouUnique(err)) throw new AppError(409, "E-mail já cadastrado");
    throw err;
  }
});

authRoutes.post("/auth/login", async (req, res) => {
  const { email, senha } = loginSchema.parse(req.body);

  const usuario = await prisma.user.findUnique({ where: { email } });
  const senhaOk = usuario ? await bcrypt.compare(senha, usuario.senhaHash) : false;
  if (!usuario || !senhaOk) throw new AppError(401, "E-mail ou senha inválidos");

  res.json({
    token: gerarToken(usuario.id),
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
  });
});

authRoutes.get("/auth/me", autenticar, async (req, res) => {
  const usuario = await prisma.user.findUnique({
    where: { id: req.userId },
    select: usuarioPublico,
  });
  if (!usuario) throw new AppError(401, "Usuário não encontrado");
  res.json(usuario);
});
