import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { reaisParaCentavos } from "../src/lib/dinheiro";
import { lerData, mesAnterior, intervaloDoMes } from "../src/lib/datas";
import { situacaoOrcamento } from "../src/lib/orcamento";
import { resumirMes, variacaoPercentual } from "../src/lib/resumo";
import { lerCsvLancamentos } from "../src/lib/csv";
import { AppError } from "../src/errors/AppError";

describe("dinheiro em centavos", () => {
  it("0,10 + 0,20 = exatamente 30 centavos (sem erro de float)", () => {
    expect(0.1 + 0.2).not.toBe(0.3); // o problema que evitamos
    expect(reaisParaCentavos("0,10")! + reaisParaCentavos("0.20")!).toBe(30);
  });

  it("converte formatos aceitos", () => {
    expect(reaisParaCentavos("1234.56")).toBe(123456);
    expect(reaisParaCentavos("12,5")).toBe(1250);
    expect(reaisParaCentavos("30")).toBe(3000);
    expect(reaisParaCentavos(" 4500.00 ")).toBe(450000);
  });

  it("rejeita formatos inválidos", () => {
    for (const texto of ["", "abc", "-5", "1.234,56", "1,234", "10.999", "R$ 10"]) {
      expect(reaisParaCentavos(texto), texto).toBeNull();
    }
  });
});

describe("datas", () => {
  it("rejeita data inexistente e formato errado", () => {
    expect(lerData("2026-02-31")).toBeNull();
    expect(lerData("31/02/2026")).toBeNull();
    expect(lerData("2026-13-01")).toBeNull();
    expect(lerData("2026-12-05")?.toISOString()).toBe("2026-12-05T00:00:00.000Z");
  });

  it("calcula mês anterior e intervalo do mês", () => {
    expect(mesAnterior("2026-01")).toBe("2025-12");
    const { inicio, fim } = intervaloDoMes("2026-12");
    expect(inicio.toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(fim.toISOString().slice(0, 10)).toBe("2027-01-01");
  });
});

describe("orçamento: alertas de 80% e 100%", () => {
  it("85% → ALERTA_80", () => {
    expect(situacaoOrcamento(8500, 10000)).toEqual({ percentual: 85, status: "ALERTA_80" });
  });

  it("110% → ESTOURADO", () => {
    expect(situacaoOrcamento(11000, 10000)).toEqual({ percentual: 110, status: "ESTOURADO" });
  });

  it("limites exatos: 79,99% → OK, 80% → ALERTA_80, 100% → ESTOURADO", () => {
    expect(situacaoOrcamento(7999, 10000).status).toBe("OK");
    expect(situacaoOrcamento(8000, 10000).status).toBe("ALERTA_80");
    expect(situacaoOrcamento(10000, 10000).status).toBe("ESTOURADO");
  });
});

describe("resumo do mês", () => {
  it("transferência não altera receitas nem despesas", () => {
    const base = [
      { tipo: "RECEITA", valorCentavos: 450000, categoryId: "salario" },
      { tipo: "DESPESA", valorCentavos: 120000, categoryId: "moradia" },
      { tipo: "DESPESA", valorCentavos: 18990, categoryId: "alimentacao" },
    ];
    const transferencia = [
      { tipo: "TRANSF_SAIDA", valorCentavos: 30000, categoryId: null },
      { tipo: "TRANSF_ENTRADA", valorCentavos: 30000, categoryId: null },
    ];

    const sem = resumirMes(base);
    const com = resumirMes([...base, ...transferencia]);

    expect(com.receitasCentavos).toBe(450000);
    expect(com.despesasCentavos).toBe(138990);
    expect(com.saldoCentavos).toBe(311010);
    expect(com).toEqual(sem);
  });

  it("variação percentual em relação ao mês anterior", () => {
    expect(variacaoPercentual(15000, 10000)).toBe(50);
    expect(variacaoPercentual(5000, 10000)).toBe(-50);
    expect(variacaoPercentual(5000, 0)).toBeNull();
  });
});

describe("leitura do CSV", () => {
  const contas = [
    { id: "carteira", nome: "Carteira" },
    { id: "nubank", nome: "Nubank" },
    { id: "visa", nome: "Cartão Visa" },
  ];
  const categorias = [
    { id: "salario", nome: "Salário", tipo: "RECEITA" },
    { id: "freela", nome: "Freelance", tipo: "RECEITA" },
    { id: "alimentacao", nome: "Alimentação", tipo: "DESPESA" },
    { id: "transporte", nome: "Transporte", tipo: "DESPESA" },
    { id: "moradia", nome: "Moradia", tipo: "DESPESA" },
    { id: "lazer", nome: "Lazer", tipo: "DESPESA" },
    { id: "saude", nome: "Saúde", tipo: "DESPESA" },
  ];

  it("CSV misto (exemplos/lancamentos.csv) importa as válidas e lista as inválidas com motivo", () => {
    const conteudo = readFileSync(resolve(__dirname, "../../exemplos/lancamentos.csv"), "utf8");

    const { validas, rejeitadas } = lerCsvLancamentos(conteudo, contas, categorias);

    expect(validas).toHaveLength(10);
    expect(validas[0]).toMatchObject({
      descricao: "Feira",
      valorCentavos: 4520,
      tipo: "DESPESA",
      accountId: "carteira",
      categoryId: "alimentacao",
    });
    expect(rejeitadas).toEqual([
      { linha: 12, motivo: "Valor vazio" },
      { linha: 13, motivo: "Data inválida (use AAAA-MM-DD)" },
      { linha: 14, motivo: 'Conta "Banco Inexistente" não encontrada' },
    ]);
  });

  it("acumula vários motivos na mesma linha e ignora linhas em branco", () => {
    const csv = "data;descricao;valor;tipo;categoria;conta\n\n2026-12-01;;0;OUTRO;X;Y\n";

    const { validas, rejeitadas } = lerCsvLancamentos(csv, contas, categorias);

    expect(validas).toHaveLength(0);
    expect(rejeitadas).toHaveLength(1);
    expect(rejeitadas[0].linha).toBe(3);
    expect(rejeitadas[0].motivo).toContain("Descrição vazia");
    expect(rejeitadas[0].motivo).toContain("O valor deve ser maior que zero");
    expect(rejeitadas[0].motivo).toContain("Tipo deve ser RECEITA ou DESPESA");
  });

  it("categoria precisa ser do mesmo tipo do lançamento", () => {
    const csv = "data;descricao;valor;tipo;categoria;conta\n2026-12-01;Teste;10.00;RECEITA;Alimentação;Carteira";

    const { rejeitadas } = lerCsvLancamentos(csv, contas, categorias);

    expect(rejeitadas[0].motivo).toBe('Categoria "Alimentação" não encontrada para RECEITA');
  });

  it("cabeçalho errado → 400", () => {
    expect(() => lerCsvLancamentos("a;b;c\n1;2;3", contas, categorias)).toThrow(AppError);
  });
});
