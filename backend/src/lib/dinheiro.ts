/** Maior valor que cabe na coluna Int do Postgres (≈ R$ 21 milhões). */
export const MAX_CENTAVOS = 2_147_483_647;

/**
 * Converte um texto em reais ("1234.56", "12,5", "30") para centavos inteiros,
 * SEM passar por float, para não ter erro de arredondamento (0,1 + 0,2 = 30 centavos).
 * Retorna null se o formato for inválido.
 */
export function reaisParaCentavos(texto: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(texto.trim());
  if (!match) return null;

  const inteiros = Number(match[1]);
  const fracao = Number((match[2] ?? "").padEnd(2, "0"));
  const centavos = inteiros * 100 + fracao;

  return Number.isSafeInteger(centavos) ? centavos : null;
}
