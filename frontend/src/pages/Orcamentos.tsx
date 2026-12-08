import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Categoria, StatusOrcamento } from "../api/tipos";
import { Avatar } from "../components/Avatar";
import { Erro } from "../components/Erro";
import { Icone } from "../components/Icone";
import { Menu } from "../components/Menu";
import { Confirmacao, Modal } from "../components/Modal";
import { BadgeStatus, BarraOrcamento } from "../components/Orcamento";
import { SeletorMes } from "../components/SeletorMes";
import { useToast } from "../components/Toast";
import { useCadastros } from "../hooks/useCadastros";
import { centavosParaTexto, formatarCentavos, reaisParaCentavos } from "../lib/dinheiro";
import { mesAtual, nomeDoMes } from "../lib/datas";
import "./Orcamentos.css";

type Janela = { tipo: "form"; editando: StatusOrcamento | null } | { tipo: "excluir"; orcamento: StatusOrcamento } | null;

/** Limite mensal de gasto por categoria de despesa. */
export function Orcamentos() {
  const { categorias, erro: erroCadastros, carregado } = useCadastros();
  const despesas = categorias.filter((c) => c.tipo === "DESPESA");
  const { toast, mostrar } = useToast();

  const [mes, setMes] = useState(mesAtual());
  const [lista, setLista] = useState<StatusOrcamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState<unknown>(null);
  const [janela, setJanela] = useState<Janela>(null);

  useEffect(() => {
    const controle = new AbortController();
    setCarregando(true);
    api
      .get<StatusOrcamento[]>("/budgets/status", { params: { mes }, signal: controle.signal })
      .then(({ data }) => {
        setLista(data);
        setErro(null);
      })
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e);
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, [mes, versao]);

  function aoSalvar(mensagem: string) {
    setJanela(null);
    mostrar(mensagem);
    setVersao((v) => v + 1);
  }

  const semOrcamento = despesas.filter((c) => !lista.some((o) => o.categoryId === c.id));
  const planejado = lista.reduce((s, o) => s + o.limite, 0);
  const gasto = lista.reduce((s, o) => s + o.gasto, 0);
  const contagem = (status: StatusOrcamento["status"]) => lista.filter((o) => o.status === status).length;

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Orçamentos</h1>
          <p>Avisamos quando o gasto chega a 80% e a 100% do limite.</p>
        </div>
        <div className="pagina-acoes">
          <SeletorMes mes={mes} onChange={setMes} />
          <button
            className="btn btn-primario"
            disabled={!carregado || semOrcamento.length === 0}
            title={carregado && semOrcamento.length === 0 ? "Todas as categorias de despesa já têm orçamento" : undefined}
            onClick={() => setJanela({ tipo: "form", editando: null })}
          >
            <Icone nome="mais" tamanho={16} />
            Novo orçamento
          </button>
        </div>
      </header>

      <Erro erro={erroCadastros} />
      <Erro erro={erro} />

      {carregado && despesas.length === 0 && (
        <div className="alerta alerta-aviso">
          <Icone nome="alerta" tamanho={16} />
          <span>
            Cadastre uma <Link to="/categorias">categoria de despesa</Link> para definir um orçamento.
          </span>
        </div>
      )}

      <div className="grade-3">
        <div className="painel resumo-orcamento">
          <span>Planejado no mês</span>
          <strong className="numero">{formatarCentavos(planejado)}</strong>
        </div>
        <div className="painel resumo-orcamento">
          <span>Gasto nessas categorias</span>
          <strong className="numero">{formatarCentavos(gasto)}</strong>
        </div>
        <div className="painel resumo-orcamento">
          <span>Status</span>
          <div className="status-badges">
            {lista.length === 0 ? (
              <span className="muted">Nenhum orçamento</span>
            ) : (
              <>
                {contagem("ESTOURADO") > 0 && (
                  <span className="badge badge-vermelho">{contagem("ESTOURADO")} estourado</span>
                )}
                {contagem("ALERTA_80") > 0 && (
                  <span className="badge badge-amarelo">{contagem("ALERTA_80")} em atenção</span>
                )}
                {contagem("OK") > 0 && <span className="badge badge-verde">{contagem("OK")} ok</span>}
              </>
            )}
          </div>
        </div>
      </div>

      {!carregando && (
        <div className="grade-3">
          {lista.map((o) => (
            <CartaoOrcamento
              key={o.budgetId}
              orcamento={o}
              onEditar={() => setJanela({ tipo: "form", editando: o })}
              onExcluir={() => setJanela({ tipo: "excluir", orcamento: o })}
            />
          ))}

          {semOrcamento.length > 0 && (
            <button className="cartao-adicionar" onClick={() => setJanela({ tipo: "form", editando: null })}>
              <span className="mais">
                <Icone nome="mais" tamanho={16} />
              </span>
              Definir limite para {lista.length ? "outra categoria" : "uma categoria"}
              <small>{textoSemOrcamento(semOrcamento)}</small>
            </button>
          )}
        </div>
      )}

      {janela?.tipo === "form" && (
        <FormOrcamento
          mes={mes}
          editando={janela.editando}
          categorias={janela.editando ? despesas : semOrcamento}
          onSalvo={aoSalvar}
          onFechar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "excluir" && (
        <Confirmacao
          titulo={`Excluir o orçamento de ${janela.orcamento.categoria}?`}
          mensagem={`O limite de ${nomeDoMes(mes)} deixa de existir. Os lançamentos não são afetados.`}
          onConfirmar={async () => {
            await api.delete(`/budgets/${janela.orcamento.budgetId}`);
            aoSalvar("Orçamento excluído");
          }}
          onFechar={() => setJanela(null)}
        />
      )}
      {toast}
    </div>
  );
}

function textoSemOrcamento(categorias: Categoria[]) {
  const nomes = categorias.map((c) => c.nome);
  const lista = nomes.length <= 1 ? nomes[0] : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
  return `${lista} ainda ${nomes.length === 1 ? "não tem" : "não têm"} orçamento`;
}

function formatarPercentual(valor: number) {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
}

type CartaoProps = { orcamento: StatusOrcamento; onEditar: () => void; onExcluir: () => void };

function CartaoOrcamento({ orcamento: o, onEditar, onExcluir }: CartaoProps) {
  return (
    <div className="painel cartao-orcamento">
      <div className="cartao-orcamento-topo">
        <Avatar nome={o.categoria} />
        <div>
          <strong>{o.categoria}</strong>
          <BadgeStatus status={o.status} />
        </div>
        <Menu
          rotulo={`Ações do orçamento de ${o.categoria}`}
          opcoes={[
            { texto: "Editar limite", icone: "editar", onClick: onEditar },
            { texto: "Excluir", icone: "lixeira", perigo: true, onClick: onExcluir },
          ]}
        />
      </div>

      <div className="cartao-orcamento-valores">
        <span>
          <strong className="numero">{formatarCentavos(o.gasto)}</strong>{" "}
          <small className="muted">de {formatarCentavos(o.limite)}</small>
        </span>
        <strong className={`texto-${o.status}`}>{formatarPercentual(o.percentual)}%</strong>
      </div>

      <BarraOrcamento orcamento={o} />

      <small className={o.status === "OK" ? "muted" : `texto-${o.status}`}>
        {o.gasto > o.limite
          ? `Passou ${formatarCentavos(o.gasto - o.limite)} do limite`
          : o.status === "ALERTA_80"
            ? `Restam ${formatarCentavos(o.limite - o.gasto)} até o fim do mês`
            : `Restam ${formatarCentavos(o.limite - o.gasto)}`}
      </small>
    </div>
  );
}

type FormProps = {
  mes: string;
  editando: StatusOrcamento | null;
  categorias: Categoria[];
  onSalvo: (mensagem: string) => void;
  onFechar: () => void;
};

function FormOrcamento({ mes, editando, categorias, onSalvo, onFechar }: FormProps) {
  const [categoryId, setCategoryId] = useState(editando?.categoryId ?? categorias[0]?.id ?? "");
  const [limite, setLimite] = useState(editando ? centavosParaTexto(editando.limite) : "");
  const [erroLimite, setErroLimite] = useState("");
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const limiteCentavos = reaisParaCentavos(limite);
    if (!limiteCentavos) {
      setErroLimite(limite.trim() ? "Limite inválido. Use o formato 500,00." : "Informe o limite.");
      return;
    }
    setErroLimite("");
    setErro(null);
    setEnviando(true);
    const corpo = { categoryId, mes, limiteCentavos };
    try {
      if (editando) await api.put(`/budgets/${editando.budgetId}`, corpo);
      else await api.post("/budgets", corpo);
      onSalvo(editando ? "Orçamento atualizado" : "Orçamento criado");
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={editando ? `Limite de ${editando.categoria}` : "Novo orçamento"}
      onFechar={onFechar}
      onEnviar={salvar}
      rodape={
        <>
          <button type="button" className="btn" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : editando ? "Salvar" : "Criar orçamento"}
          </button>
        </>
      }
    >
      <div className="form-coluna">
        <label className="campo">
          Categoria de despesa
          <select value={categoryId} disabled={Boolean(editando)} onChange={(e) => setCategoryId(e.target.value)}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <label className={`campo${erroLimite ? " invalido" : ""}`}>
          Limite em {nomeDoMes(mes)} (R$)
          <input
            inputMode="decimal"
            placeholder="0,00"
            autoFocus
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
          />
          {erroLimite && <span className="campo-erro">{erroLimite}</span>}
        </label>
        <Erro erro={erro} />
      </div>
    </Modal>
  );
}
