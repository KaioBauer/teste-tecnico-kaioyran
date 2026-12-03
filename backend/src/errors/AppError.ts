/**
 * Erro "esperado" da aplicação (4xx). O errorHandler responde com o
 * statusCode e a mensagem daqui, no formato { erro, detalhes }.
 *
 * Ex.: throw new AppError(404, "Conta não encontrada");
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly detalhes: unknown[];

  constructor(statusCode: number, mensagem: string, detalhes: unknown[] = []) {
    super(mensagem);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.detalhes = detalhes;
  }
}
