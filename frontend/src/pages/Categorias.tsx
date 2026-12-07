import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { Categoria } from "../api/tipos";
import { Avatar } from "../components/Avatar";
import { Erro } from "../components/Erro";
import { Icone } from "../components/Icone";
import { Confirmacao, Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import "./Cadastros.css";

type Tipo = Categoria["tipo"];

type Janela =
  | { tipo: "form"; editando: Categoria | null; tipoInicial: Tipo }
  | { tipo: "excluir"; categoria: Categoria }
  | null;

/** De onde vem e para onde vai o dinheiro. */
export function Categorias() {
  const [lista, setLista] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<unknown>(null);
  const [janela, setJanela] = useState<Janela>(null);
  const [versao, setVersao] = useState(0);
  const { toast, mostrar } = useToast();

  useEffect(() => {
    const controle = new AbortController();
    api
      .get<Categoria[]>("/categories", { signal: controle.signal })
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
  }, [versao]);

  function aoSalvar(mensagem: string) {
    setJanela(null);
    mostrar(mensagem);
    setVersao((v) => v + 1);
  }

  function grupo(tipo: Tipo) {
    const itens = lista.filter((c) => c.tipo === tipo);
    const receita = tipo === "RECEITA";
    return (
      <section className="painel grupo-categorias">
        <div className="painel-topo">
          <h2>
            <span className={`ponto ${receita ? "verde" : "vermelho"}`} />
            {receita ? "Receitas" : "Despesas"}
          </h2>
          <span className="badge">{itens.length}</span>
        </div>
        {itens.length === 0 && <p className="vazio">Nenhuma categoria de {receita ? "receita" : "despesa"}.</p>}
        {itens.map((c) => (
          <div key={c.id} className="linha-categoria">
            <Avatar nome={c.nome} pequeno />
            <span>{c.nome}</span>
            <button
              className="btn-icone"
              title="Editar"
              aria-label={`Editar ${c.nome}`}
              onClick={() => setJanela({ tipo: "form", editando: c, tipoInicial: c.tipo })}
            >
              <Icone nome="editar" tamanho={16} />
            </button>
            <button
              className="btn-icone perigo"
              title="Excluir"
              aria-label={`Excluir ${c.nome}`}
              onClick={() => setJanela({ tipo: "excluir", categoria: c })}
            >
              <Icone nome="lixeira" tamanho={16} />
            </button>
          </div>
        ))}
        <button
          className={`botao-adicionar-categoria ${receita ? "verde" : "vermelho"}`}
          onClick={() => setJanela({ tipo: "form", editando: null, tipoInicial: tipo })}
        >
          + Categoria de {receita ? "receita" : "despesa"}
        </button>
      </section>
    );
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Categorias</h1>
          <p>Organize de onde vem e para onde vai o dinheiro.</p>
        </div>
        <button
          className="btn btn-primario"
          onClick={() => setJanela({ tipo: "form", editando: null, tipoInicial: "DESPESA" })}
        >
          <Icone nome="mais" tamanho={16} />
          Nova categoria
        </button>
      </header>

      <Erro erro={erro} />

      {carregando ? (
        <p className="vazio">Carregando...</p>
      ) : (
        <div className="grade-2 alinhar-topo">
          {grupo("RECEITA")}
          {grupo("DESPESA")}
        </div>
      )}

      {janela?.tipo === "form" && (
        <FormCategoria
          editando={janela.editando}
          tipoInicial={janela.tipoInicial}
          onSalvo={aoSalvar}
          onFechar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "excluir" && (
        <Confirmacao
          titulo={`Excluir a categoria “${janela.categoria.nome}”?`}
          onConfirmar={async () => {
            await api.delete(`/categories/${janela.categoria.id}`);
            aoSalvar("Categoria excluída");
          }}
          onFechar={() => setJanela(null)}
        />
      )}
      {toast}
    </div>
  );
}

type FormProps = {
  editando: Categoria | null;
  tipoInicial: Tipo;
  onSalvo: (mensagem: string) => void;
  onFechar: () => void;
};

function FormCategoria({ editando, tipoInicial, onSalvo, onFechar }: FormProps) {
  const [nome, setNome] = useState(editando?.nome ?? "");
  const [tipo, setTipo] = useState<Tipo>(tipoInicial);
  const [erroNome, setErroNome] = useState("");
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim()) {
      setErroNome("Informe o nome da categoria.");
      return;
    }
    setErroNome("");
    setErro(null);
    setEnviando(true);
    const corpo = { nome: nome.trim(), tipo };
    try {
      if (editando) await api.put(`/categories/${editando.id}`, corpo);
      else await api.post("/categories", corpo);
      onSalvo(editando ? "Categoria atualizada" : "Categoria criada");
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={editando ? "Editar categoria" : "Nova categoria"}
      onFechar={onFechar}
      onEnviar={salvar}
      rodape={
        <>
          <button type="button" className="btn" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : editando ? "Salvar" : "Criar categoria"}
          </button>
        </>
      }
    >
      <div className="form-coluna">
        <div className="segmentado" role="radiogroup" aria-label="Tipo da categoria">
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
        <label className={`campo${erroNome ? " invalido" : ""}`}>
          Nome da categoria
          <input
            autoFocus
            maxLength={100}
            placeholder={tipo === "DESPESA" ? "Ex.: Mercado, Academia" : "Ex.: Salário, Freelance"}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          {erroNome && <span className="campo-erro">{erroNome}</span>}
        </label>
        <Erro erro={erro} />
      </div>
    </Modal>
  );
}
