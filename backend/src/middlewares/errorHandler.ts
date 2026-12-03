import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/AppError";

/** Rotas que não casaram com nada caem aqui. */
export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ erro: "Rota não encontrada", detalhes: [] });
};

/**
 * Tratamento centralizado de erros. Formato sempre:
 *   { "erro": "mensagem legível", "detalhes": [...] }
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      erro: "Dados inválidos",
      detalhes: err.issues.map((issue) => ({
        campo: issue.path.join("."),
        mensagem: issue.message,
      })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ erro: err.message, detalhes: err.detalhes });
    return;
  }

  // JSON malformado no corpo da requisição (express.json)
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ erro: "JSON inválido no corpo da requisição", detalhes: [] });
    return;
  }

  console.error(err);
  res.status(500).json({ erro: "Erro interno do servidor", detalhes: [] });
};
