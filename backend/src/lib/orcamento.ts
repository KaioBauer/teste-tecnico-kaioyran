export type StatusOrcamento = "OK" | "ALERTA_80" | "ESTOURADO";

/**
 * Situação de um orçamento: ≥ 100% do limite → ESTOURADO; ≥ 80% → ALERTA_80; senão OK.
 * O percentual vem com 1 casa decimal (ex.: 85.3).
 */
export function situacaoOrcamento(
  gastoCentavos: number,
  limiteCentavos: number,
): { percentual: number; status: StatusOrcamento } {
  const percentual = limiteCentavos > 0 ? Math.round((gastoCentavos * 1000) / limiteCentavos) / 10 : 0;

  // Compara em inteiros para não depender do arredondamento do percentual
  let status: StatusOrcamento = "OK";
  if (gastoCentavos >= limiteCentavos) status = "ESTOURADO";
  else if (gastoCentavos * 100 >= limiteCentavos * 80) status = "ALERTA_80";

  return { percentual, status };
}
