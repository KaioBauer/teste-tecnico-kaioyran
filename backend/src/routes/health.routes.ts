import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AppError } from "../errors/AppError";

export const healthRoutes = Router();

healthRoutes.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    throw new AppError(503, "Banco de dados indisponível");
  }
  res.status(200).json({ status: "ok", db: "ok" });
});
