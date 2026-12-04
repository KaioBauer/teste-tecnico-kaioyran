import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Categoria, Conta, Lancamento } from "../api/tipos";
import { Erro } from "../components/Erro";
import { SeletorMes } from "../components/SeletorMes";
import { ListaRecorrencias } from "../components/ListaRecorrencias";
import { useCadastros } from "../hooks/useCadastros";
import { centavosParaTexto, formatarCentavos, reaisParaCentavos } from "../lib/dinheiro";
import { formatarData, hoje, mesAtual } from "../lib/datas";
import "../styles/telas.css";

type Formulario = { tipo: "lancamento"; editando: Lancamento | null } | { tipo: "transferencia" } | null;

export function Lancamentos() {
  const { contas, categorias, erro: erroCadastros } = useCadastros();

  const [mes, setMes] = useState(mesAtual());
  const [filtroConta, setFiltroConta] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");

  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<unknown>(null);
  const [sucesso, setSucesso] = useState("");
  const [formulario, setFormulario] = useState<Formulario>(null);
  const [versao, setVersao] = useState(0); // incrementar = recarregar a lista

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
    if (!sucesso) return;
    const timer = window.setTimeout(() => setSucesso(""), 3000);
    return () => window.clearTimeout(timer);
  }, [sucesso]);

  function aoSalvar(mensagem: string) {
    setFormulario(null);
    setSucesso(mensagem);
    setVersao((v) => v + 1);
  }

  async function excluir(l: Lancamento) {
    const transferencia = Boolean(l.transferId);
    const pergunta = transferencia
      ? "Excluir esta transferência? As duas pernas (saída e entrada) serão removidas."
      : `Excluir "${l.descricao}"?`;
    if (!window.confirm(pergunta)) return;

    setErro(null);
    try {
      await api.delete(transferencia ? `/transfers/${l.transferId}` : `/transactions/${l.id}`);
      aoSalvar(transferencia ? "Transferência excluída" : "Lançamento excluído");
    } catch (e) {
      setErro(e);
    }
  }

  const receitas = somar(lancamentos, "RECEITA");
  const despesas = somar(lancamentos, "DESPESA");
  const semCadastros = contas.length === 0 || categorias.length === 0;

  return (
    <section className="tela">
      <div className="tela-topo">
        <h1>Lançamentos</h1>
        <div className="acoes">
          <button
            className="btn btn-primario"
            onClick={() => setFormulario({ tipo: "lancamento", editando: null })}
            disabled={semCadastros}
          >
            Novo lançamento
          </button>
          <button
            className="btn"
            onClick={() => setFormulario({ tipo: "transferencia" })}
            disabled={contas.length < 2}
          >
            Nova transferência
          </button>
        </div>
      </div>

      <Erro erro={erroCadastros} />
      {semCadastros && !erroCadastros && (
        <div className="alerta alerta-aviso">
          Para lançar, cadastre antes pelo menos uma <Link to="/contas">conta</Link> e uma{" "}
          <Link to="/categorias">categoria</Link>.
        </div>
      )}

      {formulario?.tipo === "lancamento" && (
        <FormLancamento
          key={formulario.editando?.id ?? "novo"}
          contas={contas}
          categorias={categorias}
          inicial={formulario.editando}
          onSalvo={aoSalvar}
          onCancelar={() => setFormulario(null)}
        />
      )}
      {formulario?.tipo === "transferencia" && (
        <FormTransferencia contas={contas} onSalvo={aoSalvar} onCancelar={() => setFormulario(null)} />
      )}

      {sucesso && (
        <div className="alerta alerta-sucesso" role="status">
          {sucesso}
        </div>
      )}

      <div className="filtros">
        <SeletorMes mes={mes} onChange={setMes} />
        <label>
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
        <label>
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

      {carregando ? (
        <p className="vazio">Carregando...</p>
      ) : lancamentos.length === 0 ? (
        <p className="vazio">Nenhum lançamento encontrado neste mês.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th>Categoria</th>
              <th>Conta</th>
              <th className="numero">Valor</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lancamentos.map((l) => (
              <tr key={l.id}>
                <td>{formatarData(l.data)}</td>
                <td>
                  {l.descricao}
                  {l.recurrenceId && <span className="etiqueta etiqueta-recorrente">Recorrente</span>}
                </td>
                <td>{l.transferId ? <span className="etiqueta">Transferência</span> : l.categoria?.nome}</td>
                <td>{l.conta.nome}</td>
                <td className={`numero ${classeDoValor(l)}`}>{valorComSinal(l)}</td>
                <td>
                  {!l.transferId && (
                    <button
                      className="btn-link"
                      onClick={() => setFormulario({ tipo: "lancamento", editando: l })}
                    >
                      Editar
                    </button>
                  )}
                  <button className="btn-link perigo" onClick={() => excluir(l)}>
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4}>
                Receitas <span className="valor-receita">{formatarCentavos(receitas)}</span> · Despesas{" "}
                <span className="valor-despesa">{formatarCentavos(despesas)}</span>
              </td>
              <td className="numero">{formatarCentavos(receitas - despesas)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      )}

      <ListaRecorrencias versao={versao} onAlterada={() => setVersao((v) => v + 1)} />
    </section>
  );
}

function somar(lancamentos: Lancamento[], tipo: "RECEITA" | "DESPESA") {
  return lancamentos.filter((l) => l.tipo === tipo).reduce((total, l) => total + l.valorCentavos, 0);
}

function classeDoValor(l: Lancamento) {
  if (l.tipo === "RECEITA") return "valor-receita";
  if (l.tipo === "DESPESA") return "valor-despesa";
  return "valor-transferencia";
}

function valorComSinal(l: Lancamento) {
  const sinal = l.tipo === "RECEITA" || l.tipo === "TRANSF_ENTRADA" ? "+ " : "− ";
  return sinal + formatarCentavos(l.valorCentavos);
}

/** Lê o campo de valor; devolve centavos ou uma mensagem de erro. */
function lerValor(texto: string): number | string {
  const centavos = reaisParaCentavos(texto);
  if (centavos === null) return "Valor inválido. Use o formato 12,50";
  if (centavos <= 0) return "O valor deve ser maior que zero";
  return centavos;
}

// ---------- Formulário de lançamento (criar/editar) ----------

type FormLancamentoProps = {
  contas: Conta[];
  categorias: Categoria[];
  inicial: Lancamento | null;
  onSalvo: (mensagem: string) => void;
  onCancelar: () => void;
};

function FormLancamento({ contas, categorias, inicial, onSalvo, onCancelar }: FormLancamentoProps) {
  const [tipo, setTipo] = useState<"RECEITA" | "DESPESA">(inicial?.tipo === "RECEITA" ? "RECEITA" : "DESPESA");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valor, setValor] = useState(inicial ? centavosParaTexto(inicial.valorCentavos) : "");
  const [data, setData] = useState(inicial?.data ?? hoje());
  const [accountId, setAccountId] = useState(inicial?.conta.id ?? contas[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(inicial?.categoria?.id ?? "");
  const [repetir, setRepetir] = useState(false);
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  const categoriasDoTipo = categorias.filter((c) => c.tipo === tipo);
  const categoriaValida = categoriasDoTipo.some((c) => c.id === categoryId);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const valorCentavos = lerValor(valor);
    if (typeof valorCentavos === "string") {
      setErro(valorCentavos);
      return;
    }

    const diaDoMes = Number(data.slice(8, 10));
    if (repetir && diaDoMes > 28) {
      setErro("Para repetir todo mês, escolha um dia entre 1 e 28");
      return;
    }

    setErro(null);
    setEnviando(true);
    const corpo = { tipo, descricao, valorCentavos, data, accountId, categoryId };
    try {
      if (inicial) {
        await api.put(`/transactions/${inicial.id}`, corpo);
        onSalvo("Lançamento atualizado");
      } else if (repetir) {
        // A recorrência gera o lançamento deste mês e dos próximos ao consultar cada mês
        const { data: _, ...semData } = corpo;
        await api.post("/recurrences", { ...semData, diaDoMes, inicio: data.slice(0, 7) });
        onSalvo(`Lançamento recorrente criado: todo dia ${diaDoMes}`);
      } else {
        await api.post("/transactions", corpo);
        onSalvo("Lançamento criado");
      }
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="painel" onSubmit={salvar}>
      <h2>{inicial ? "Editar lançamento" : "Novo lançamento"}</h2>
      <div className="formulario">
        <label>
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as "RECEITA" | "DESPESA")}>
            <option value="DESPESA">Despesa</option>
            <option value="RECEITA">Receita</option>
          </select>
        </label>
        <label className="largo">
          Descrição
          <input required maxLength={200} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </label>
        <label>
          Valor (R$)
          <input
            required
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </label>
        <label>
          Data
          <input type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        <label>
          Conta
          <select required value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {contas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Categoria
          <select
            required
            value={categoriaValida ? categoryId : ""}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="" disabled>
              Selecione
            </option>
            {categoriasDoTipo.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        {!inicial && (
          <label className="checkbox largo">
            <input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} />
            Repetir todo mês (no mesmo dia, a partir deste mês)
          </label>
        )}
        <div className="formulario-acoes">
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : "Salvar"}
          </button>
          <button type="button" className="btn" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </div>
      <Erro erro={erro} />
    </form>
  );
}

// ---------- Formulário de transferência ----------

type FormTransferenciaProps = {
  contas: Conta[];
  onSalvo: (mensagem: string) => void;
  onCancelar: () => void;
};

function FormTransferencia({ contas, onSalvo, onCancelar }: FormTransferenciaProps) {
  const [contaOrigemId, setOrigem] = useState(contas[0]?.id ?? "");
  const [contaDestinoId, setDestino] = useState(contas[1]?.id ?? "");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(hoje());
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const valorCentavos = lerValor(valor);
    if (typeof valorCentavos === "string") {
      setErro(valorCentavos);
      return;
    }

    setErro(null);
    setEnviando(true);
    try {
      await api.post("/transfers", {
        contaOrigemId,
        contaDestinoId,
        valorCentavos,
        data,
        descricao: descricao.trim() || undefined,
      });
      onSalvo("Transferência registrada");
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="painel" onSubmit={salvar}>
      <h2>Nova transferência</h2>
      <div className="formulario">
        <label>
          De (origem)
          <select value={contaOrigemId} onChange={(e) => setOrigem(e.target.value)}>
            {contas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Para (destino)
          <select value={contaDestinoId} onChange={(e) => setDestino(e.target.value)}>
            {contas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Valor (R$)
          <input
            required
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </label>
        <label>
          Data
          <input type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        <label className="largo">
          Descrição (opcional)
          <input maxLength={200} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </label>
        <div className="formulario-acoes">
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : "Transferir"}
          </button>
          <button type="button" className="btn" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </div>
      <p className="muted">Transferências não contam como receita nem despesa.</p>
      <Erro erro={erro} />
    </form>
  );
}
