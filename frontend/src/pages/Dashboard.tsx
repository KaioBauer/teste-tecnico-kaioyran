import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { api } from "../api/client";
import type { Dashboard as DadosDashboard, Lancamento, StatusOrcamento } from "../api/tipos";
import { Erro } from "../components/Erro";
import { Icone } from "../components/Icone";
import { SeletorMes } from "../components/SeletorMes";
import { BarraOrcamento, BadgeStatus } from "../components/Orcamento";
import { LinhaLancamento } from "../components/LinhaLancamento";
import { formatarCentavos } from "../lib/dinheiro";
import { mesAtual, nomeDoMes } from "../lib/datas";
import { agruparTransferencias } from "../lib/lancamentos";
import "./Dashboard.css";

/** Cores da rosca de despesas, na ordem das maiores categorias. */
const CORES = ["#3b82f6", "#f59e0b", "#ec4899", "#06b6d4", "#14b8a6", "#8b5cf6", "#84cc16", "#f97316"];

export function Dashboard() {
  const navigate = useNavigate();
  const [mes, setMes] = useState(mesAtual());
  const [dados, setDados] = useState<DadosDashboard | null>(null);
  const [orcamentos, setOrcamentos] = useState<StatusOrcamento[]>([]);
  const [ultimos, setUltimos] = useState<Lancamento[]>([]);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    const controle = new AbortController();
    const opcoes = { params: { mes }, signal: controle.signal };
    Promise.all([
      api.get<DadosDashboard>("/dashboard", opcoes),
      api.get<StatusOrcamento[]>("/budgets/status", opcoes),
      api.get<Lancamento[]>("/transactions", opcoes),
    ])
      .then(([d, o, l]) => {
        setDados(d.data);
        setOrcamentos(o.data);
        setUltimos(l.data);
        setErro(null);
      })
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      });
    return () => controle.abort();
  }, [mes]);

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Dashboard</h1>
          <p>Como está a saúde do seu mês, num olhar.</p>
        </div>
        <div className="pagina-acoes">
          <SeletorMes mes={mes} onChange={setMes} />
          <button className="btn btn-primario so-desktop" onClick={() => navigate("/lancamentos?novo=1")}>
            <Icone nome="mais" tamanho={16} />
            Novo lançamento
          </button>
        </div>
      </header>

      <Erro erro={erro} />

      {dados && (
        <>
          <Totais dados={dados} />

          <div className="grade-2">
            <DespesasPorCategoria dados={dados} mes={mes} />
            <OrcamentosDoMes orcamentos={orcamentos} mes={mes} />
          </div>

          <section className="painel">
            <div className="painel-topo">
              <h2>Últimos lançamentos</h2>
              <Link to="/lancamentos">Ver todos</Link>
            </div>
            {ultimos.length === 0 ? (
              <p className="vazio">Nenhum lançamento em {nomeDoMes(mes)}.</p>
            ) : (
              <div className="lista-lancamentos">
                {agruparTransferencias(ultimos)
                  .slice(0, 5)
                  .map((item) => (
                    <LinhaLancamento key={item.id} item={item} mostrarData />
                  ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function formatarPercentual(valor: number) {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

// ---------- Cartões de totais ----------

function Totais({ dados }: { dados: DadosDashboard }) {
  const anterior = nomeDoMes(dados.mesAnterior.mes).split(" ")[0];
  const guardado =
    dados.receitasCentavos > 0 && dados.saldoCentavos >= 0
      ? `Você guardou ${formatarPercentual(Math.round((dados.saldoCentavos / dados.receitasCentavos) * 100))}% do que entrou`
      : dados.saldoCentavos < 0
        ? `Você gastou ${formatarCentavos(-dados.saldoCentavos)} a mais do que entrou`
        : "Nenhuma receita neste mês";

  return (
    <div className="grade-3 totais">
      <div className="painel cartao-total">
        <div className="cartao-total-topo">
          <span>Receitas</span>
          <span className="icone-total receita">
            <Icone nome="setaBaixo" tamanho={16} />
          </span>
        </div>
        <strong className="numero">{formatarCentavos(dados.receitasCentavos)}</strong>
        <Variacao valor={dados.variacaoPercentual.receitas} anterior={anterior} subirEhBom />
      </div>

      <div className="painel cartao-total">
        <div className="cartao-total-topo">
          <span>Despesas</span>
          <span className="icone-total despesa">
            <Icone nome="setaCima" tamanho={16} />
          </span>
        </div>
        <strong className="numero">{formatarCentavos(dados.despesasCentavos)}</strong>
        <Variacao valor={dados.variacaoPercentual.despesas} anterior={anterior} subirEhBom={false} />
      </div>

      <div className="painel cartao-total cartao-saldo">
        <div className="cartao-total-topo">
          <span>Saldo do mês</span>
        </div>
        <strong className={`numero ${dados.saldoCentavos < 0 ? "negativo" : ""}`}>
          {formatarCentavos(dados.saldoCentavos)}
        </strong>
        <span className="pilula">{guardado}</span>
      </div>
    </div>
  );
}

function Variacao({ valor, anterior, subirEhBom }: { valor: number | null; anterior: string; subirEhBom: boolean }) {
  if (valor === null) return <span className="pilula">Sem dados em {anterior}</span>;
  if (valor === 0) return <span className="pilula">Sem variação vs {anterior}</span>;
  const bom = valor > 0 === subirEhBom;
  return (
    <span className={`pilula ${bom ? "pilula-boa" : "pilula-ruim"}`}>
      {valor > 0 ? "▲" : "▼"} {formatarPercentual(Math.abs(valor))}% vs {anterior}
    </span>
  );
}

// ---------- Despesas por categoria (rosca) ----------

function DespesasPorCategoria({ dados, mes }: { dados: DadosDashboard; mes: string }) {
  const lista = dados.despesasPorCategoria;
  const total = lista.reduce((soma, c) => soma + c.totalCentavos, 0);

  return (
    <section className="painel">
      <div className="painel-topo">
        <h2>Despesas por categoria</h2>
        {total > 0 && <span className="muted">Total {formatarCentavos(total)}</span>}
      </div>
      {lista.length === 0 ? (
        <p className="vazio">Nenhuma despesa em {nomeDoMes(mes)}.</p>
      ) : (
        <div className="rosca">
          <div className="rosca-grafico">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={lista}
                  dataKey="totalCentavos"
                  nameKey="categoria"
                  innerRadius="68%"
                  outerRadius="100%"
                  paddingAngle={1.5}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {lista.map((c, i) => (
                    <Cell key={c.categoryId} fill={CORES[i % CORES.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatarCentavos(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="rosca-centro">
              <small>
                {lista.length} {lista.length === 1 ? "categoria" : "categorias"}
              </small>
              <strong>{formatarCentavos(total).replace(/,\d{2}$/, "")}</strong>
            </div>
          </div>
          <ul className="rosca-legenda">
            {lista.map((c, i) => (
              <li key={c.categoryId}>
                <span className="ponto" style={{ background: CORES[i % CORES.length] }} />
                <span className="nome">{c.categoria}</span>
                <span className="muted">{Math.round((c.totalCentavos / total) * 100)}%</span>
                <strong className="numero">{formatarCentavos(c.totalCentavos)}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// ---------- Orçamentos do mês ----------

function OrcamentosDoMes({ orcamentos, mes }: { orcamentos: StatusOrcamento[]; mes: string }) {
  const estourados = orcamentos.filter((o) => o.status === "ESTOURADO");
  const alerta = orcamentos.filter((o) => o.status === "ALERTA_80");
  const atencao = estourados.length + alerta.length;

  const partes = [
    ...estourados.map((o) => `${o.categoria} passou do limite`),
    ...alerta.map((o) => `${o.categoria} já usou ${formatarPercentual(o.percentual)}%`),
  ];

  return (
    <section className="painel">
      <div className="painel-topo">
        <h2>Orçamentos do mês</h2>
        <Link to="/orcamentos">Gerenciar</Link>
      </div>

      {orcamentos.length === 0 ? (
        <p className="vazio">
          Nenhum orçamento definido para {nomeDoMes(mes)}. <Link to="/orcamentos">Definir agora</Link>
        </p>
      ) : (
        <div className="orcamentos-lista">
          {atencao > 0 && (
            <div className={`alerta ${estourados.length ? "alerta-erro" : "alerta-aviso"}`} role="alert">
              <Icone nome="alerta" tamanho={16} />
              <span>
                <strong>
                  {atencao} {atencao === 1 ? "orçamento pede" : "orçamentos pedem"} atenção.
                </strong>{" "}
                {juntar(partes)}.
              </span>
            </div>
          )}

          {orcamentos.map((o) => (
            <div key={o.budgetId} className="orcamento-linha">
              <div className="orcamento-linha-topo">
                <strong>{o.categoria}</strong>
                <BadgeStatus status={o.status} />
              </div>
              <BarraOrcamento orcamento={o} />
              <div className="orcamento-linha-rodape">
                <span className="muted">
                  {formatarCentavos(o.gasto)} de {formatarCentavos(o.limite)} · {formatarPercentual(o.percentual)}%
                </span>
                {o.gasto > o.limite ? (
                  <strong className="texto-ESTOURADO">{formatarCentavos(o.gasto - o.limite)} acima</strong>
                ) : (
                  <span className={`texto-${o.status}`}>Restam {formatarCentavos(o.limite - o.gasto)}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** ["a", "b", "c"] → "a, b e c" */
function juntar(partes: string[]) {
  return partes.length <= 1 ? (partes[0] ?? "") : `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`;
}
