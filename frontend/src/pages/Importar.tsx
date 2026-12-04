import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { ResultadoImportacao } from "../api/tipos";
import { Erro } from "../components/Erro";
import "../styles/telas.css";

const EXEMPLO = `data;descricao;valor;tipo;categoria;conta
2026-12-01;Feira;45.20;DESPESA;Alimentação;Carteira
2026-12-05;Pagamento;4500.00;RECEITA;Salário;Nubank`;

export function Importar() {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = evento.currentTarget; // depois do await o React já zerou o currentTarget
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
      form.reset();
      setArquivo(null);
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tela">
      <div className="tela-topo">
        <h1>Importar CSV</h1>
      </div>

      <form className="painel" onSubmit={enviar}>
        <h2>Arquivo de lançamentos</h2>
        <div className="formulario">
          <label className="largo">
            Arquivo .csv (até 1 MB)
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                setArquivo(e.target.files?.[0] ?? null);
                setResultado(null);
              }}
            />
          </label>
          <div className="formulario-acoes">
            <button type="submit" className="btn btn-primario" disabled={enviando || !arquivo}>
              {enviando ? "Importando..." : "Importar"}
            </button>
          </div>
        </div>

        <details>
          <summary>Formato esperado</summary>
          <p className="muted">
            UTF-8, separado por ponto e vírgula, com este cabeçalho. Data em AAAA-MM-DD, valor com ponto ou
            vírgula decimal, tipo RECEITA ou DESPESA, e categoria e conta já cadastradas (pelo nome).
          </p>
          <pre>{EXEMPLO}</pre>
        </details>
      </form>

      <Erro erro={erro} />

      {resultado && (
        <>
          <div className={`alerta ${resultado.importadas > 0 ? "alerta-sucesso" : "alerta-aviso"}`} role="status">
            <strong>
              {resultado.importadas} {resultado.importadas === 1 ? "lançamento importado" : "lançamentos importados"}
            </strong>
            {resultado.rejeitadas.length > 0 &&
              ` · ${resultado.rejeitadas.length} ${resultado.rejeitadas.length === 1 ? "linha rejeitada" : "linhas rejeitadas"}`}
            {resultado.importadas > 0 && (
              <>
                {" "}
                · <Link to="/lancamentos">ver lançamentos</Link>
              </>
            )}
          </div>

          {resultado.rejeitadas.length > 0 && (
            <table className="tabela">
              <thead>
                <tr>
                  <th className="numero">Linha</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {resultado.rejeitadas.map((r) => (
                  <tr key={r.linha}>
                    <td className="numero">{r.linha}</td>
                    <td>{r.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
