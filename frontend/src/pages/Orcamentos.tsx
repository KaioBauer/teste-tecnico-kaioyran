import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { Orcamento } from "../api/tipos";
import { Erro } from "../components/Erro";
import { SeletorMes } from "../components/SeletorMes";
import { useCadastros } from "../hooks/useCadastros";
import { centavosParaTexto, formatarCentavos, reaisParaCentavos } from "../lib/dinheiro";
import { mesAtual, nomeDoMes } from "../lib/datas";
import "../styles/telas.css";

/** Limite mensal de gasto por categoria de despesa. */
export function Orcamentos() {
  const { categorias, erro: erroCadastros } = useCadastros();
  const despesas = categorias.filter((c) => c.tipo === "DESPESA");

  const [mes, setMes] = useState(mesAtual());
  const [lista, setLista] = useState<Orcamento[]>([]);
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState<unknown>(null);

  const [editando, setEditando] = useState<Orcamento | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [limite, setLimite] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const controle = new AbortController();
    api
      .get<Orcamento[]>("/budgets", { params: { mes }, signal: controle.signal })
      .then(({ data }) => setLista(data))
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      });
    return () => controle.abort();
  }, [mes, versao]);

  function limpar() {
    setEditando(null);
    setCategoryId("");
    setLimite("");
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const limiteCentavos = reaisParaCentavos(limite);
    if (!limiteCentavos) {
      setErro("Limite inválido. Use o formato 500,00");
      return;
    }

    setErro(null);
    setEnviando(true);
    const corpo = { categoryId, mes, limiteCentavos };
    try {
      if (editando) await api.put(`/budgets/${editando.id}`, corpo);
      else await api.post("/budgets", corpo);
      limpar();
      setVersao((v) => v + 1);
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  async function excluir(o: Orcamento) {
    if (!window.confirm(`Excluir o orçamento de ${o.categoria.nome}?`)) return;
    setErro(null);
    try {
      await api.delete(`/budgets/${o.id}`);
      if (editando?.id === o.id) limpar();
      setVersao((v) => v + 1);
    } catch (e) {
      setErro(e);
    }
  }

  return (
    <section className="tela">
      <div className="tela-topo">
        <h1>Orçamentos</h1>
        <SeletorMes
          mes={mes}
          onChange={(m) => {
            setMes(m);
            limpar();
          }}
        />
      </div>

      <Erro erro={erroCadastros} />

      <form className="painel" onSubmit={salvar}>
        <h2>
          {editando ? `Editar orçamento de ${editando.categoria.nome}` : `Novo orçamento para ${nomeDoMes(mes)}`}
        </h2>
        <div className="formulario">
          <label>
            Categoria de despesa
            <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="" disabled>
                Selecione
              </option>
              {despesas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Limite (R$)
            <input
              required
              inputMode="decimal"
              placeholder="0,00"
              value={limite}
              onChange={(e) => setLimite(e.target.value)}
            />
          </label>
          <div className="formulario-acoes">
            <button type="submit" className="btn btn-primario" disabled={enviando}>
              {editando ? "Atualizar" : "Salvar"}
            </button>
            {editando && (
              <button type="button" className="btn" onClick={limpar}>
                Cancelar
              </button>
            )}
          </div>
        </div>
        <p className="muted">O dashboard avisa quando o gasto chega a 80% e a 100% do limite.</p>
      </form>

      <Erro erro={erro} />

      {lista.length === 0 ? (
        <p className="vazio">Nenhum orçamento em {nomeDoMes(mes)}.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Categoria</th>
              <th className="numero">Limite</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((o) => (
              <tr key={o.id}>
                <td>{o.categoria.nome}</td>
                <td className="numero">{formatarCentavos(o.limiteCentavos)}</td>
                <td>
                  <button
                    className="btn-link"
                    onClick={() => {
                      setEditando(o);
                      setCategoryId(o.categoria.id);
                      setLimite(centavosParaTexto(o.limiteCentavos));
                    }}
                  >
                    Editar
                  </button>
                  <button className="btn-link perigo" onClick={() => excluir(o)}>
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
