const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** Hoje no fuso do navegador, "YYYY-MM-DD". */
export function hoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

/** Mês atual, "YYYY-MM". */
export function mesAtual(): string {
  return hoje().slice(0, 7);
}

/** Soma (ou subtrai) meses de "YYYY-MM". */
export function somarMeses(mes: string, quantidade: number): string {
  const [ano, numero] = mes.split("-").map(Number);
  const d = new Date(ano, numero - 1 + quantidade, 1);
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}`;
}

/** "2026-12" → "dezembro de 2026" */
export function nomeDoMes(mes: string): string {
  const [ano, numero] = mes.split("-").map(Number);
  return new Date(ano, numero - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

/** "2026-12-05" → "05/12/2026" */
export function formatarData(data: string): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}
