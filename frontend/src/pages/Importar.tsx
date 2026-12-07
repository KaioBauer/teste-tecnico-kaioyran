import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { ResultadoImportacao } from "../api/tipos";
import { Erro } from "../components/Erro";
import { Icone } from "../components/Icone";
import "./Importar.css";

const CABECALHO = ["data", "descricao", "valor", "tipo", "categoria", "conta"];
const EXEMPLOS = [
  ["2026-12-24", "Feira", "52,00", "DESPESA", "Alimentação", "Carteira"],
  ["2026-12-05", "Salário do mês", "4500,00", "RECEITA", "Salário", "Nubank"],
];
const LIMITE_BYTES = 1024 * 1024;

function tamanho(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} KB`;
}

/** Baixa um CSV de exemplo já no formato aceito pela API. */
function baixarModelo() {
  const texto = [CABECALHO, ...EXEMPLOS].map((linha) => linha.join(";")).join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "modelo-lancamentos.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function Importar() {
  const entrada = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  function escolher(f: File | null | undefined) {
    setResultado(null);
    setErro(null);
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) {
      setErro("Escolha um arquivo .csv");
      return;
    }
    if (f.size > LIMITE_BYTES) {
      setErro("O arquivo passa de 1 MB");
      return;
    }
    setArquivo(f);
  }

  function soltar(e: DragEvent) {
    e.preventDefault();
    setArrastando(false);
    escolher(e.dataTransfer.files?.[0]);
  }

  function remover() {
    setArquivo(null);
    if (entrada.current) entrada.current.value = "";
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!arquivo) {
      setErro("Escolha um arquivo .csv");
      return;
    }
    const formulario = new FormData();
    formulario.append("arquivo", arquivo);

    setErro(null);
    setResultado(null);
    setEnviando(true);
    try {
      const { data } = await api.post<ResultadoImportacao>("/transactions/import", formulario);
      setResultado(data);
      remover();
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Importar CSV</h1>
          <p>Traga vários lançamentos de uma vez a partir de uma planilha.</p>
        </div>
      </header>

      <div className="importar">
        <div className="importar-coluna">
          <form className="painel form-coluna" onSubmit={enviar}>
            <div
              className={`area-soltar${arrastando ? " arrastando" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setArrastando(true);
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={soltar}
            >
              <span className="area-icone">
                <Icone nome="upload" tamanho={20} />
              </span>
              <strong>Arraste o arquivo .csv aqui</strong>
              <span className="muted">
                ou{" "}
                <button type="button" className="link-botao" onClick={() => entrada.current?.click()}>
                  escolha no computador
                </button>{" "}
                · até 1 MB
              </span>
              <input
                ref={entrada}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                aria-label="Arquivo .csv"
                onChange={(e) => escolher(e.target.files?.[0])}
              />
            </div>

            {arquivo && (
              <div className="arquivo-escolhido">
                <span className="arquivo-icone">
                  <Icone nome="arquivo" />
                </span>
                <div>
                  <strong>{arquivo.name}</strong>
                  <small>{tamanho(arquivo.size)} · pronto para importar</small>
                </div>
                <button type="button" className="btn-icone" aria-label="Remover arquivo" onClick={remover}>
                  <Icone nome="fechar" tamanho={16} />
                </button>
              </div>
            )}

            <Erro erro={erro} />

            <div>
              <button type="submit" className="btn btn-primario" disabled={enviando || !arquivo}>
                {enviando ? "Importando..." : "Importar lançamentos"}
              </button>
            </div>
          </form>

          {resultado && (
            <section className="painel" aria-live="polite">
              <div className="painel-topo">
                <h2>Resultado da importação</h2>
                {resultado.importadas > 0 && <Link to="/lancamentos">Ver lançamentos</Link>}
              </div>
              <div className="resultado-numeros">
                <div className="resultado-ok">
                  <strong>{resultado.importadas}</strong>
                  <span>{resultado.importadas === 1 ? "lançamento importado" : "lançamentos importados"}</span>
                </div>
                <div className="resultado-erro">
                  <strong>{resultado.rejeitadas.length}</strong>
                  <span>{resultado.rejeitadas.length === 1 ? "linha rejeitada" : "linhas rejeitadas"}</span>
                </div>
              </div>
              {resultado.rejeitadas.length > 0 && (
                <ul className="rejeitadas">
                  {resultado.rejeitadas.map((r) => (
                    <li key={r.linha}>
                      <span>Linha {r.linha}</span>
                      {r.motivo}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside className="painel formato">
          <div className="painel-topo">
            <h2>Formato esperado</h2>
            <button type="button" className="btn" onClick={baixarModelo}>
              <Icone nome="download" tamanho={16} />
              Baixar modelo
            </button>
          </div>
          <p className="muted">
            Uma linha por lançamento, com cabeçalho e colunas separadas por ponto e vírgula. Contas e categorias
            precisam já existir.
          </p>
          <div className="tabela-exemplo">
            <table>
              <thead>
                <tr>
                  {CABECALHO.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {EXEMPLOS.map((linha) => (
                  <tr key={linha[1]}>
                    {linha.map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="regras">
            <li>Datas em AAAA-MM-DD</li>
            <li>Valor sem “R$”, com vírgula ou ponto decimal</li>
            <li>
              Tipo: <strong>RECEITA</strong> ou <strong>DESPESA</strong>
            </li>
            <li>Arquivo UTF-8 de até 1 MB</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
