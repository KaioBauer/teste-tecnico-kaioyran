/**
 * Converte o valor digitado ("12,50", "1.234,56", "30", "12.5") em centavos
 * inteiros SEM parseFloat, para não ter erro de arredondamento.
 * Retorna null se o texto não for um valor válido.
 */
export function reaisParaCentavos(texto: string): number | null {
  let limpo = texto.replace(/\s|R\$/g, "");

  if (limpo.includes(",")) {
    // Formato brasileiro: ponto é separador de milhar, vírgula é decimal
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return null;
    limpo = limpo.replace(/\./g, "").replace(",", ".");
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(limpo);
  if (!match) return null;

  const centavos = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

/** Centavos → texto para o campo de edição ("1250" → "12,50"). */
export function centavosParaTexto(centavos: number): string {
  return `${Math.trunc(centavos / 100)},${String(Math.abs(centavos) % 100).padStart(2, "0")}`;
}

const formatoBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Centavos → "R$ 1.234,56" (só para exibição). */
export function formatarCentavos(centavos: number): string {
  return formatoBRL.format(centavos / 100);
}
