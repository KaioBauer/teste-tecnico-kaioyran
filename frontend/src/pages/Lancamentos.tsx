import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import type { Lancamento, Recorrencia } from "../api/tipos";
import { Erro } from "../components/Erro";
import { FormLancamento, FormTransferencia } from "../components/FormLancamento";
import { Icone } from "../components/Icone";
import { LinhaLancamento } from "../components/LinhaLancamento";
import { ListaRecorrencias } from "../components/ListaRecorrencias";
import { Confirmacao } from "../components/Modal";
import { SeletorMes } from "../components/SeletorMes";
import { useToast } from "../components/Toast";
import { useCadastros } from "../hooks/useCadastros";
import { formatarCentavos } from "../lib/dinheiro";
import { hoje, mesAtual, nomeDoMes } from "../lib/datas";
import { agruparTransferencias, somar, type ItemLista } from "../lib/lancamentos";
import "./Lancamentos.css";

type Janela =
  | { tipo: "lancamento"; editando: Lancamento | null }
  | { tipo: "transferencia" }
  | { tipo: "excluir"; item: ItemLista }
  | null;

/** Para buscar sem diferenciar maiúsculas nem acentos. */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function Lancamentos() {
  const { contas, categorias, erro: erroCadastros, carregado } = useCadastros();
  const [parametros, setParametros] = useSearchParams();
  const { toast, mostrar } = useToast();

  const [aba, setAba] = useState<"lancamentos" | "recorrentes">("lancamentos");
  const [mes, setMes] = useState(mesAtual());
  const [busca, setBusca] = useState("");
  const [filtroConta, setFiltroConta] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");

  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [recorrencias, setRecorrencias] = useState<Recorrencia[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<unknown>(null);
  const [janela, setJanela] = useState<Janela>(null);
  const [versao, setVersao] = useState(0); // incrementar = recarregar as listas

  const semCadastros = carregado && (contas.length === 0 || categorias.length === 0);

  useEffect(() => {
    const controle = new AbortController();
    setCarregando(true);
    api
      .get<Lancamento[]>("/transactions", {
        params: { mes, conta: filtroConta || undefined, categoria: filtroCategoria || undefined },
        signal: controle.signal,
      })
      .then(({ data }) => {
        setLancamentos(data);
        setErro(null);
      })
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, [mes, filtroConta, filtroCategoria, versao]);

  useEffect(() => {
    const controle = new AbortController();
    api
      .get<Recorrencia[]>("/recurrences", { signal: controle.signal })
      .then(({ data }) => setRecorrencias(data))
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      });
    return () => controle.abort();
  }, [versao]);

  // "+ Novo lançamento" do dashboard / do celular chega aqui com ?novo=1
  useEffect(() => {
    if (parametros.get("novo") !== "1" || !carregado) return;
    if (!semCadastros) setJanela({ tipo: "lancamento", editando: null });
    setParametros({}, { replace: true });
  }, [parametros, carregado, semCadastros, setParametros]);

  function aoSalvar(mensagem: string) {
    setJanela(null);
    mostrar(mensagem);
    setVersao((v) => v + 1);
  }

  async function excluir(item: ItemLista) {
    if (item.tipo === "transferencia") await api.delete(`/transfers/${item.transferId}`);
    else await api.delete(`/transactions/${item.id}`);
    aoSalvar(item.tipo === "transferencia" ? "Transferência excluída" : "Lançamento excluído");
  }

  const itens = useMemo(() => {
    const termo = normalizar(busca.trim());
    const todos = agruparTransferencias(lancamentos);
    if (!termo) return todos;
    return todos.filter((item) => {
      const texto =
        item.tipo === "transferencia"
          ? `${item.descricao} ${item.origem ?? ""} ${item.destino ?? ""}`
          : `${item.lancamento.descricao} ${item.lancamento.categoria?.nome ?? ""}`;
      return normalizar(texto).includes(termo);
    });
  }, [lancamentos, busca]);

  const grupos = useMemo(() => agruparPorDia(itens), [itens]);
  const receitas = somar(lancamentos, "RECEITA");
  const despesas = somar(lancamentos, "DESPESA");
  const mesNome = nomeDoMes(mes).split(" ")[0];

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Lançamentos</h1>
          <p>Tudo o que entrou e saiu em {mesNome}.</p>
        </div>
        <div className="pagina-acoes">
          <button
            className="btn"
            onClick={() => setJanela({ tipo: "transferencia" })}
            disabled={contas.length < 2}
            title={contas.length < 2 ? "Cadastre pelo menos duas contas" : undefined}
          >
            <Icone nome="lancamentos" tamanho={16} />
            Nova transferência
          </button>
          <button
            className="btn btn-primario"
            onClick={() => setJanela({ tipo: "lancamento", editando: null })}
            disabled={!carregado || semCadastros}
          >
            <Icone nome="mais" tamanho={16} />
            Novo lançamento
          </button>
        </div>
      </header>

      <div className="abas" role="tablist">
        <button
          role="tab"
          aria-selected={aba === "lancamentos"}
          className={aba === "lancamentos" ? "ativa" : ""}
          onClick={() => setAba("lancamentos")}
        >
          Lançamentos
        </button>
        <button
          role="tab"
          aria-selected={aba === "recorrentes"}
          className={aba === "recorrentes" ? "ativa" : ""}
          onClick={() => setAba("recorrentes")}
        >
          Recorrentes <span className="badge">{recorrencias.length}</span>
        </button>
      </div>

      <Erro erro={erroCadastros} />
      {semCadastros && !erroCadastros && (
        <div className="alerta alerta-aviso">
          <Icone nome="alerta" tamanho={16} />
          <span>
            Para lançar, cadastre antes pelo menos uma <Link to="/contas">conta</Link> e uma{" "}
            <Link to="/categorias">categoria</Link>.
          </span>
        </div>
      )}

      {aba === "recorrentes" ? (
        <ListaRecorrencias
          lista={recorrencias}
          onAlterada={(mensagem) => {
            mostrar(mensagem);
            setVersao((v) => v + 1);
          }}
        />
      ) : (
        <>
          <div className="painel resumo">
            <div>
              <span>Receitas</span>
              <strong className="numero valor-receita">{formatarCentavos(receitas)}</strong>
            </div>
            <div>
              <span>Despesas</span>
              <strong className="numero valor-despesa">{formatarCentavos(despesas)}</strong>
            </div>
            <div>
              <span>Saldo</span>
              <strong className="numero">{formatarCentavos(receitas - despesas)}</strong>
            </div>
          </div>

          <div className="filtros">
            <SeletorMes mes={mes} onChange={setMes} />
            <label className="busca">
              <Icone nome="busca" tamanho={16} />
              <input
                type="search"
                placeholder="Buscar por descrição"
                aria-label="Buscar por descrição"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </label>
            <label className="filtro">
              Conta
              <select value={filtroConta} onChange={(e) => setFiltroConta(e.target.value)}>
                <option value="">Todas</option>
                {contas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="filtro">
              Categoria
              <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({c.tipo === "RECEITA" ? "receita" : "despesa"})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <Erro erro={erro} />

          <section className="painel lista-dias">
            {carregando ? (
              <p className="vazio">Carregando...</p>
            ) : grupos.length === 0 ? (
              <p className="vazio">
                {busca ? `Nada encontrado para "${busca}".` : `Nenhum lançamento em ${nomeDoMes(mes)}.`}
              </p>
            ) : (
              grupos.map(([data, doDia]) => (
                <div key={data}>
                  <div className="dia">{rotuloDoDia(data)}</div>
                  {doDia.map((item) => (
                    <LinhaLancamento
                      key={item.id}
                      item={item}
                      acoes={
                        <>
                          {item.tipo === "lancamento" && (
                            <button
                              className="btn-icone"
                              aria-label={`Editar ${item.lancamento.descricao}`}
                              title="Editar"
                              onClick={() => setJanela({ tipo: "lancamento", editando: item.lancamento })}
                            >
                              <Icone nome="editar" tamanho={16} />
                            </button>
                          )}
                          <button
                            className="btn-icone perigo"
                            aria-label={`Excluir ${item.tipo === "lancamento" ? item.lancamento.descricao : "transferência"}`}
                            title="Excluir"
                            onClick={() => setJanela({ tipo: "excluir", item })}
                          >
                            <Icone nome="lixeira" tamanho={16} />
                          </button>
                        </>
                      }
                    />
                  ))}
                </div>
              ))
            )}
          </section>
        </>
      )}

      {janela?.tipo === "lancamento" && (
        <FormLancamento
          contas={contas}
          categorias={categorias}
          inicial={janela.editando}
          onSalvo={aoSalvar}
          onFechar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "transferencia" && (
        <FormTransferencia contas={contas} onSalvo={aoSalvar} onFechar={() => setJanela(null)} />
      )}
      {janela?.tipo === "excluir" && (
        <Confirmacao
          titulo={
            janela.item.tipo === "transferencia"
              ? "Excluir esta transferência?"
              : `Excluir “${janela.item.lancamento.descricao}”?`
          }
          mensagem={
            janela.item.tipo === "transferencia"
              ? "A saída e a entrada serão removidas das duas contas. Essa ação não pode ser desfeita."
              : undefined
          }
          onConfirmar={() => excluir(janela.item)}
          onFechar={() => setJanela(null)}
        />
      )}
      {toast}
    </div>
  );
}

/** Agrupa os itens (já ordenados do mais novo) por data. */
function agruparPorDia(itens: ItemLista[]): [string, ItemLista[]][] {
  const grupos = new Map<string, ItemLista[]>();
  for (const item of itens) {
    const lista = grupos.get(item.data) ?? [];
    lista.push(item);
    grupos.set(item.data, lista);
  }
  return [...grupos];
}

/** "2026-12-24" → "Hoje", "Ontem" ou "Quinta, 24 de dezembro" */
function rotuloDoDia(data: string): string {
  const [ano, mes, dia] = data.split("-").map(Number);
  const d = new Date(ano, mes - 1, dia);
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);

  if (data === hoje()) return "Hoje";
  if (d.toDateString() === ontem.toDateString()) return "Ontem";

  const semana = d.toLocaleDateString("pt-BR", { weekday: "long" }).replace("-feira", "");
  const resto = d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${resto}`;
}
