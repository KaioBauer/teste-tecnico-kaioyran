import { z } from "zod";
import { MES_REGEX, lerData, mesAtual } from "./datas";
import { MAX_CENTAVOS } from "./dinheiro";

/** "YYYY-MM" */
export const zMes = z
  .string({ error: "Informe o mês" })
  .regex(MES_REGEX, "Mês deve estar no formato AAAA-MM");

/** Query ?mes= opcional; sem ela, usa o mês atual. */
export const zQueryMes = z.object({ mes: zMes.optional().transform((m) => m ?? mesAtual()) });

/** "YYYY-MM-DD" válido → Date */
export const zData = z
  .string({ error: "Informe a data" })
  .transform((texto, ctx) => {
    const data = lerData(texto);
    if (!data) {
      ctx.addIssue({ code: "custom", message: "Data inválida (use AAAA-MM-DD)" });
      return z.NEVER;
    }
    return data;
  });

/** Valor em centavos: inteiro e > 0 */
export const zCentavos = z
  .number({ error: "Informe o valor em centavos" })
  .int("O valor deve estar em centavos (número inteiro)")
  .positive("O valor deve ser maior que zero")
  .max(MAX_CENTAVOS, "Valor muito alto");

export const zId = (campo: string) =>
  z.string({ error: `Informe ${campo}` }).trim().min(1, `Informe ${campo}`);
