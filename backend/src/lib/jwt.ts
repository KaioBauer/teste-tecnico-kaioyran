import jwt, { type SignOptions } from "jsonwebtoken";

const SEGREDO = process.env.JWT_SECRET || "troque-este-segredo";
const VALIDADE = (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];

type Payload = { sub: string };

export function gerarToken(userId: string): string {
  return jwt.sign({}, SEGREDO, { subject: userId, expiresIn: VALIDADE });
}

/** Retorna o id do usuário do token, ou lança erro se for inválido/expirado. */
export function verificarToken(token: string): string {
  const payload = jwt.verify(token, SEGREDO) as Payload;
  if (!payload.sub) throw new Error("Token sem usuário");
  return payload.sub;
}
