import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import type { Dashboard as DadosDashboard, StatusOrcamento } from "../api/tipos";
import { Erro } from "../components/Erro";
import { SeletorMes } from "../components/SeletorMes";
import { formatarCentavos } from "../lib/dinheiro";
import { mesAtual, nomeDoMes } from "../lib/datas";
import "../styles/telas.css";

export function Dashboard() {
  const [mes, setMes] = useState(mesAtual());
  const [dados, setDados] = useState<DadosDashboard | null>(null);
  const [orcamentos, setOrcamentos] = useState<StatusOrcamento[]>([]);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    const controle = new AbortController();
    Promise.all([
      api.get<DadosDashboard>("/dashboard", { params: { mes }, signal: controle.signal }),
      api.get<StatusOrcamento[]>("/budgets/status", { params: { mes }, signal: controle.signal }),
    ])
      .then(([d, o]) => {
        setDados(d.data);
        setOrcamentos(o.data);
        setErro(null);
      })
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      });
    return () => controle.abort();
  }, [mes]);

  const emAlerta = orcamentos.filter((o) => o.status !== "OK");

  return (
    <section className="tela">
      <div className="tela-topo">
        <h1>Dashboard</h1>
        <SeletorMes mes={mes} onChange={setMes} />
      </div>

      <Erro erro={erro} />

      {dados && (
        <>
          {emAlerta.length > 0 && (
            <div
              className={`alerta ${emAlerta.some((o) => o.status === "ESTOURADO") ? "alerta-erro" : "alerta-aviso"}`}
              role="alert"
            >
              <strong>Atenção ao orçamento:</strong>{" "}
              {emAlerta
                .map((o) => `${o.categoria} (${formatarPercentual(o.percentual)}%)`)
                .join(", ")}
            </div>
          )}

          <div className="cards">
            <CardTotal
              titulo="Receitas"
              valor={dados.receitasCentavos}
              classe="valor-receita"
              variacao={dados.variacaoPercentual.receitas}
              mesAnterior={dados.mesAnterior.mes}
            />
            <CardTotal
              titulo="Despesas"
              valor={dados.despesasCentavos}
              classe="valor-despesa"
              variacao={dados.variacaoPercentual.despesas}
              mesAnterior={dados.mesAnterior.mes}
            />
            <CardTotal
              titulo="Saldo do mês"
              valor={dados.saldoCentavos}
              classe={dados.saldoCentavos >= 0 ? "valor-receita" : "valor-despesa"}
              variacao={dados.variacaoPercentual.saldo}
              mesAnterior={dados.mesAnterior.mes}
            />
          </div>

          <div className="painel">
            <h2>Despesas por categoria</h2>
            {dados.despesasPorCategoria.length === 0 ? (
              <p className="vazio">Nenhuma despesa em {nomeDoMes(mes)}.</p>
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(160, dados.despesasPorCategoria.length * 44)}>
                <BarChart
                  data={dados.despesasPorCategoria}
                  layout="vertical"
                  margin={{ top: 0, right: 24, bottom: 0, left: 8 }}
                >
                  <CartesianGrid horizontal={false} stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    tickFormatter={(v: number) => formatarCentavos(v).replace(/,\d{2}$/, "")}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="categoria"
                    width={110}
                    tick={{ fontSize: 13, fill: "#334155" }}
                  />
                  <Tooltip
                    formatter={(v) => [formatarCentavos(Number(v)), "Total"]}
                    cursor={{ fill: "#f1f5f9" }}
                  />
                  <Bar dataKey="totalCentavos" fill="#2563eb" radius={[0, 4, 4, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="painel">
            <div className="tela-topo">
              <h2>Orçamentos do mês</h2>
              <Link to="/orcamentos">Gerenciar orçamentos</Link>
            </div>
            {orcamentos.length === 0 ? (
              <p className="vazio">Nenhum orçamento definido para {nomeDoMes(mes)}.</p>
            ) : (
              orcamentos.map((o) => <BarraOrcamento key={o.budgetId} orcamento={o} />)
            )}
          </div>
        </>
      )}
    </section>
  );
}

function formatarPercentual(valor: number) {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

type CardTotalProps = {
  titulo: string;
  valor: number;
  classe: string;
  variacao: number | null;
  mesAnterior: string;
};

function CardTotal({ titulo, valor, classe, variacao, mesAnterior }: CardTotalProps) {
  const nomeAnterior = nomeDoMes(mesAnterior).split(" ")[0];
  return (
    <div className="card-total">
      <span>{titulo}</span>
      <strong className={classe}>{formatarCentavos(valor)}</strong>
      <small>
        {variacao === null
          ? `sem dados em ${nomeAnterior}`
          : `${variacao > 0 ? "▲" : variacao < 0 ? "▼" : "="} ${formatarPercentual(Math.abs(variacao))}% vs ${nomeAnterior}`}
      </small>
    </div>
  );
}

const textoStatus = { OK: "Dentro do limite", ALERTA_80: "Atenção: 80% atingido", ESTOURADO: "Limite estourado" };

function BarraOrcamento({ orcamento: o }: { orcamento: StatusOrcamento }) {
  return (
    <div className="orcamento">
      <div className="orcamento-topo">
        <span>
          <strong>{o.categoria}</strong> · {formatarCentavos(o.gasto)} de {formatarCentavos(o.limite)}
        </span>
        <span className={`texto-status-${o.status}`}>
          {formatarPercentual(o.percentual)}% · {textoStatus[o.status]}
        </span>
      </div>
      <div
        className="barra"
        role="progressbar"
        aria-valuenow={o.percentual}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Orçamento de ${o.categoria}`}
      >
        <div className={`status-${o.status}`} style={{ width: `${Math.min(o.percentual, 100)}%` }} />
      </div>
    </div>
  );
}
