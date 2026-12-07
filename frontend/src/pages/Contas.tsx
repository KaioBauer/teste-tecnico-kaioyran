import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { Conta } from "../api/tipos";
import { Erro } from "../components/Erro";
import { Icone, type NomeIcone } from "../components/Icone";
import { Menu } from "../components/Menu";
import { Confirmacao, Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import "./Cadastros.css";

type Tipo = Conta["tipo"];

const TIPOS: Record<Tipo, { nome: string; descricao: string; icone: NomeIcone; cor: string }> = {
  CARTEIRA: { nome: "Carteira", descricao: "Carteira · dinheiro em espécie", icone: "carteira", cor: "amarelo" },
  BANCO: { nome: "Banco", descricao: "Banco · conta corrente", icone: "banco", cor: "roxo" },
  CARTAO: { nome: "Cartão", descricao: "Cartão de crédito", icone: "cartao", cor: "azul" },
};

type Janela = { tipo: "form"; editando: Conta | null } | { tipo: "excluir"; conta: Conta } | null;

/** Onde o dinheiro fica: carteira, bancos e cartões. */
export function Contas() {
  const [lista, setLista] = useState<Conta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<unknown>(null);
  const [janela, setJanela] = useState<Janela>(null);
  const [versao, setVersao] = useState(0);
  const { toast, mostrar } = useToast();

  useEffect(() => {
    const controle = new AbortController();
    api
      .get<Conta[]>("/accounts", { signal: controle.signal })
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

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Contas</h1>
          <p>Onde o seu dinheiro fica: carteira, bancos e cartões.</p>
        </div>
        <button className="btn btn-primario" onClick={() => setJanela({ tipo: "form", editando: null })}>
          <Icone nome="mais" tamanho={16} />
          Nova conta
        </button>
      </header>

      <Erro erro={erro} />

      {carregando ? (
        <p className="vazio">Carregando...</p>
      ) : (
        <div className="grade-contas">
          {lista.map((c) => {
            const tipo = TIPOS[c.tipo];
            return (
              <div key={c.id} className="painel cartao-conta">
                <div className="cartao-conta-topo">
                  <span className={`icone-conta ${tipo.cor}`}>
                    <Icone nome={tipo.icone} />
                  </span>
                  <Menu
                    rotulo={`Ações da conta ${c.nome}`}
                    opcoes={[
                      { texto: "Editar", icone: "editar", onClick: () => setJanela({ tipo: "form", editando: c }) },
                      {
                        texto: "Excluir",
                        icone: "lixeira",
                        perigo: true,
                        onClick: () => setJanela({ tipo: "excluir", conta: c }),
                      },
                    ]}
                  />
                </div>
                <strong>{c.nome}</strong>
                <small>{tipo.descricao}</small>
              </div>
            );
          })}
          <button className="cartao-adicionar" onClick={() => setJanela({ tipo: "form", editando: null })}>
            <span className="mais">
              <Icone nome="mais" tamanho={16} />
            </span>
            Adicionar conta
          </button>
        </div>
      )}

      {janela?.tipo === "form" && (
        <FormConta editando={janela.editando} onSalvo={aoSalvar} onFechar={() => setJanela(null)} />
      )}
      {janela?.tipo === "excluir" && (
        <Confirmacao
          titulo={`Excluir a conta “${janela.conta.nome}”?`}
          onConfirmar={async () => {
            await api.delete(`/accounts/${janela.conta.id}`);
            aoSalvar("Conta excluída");
          }}
          onFechar={() => setJanela(null)}
        />
      )}
      {toast}
    </div>
  );
}

type FormProps = { editando: Conta | null; onSalvo: (mensagem: string) => void; onFechar: () => void };

function FormConta({ editando, onSalvo, onFechar }: FormProps) {
  const [nome, setNome] = useState(editando?.nome ?? "");
  const [tipo, setTipo] = useState<Tipo>(editando?.tipo ?? "BANCO");
  const [erroNome, setErroNome] = useState("");
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim()) {
      setErroNome("Informe o nome da conta.");
      return;
    }
    setErroNome("");
    setErro(null);
    setEnviando(true);
    const corpo = { nome: nome.trim(), tipo };
    try {
      if (editando) await api.put(`/accounts/${editando.id}`, corpo);
      else await api.post("/accounts", corpo);
      onSalvo(editando ? "Conta atualizada" : "Conta criada");
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={editando ? "Editar conta" : "Nova conta"}
      onFechar={onFechar}
      onEnviar={salvar}
      rodape={
        <>
          <button type="button" className="btn" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : editando ? "Salvar" : "Criar conta"}
          </button>
        </>
      }
    >
      <div className="form-coluna">
        <label className={`campo${erroNome ? " invalido" : ""}`}>
          Nome da conta
          <input
            autoFocus
            maxLength={100}
            placeholder="Ex.: Inter, Poupança, Cartão Master"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          {erroNome && <span className="campo-erro">{erroNome}</span>}
        </label>
        <div className="campo">
          Tipo
          <div className="opcoes-tipo" role="radiogroup" aria-label="Tipo da conta">
            {(Object.keys(TIPOS) as Tipo[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                className={tipo === t ? "ativo" : ""}
                onClick={() => setTipo(t)}
              >
                <Icone nome={TIPOS[t].icone} />
                {TIPOS[t].nome}
              </button>
            ))}
          </div>
        </div>
        <Erro erro={erro} />
      </div>
    </Modal>
  );
}
