import { AppError } from "../errors/AppError";
import { lerData } from "./datas";
import { MAX_CENTAVOS, reaisParaCentavos } from "./dinheiro";

export const CABECALHO_CSV = "data;descricao;valor;tipo;categoria;conta";
export const MAX_LINHAS_CSV = 5000;

type Ref = { id: string; nome: string };
type CategoriaRef = Ref & { tipo: string };

export type LinhaValida = {
  data: Date;
  descricao: string;
  valorCentavos: number;
  tipo: "RECEITA" | "DESPESA";
  accountId: string;
  categoryId: string;
};

export type Rejeitada = { linha: number; motivo: string };

const normalizar = (texto: string) => texto.trim().toLocaleLowerCase("pt-BR");
const semAspas = (texto: string) => texto.trim().replace(/^"(.*)"$/, "$1").trim();

/**
 * Lê o CSV de lançamentos (`data;descricao;valor;tipo;categoria;conta`).
 * Cada linha inválida vira uma rejeição com o motivo, SEM impedir as válidas.
 * Categoria e conta são procuradas pelo nome (sem diferenciar maiúsculas).
 * `linha` é o número da linha no arquivo (o cabeçalho é a linha 1).
 */
export function lerCsvLancamentos(
  conteudo: string,
  contas: Ref[],
  categorias: CategoriaRef[],
): { validas: LinhaValida[]; rejeitadas: Rejeitada[] } {
  const linhas = conteudo.replace(/^﻿/, "").split(/\r?\n/);

  if (normalizar(linhas[0] ?? "").replace(/\s/g, "") !== CABECALHO_CSV) {
    throw new AppError(400, `Cabeçalho inválido. Use: ${CABECALHO_CSV}`);
  }
  if (linhas.length - 1 > MAX_LINHAS_CSV) {
    throw new AppError(400, `O arquivo pode ter no máximo ${MAX_LINHAS_CSV} linhas`);
  }

  const contaPorNome = new Map(contas.map((c) => [normalizar(c.nome), c.id]));
  const categoriaPorNomeTipo = new Map(categorias.map((c) => [`${normalizar(c.nome)}|${c.tipo}`, c.id]));

  const validas: LinhaValida[] = [];
  const rejeitadas: Rejeitada[] = [];

  linhas.slice(1).forEach((texto, indice) => {
    const linha = indice + 2;
    if (!texto.trim()) return; // ignora linhas em branco

    const colunas = texto.split(";").map(semAspas);
    if (colunas.length !== 6) {
      rejeitadas.push({ linha, motivo: `Esperadas 6 colunas, encontradas ${colunas.length}` });
      return;
    }

    const [dataTexto, descricao, valorTexto, tipoTexto, categoriaNome, contaNome] = colunas;
    const motivos: string[] = [];

    const data = lerData(dataTexto);
    if (!data) motivos.push("Data inválida (use AAAA-MM-DD)");

    if (!descricao) motivos.push("Descrição vazia");

    let valorCentavos: number | null = null;
    if (!valorTexto) {
      motivos.push("Valor vazio");
    } else {
      valorCentavos = reaisParaCentavos(valorTexto);
      if (valorCentavos === null) motivos.push("Valor inválido (use 1234.56)");
      else if (valorCentavos <= 0) motivos.push("O valor deve ser maior que zero");
      else if (valorCentavos > MAX_CENTAVOS) motivos.push("Valor muito alto");
    }

    const tipo = tipoTexto.toUpperCase();
    const tipoOk = tipo === "RECEITA" || tipo === "DESPESA";
    if (!tipoOk) motivos.push("Tipo deve ser RECEITA ou DESPESA");

    const categoryId = tipoOk ? categoriaPorNomeTipo.get(`${normalizar(categoriaNome)}|${tipo}`) : undefined;
    if (tipoOk && !categoryId) motivos.push(`Categoria "${categoriaNome}" não encontrada para ${tipo}`);

    const accountId = contaPorNome.get(normalizar(contaNome));
    if (!accountId) motivos.push(`Conta "${contaNome}" não encontrada`);

    if (motivos.length > 0) {
      rejeitadas.push({ linha, motivo: motivos.join("; ") });
      return;
    }

    validas.push({
      data: data!,
      descricao: descricao.slice(0, 200),
      valorCentavos: valorCentavos!,
      tipo: tipo as "RECEITA" | "DESPESA",
      accountId: accountId!,
      categoryId: categoryId!,
    });
  });

  return { validas, rejeitadas };
}
