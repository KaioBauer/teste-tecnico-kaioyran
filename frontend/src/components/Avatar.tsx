import type { ReactNode } from "react";

/** Paleta pastel dos avatares de letra (fundo, texto). */
const CORES = [
  ["#fef3c7", "#b45309"],
  ["#dcfce7", "#15803d"],
  ["#fce7f3", "#be185d"],
  ["#e0f2fe", "#0369a1"],
  ["#dbeafe", "#1d4ed8"],
  ["#ccfbf1", "#0f766e"],
  ["#ede9fe", "#6d28d9"],
  ["#ffe4e6", "#be123c"],
];

/** Mesma palavra → mesma cor, em qualquer tela. */
function corDe(texto: string) {
  let soma = 0;
  for (const letra of texto) soma = (soma * 31 + letra.charCodeAt(0)) >>> 0;
  return CORES[soma % CORES.length];
}

type Props = { nome: string; pequeno?: boolean; conteudo?: ReactNode };

/** Quadradinho colorido com a inicial (ex.: "A" de Alimentação). */
export function Avatar({ nome, pequeno, conteudo }: Props) {
  const [fundo, texto] = conteudo ? ["#f0f0f2", "#52525b"] : corDe(nome);
  return (
    <span className={`avatar${pequeno ? " avatar-pequeno" : ""}`} style={{ background: fundo, color: texto }}>
      {conteudo ?? nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}
