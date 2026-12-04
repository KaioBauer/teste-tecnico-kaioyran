/** Mês no formato "YYYY-MM". */
export const MES_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Intervalo [inicio, fim) de um mês "YYYY-MM", em UTC (as datas são @db.Date). */
export function intervaloDoMes(mes: string): { inicio: Date; fim: Date } {
  const [ano, numero] = mes.split("-").map(Number);
  return {
    inicio: new Date(Date.UTC(ano, numero - 1, 1)),
    fim: new Date(Date.UTC(ano, numero, 1)),
  };
}

export function mesAnterior(mes: string): string {
  const [ano, numero] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, numero - 2, 1)).toISOString().slice(0, 7);
}

/** Mês corrente no fuso de Brasília. */
export function mesAtual(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
}

/**
 * Converte "YYYY-MM-DD" para Date (UTC). Retorna null para formato errado ou
 * data inexistente (ex.: 2026-02-31).
 */
export function lerData(texto: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const data = new Date(`${texto}T00:00:00Z`);
  if (Number.isNaN(data.getTime())) return null;
  return data.toISOString().slice(0, 10) === texto ? data : null;
}

/** Date (@db.Date) → "YYYY-MM-DD". */
export function formatarData(data: Date): string {
  return data.toISOString().slice(0, 10);
}
