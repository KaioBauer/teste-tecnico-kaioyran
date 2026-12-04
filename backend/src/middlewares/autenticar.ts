import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError";
import { verificarToken } from "../lib/jwt";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Id do usuário logado. Preenchido pelo middleware `autenticar`. */
      userId: string;
    }
  }
}

/**
 * Exige o header `Authorization: Bearer <token>` e injeta `req.userId`.
 * Sem token ou com token inválido/expirado → 401.
 */
export const autenticar: RequestHandler = (req, _res, next) => {
  const [esquema, token] = (req.headers.authorization ?? "").split(" ");

  if (esquema !== "Bearer" || !token) {
    throw new AppError(401, "Token não informado");
  }

  try {
    req.userId = verificarToken(token);
  } catch {
    throw new AppError(401, "Token inválido ou expirado");
  }

  next();
};
