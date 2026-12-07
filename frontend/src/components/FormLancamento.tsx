import { useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { Categoria, Conta, Lancamento } from "../api/tipos";
import { centavosParaTexto, reaisParaCentavos } from "../lib/dinheiro";
import { hoje } from "../lib/datas";
import { Erro } from "./Erro";
import { Gaveta } from "./Modal";

/** Lê o campo de valor; devolve centavos ou a mensagem de erro. */
function lerValor(texto: string): number | string {
  if (!texto.trim()) return "Informe o valor.";
  const centavos = reaisParaCentavos(texto);
  if (centavos === null) return "Valor inválido. Use o formato 12,50.";
  if (centavos <= 0) return "O valor deve ser maior que zero.";
  return centavos;
}

type CampoValorProps = {
  valor: string;
  onChange: (v: string) => void;
  erro?: string;
  cor: "despesa" | "receita" | "neutro";
};

/** Caixa grande do valor ("R$ 52,00"), colorida pelo tipo. */
function CampoValor({ valor, onChange, erro, cor }: CampoValorProps) {
  return (
    <div>
      <label className={`caixa-valor ${cor}${erro ? " invalido" : ""}`}>
        <span>Valor</span>
        <div>
          <small>R$</small>
          <input
            inputMode="decimal"
            placeholder="0,00"
            autoFocus
            value={valor}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={Boolean(erro)}
          />
        </div>
      </label>
      {erro && <span className="campo-erro">{erro}</span>}
    </div>
  );
}

// ---------- Lançamento (criar/editar) ----------

type FormLancamentoProps = {
  contas: Conta[];
  categorias: Categoria[];
  inicial: Lancamento | null;
  onSalvo: (mensagem: string) => void;
  onFechar: () => void;
};

type Erros = { valor?: string; descricao?: string; categoria?: string; data?: string };

export function FormLancamento({ contas, categorias, inicial, onSalvo, onFechar }: FormLancamentoProps) {
  const [tipo, setTipo] = useState<"RECEITA" | "DESPESA">(inicial?.tipo === "RECEITA" ? "RECEITA" : "DESPESA");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valor, setValor] = useState(inicial ? centavosParaTexto(inicial.valorCentavos) : "");
  const [data, setData] = useState(inicial?.data ?? hoje());
  const [accountId, setAccountId] = useState(inicial?.conta.id ?? contas[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(inicial?.categoria?.id ?? "");
  const [repetir, setRepetir] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  const categoriasDoTipo = categorias.filter((c) => c.tipo === tipo);
  const categoriaValida = categoriasDoTipo.some((c) => c.id === categoryId);
  const nomeTipo = tipo === "RECEITA" ? "receita" : "despesa";

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const valorCentavos = lerValor(valor);
    const diaDoMes = Number(data.slice(8, 10));
    const novos: Erros = {
      valor: typeof valorCentavos === "string" ? valorCentavos : undefined,
      descricao: descricao.trim() ? undefined : "Informe a descrição.",
      categoria: categoriaValida ? undefined : `Escolha uma categoria de ${nomeTipo}.`,
      data: !data
        ? "Informe a data."
        : repetir && diaDoMes > 28
          ? "Para repetir todo mês, escolha um dia entre 1 e 28."
          : undefined,
    };
    setErros(novos);
    if (Object.values(novos).some(Boolean) || typeof valorCentavos === "string") return;

    setErro(null);
    setEnviando(true);
    const corpo = { tipo, descricao: descricao.trim(), valorCentavos, data, accountId, categoryId };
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
    <Gaveta
      titulo={inicial ? "Editar lançamento" : "Novo lançamento"}
      onFechar={onFechar}
      onEnviar={salvar}
      rodape={
        <>
          <button type="button" className="btn" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : "Salvar lançamento"}
          </button>
        </>
      }
    >
      <div className="form-coluna">
        <div className="segmentado" role="radiogroup" aria-label="Tipo">
          {(["DESPESA", "RECEITA"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tipo === t}
              className={tipo === t ? `ativo ${t === "DESPESA" ? "despesa" : "receita"}` : ""}
              onClick={() => setTipo(t)}
            >
              {t === "DESPESA" ? "Despesa" : "Receita"}
            </button>
          ))}
        </div>

        <CampoValor
          valor={valor}
          onChange={(v) => {
            setValor(v);
            setErros((e) => ({ ...e, valor: undefined }));
          }}
          erro={erros.valor}
          cor={tipo === "DESPESA" ? "despesa" : "receita"}
        />

        <label className={`campo${erros.descricao ? " invalido" : ""}`}>
          Descrição
          <input
            maxLength={200}
            placeholder={tipo === "DESPESA" ? "Ex.: Feira, Uber, Aluguel" : "Ex.: Salário, Freelance"}
            value={descricao}
            onChange={(e) => {
              setDescricao(e.target.value);
              setErros((atual) => ({ ...atual, descricao: undefined }));
            }}
          />
          {erros.descricao && <span className="campo-erro">{erros.descricao}</span>}
        </label>

        <div className="linha-campos">
          <label className={`campo${erros.data ? " invalido" : ""}`}>
            Data
            <input
              type="date"
              value={data}
              onChange={(e) => {
                setData(e.target.value);
                setErros((atual) => ({ ...atual, data: undefined }));
              }}
            />
          </label>
          <label className="campo">
            Conta
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        {erros.data && <span className="campo-erro" style={{ marginTop: -10 }}>{erros.data}</span>}

        <label className={`campo${erros.categoria ? " invalido" : ""}`}>
          Categoria
          <select value={categoriaValida ? categoryId : ""} onChange={(e) => {
              setCategoryId(e.target.value);
              setErros((atual) => ({ ...atual, categoria: undefined }));
            }}
          >
            <option value="" disabled>
              Selecione uma categoria
            </option>
            {categoriasDoTipo.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          {erros.categoria && <span className="campo-erro">{erros.categoria}</span>}
        </label>

        {!inicial && (
          <label className="interruptor">
            <span>
              <strong>Repetir todo mês</strong>
              <small>No mesmo dia, a partir deste mês</small>
            </span>
            <input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} />
          </label>
        )}

        <Erro erro={erro} />
      </div>
    </Gaveta>
  );
}

// ---------- Transferência ----------

type FormTransferenciaProps = {
  contas: Conta[];
  onSalvo: (mensagem: string) => void;
  onFechar: () => void;
};

export function FormTransferencia({ contas, onSalvo, onFechar }: FormTransferenciaProps) {
  const [contaOrigemId, setOrigem] = useState(contas[0]?.id ?? "");
  const [contaDestinoId, setDestino] = useState(contas[1]?.id ?? "");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(hoje());
  const [descricao, setDescricao] = useState("");
  const [erros, setErros] = useState<{ valor?: string; destino?: string }>({});
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const valorCentavos = lerValor(valor);
    const novos = {
      valor: typeof valorCentavos === "string" ? valorCentavos : undefined,
      destino: contaOrigemId === contaDestinoId ? "Escolha uma conta diferente da origem." : undefined,
    };
    setErros(novos);
    if (novos.valor || novos.destino || typeof valorCentavos === "string") return;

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
    <Gaveta
      titulo="Nova transferência"
      onFechar={onFechar}
      onEnviar={salvar}
      rodape={
        <>
          <button type="button" className="btn" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : "Transferir"}
          </button>
        </>
      }
    >
      <div className="form-coluna">
        <CampoValor valor={valor} onChange={setValor} erro={erros.valor} cor="neutro" />

        <div className="linha-campos">
          <label className="campo">
            De
            <select value={contaOrigemId} onChange={(e) => setOrigem(e.target.value)}>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label className={`campo${erros.destino ? " invalido" : ""}`}>
            Para
            <select value={contaDestinoId} onChange={(e) => setDestino(e.target.value)}>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        {erros.destino && <span className="campo-erro" style={{ marginTop: -10 }}>{erros.destino}</span>}

        <label className="campo">
          Data
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        <label className="campo">
          Descrição (opcional)
          <input maxLength={200} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </label>

        <p className="muted">Transferências não contam como receita nem despesa.</p>
        <Erro erro={erro} />
      </div>
    </Gaveta>
  );
}
