import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Erro } from "./Erro";
import { Icone } from "./Icone";

/** Fecha com Esc enquanto o componente estiver aberto. */
function useEsc(onFechar: () => void) {
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") onFechar();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
}

type JanelaProps = {
  titulo: string;
  onFechar: () => void;
  onEnviar: (e: FormEvent) => void;
  rodape: ReactNode;
  children: ReactNode;
};

/** Modal centralizado com formulário (ex.: Nova conta). */
export function Modal({ titulo, onFechar, onEnviar, rodape, children }: JanelaProps) {
  useEsc(onFechar);
  return (
    <div className="sobreposicao" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={titulo} onSubmit={onEnviar} noValidate>
        <div className="modal-topo">
          <h2>{titulo}</h2>
          <button type="button" className="btn-icone btn-fechar" aria-label="Fechar" onClick={onFechar}>
            <Icone nome="fechar" tamanho={16} />
          </button>
        </div>
        <div className="modal-corpo">{children}</div>
        <div className="modal-rodape">{rodape}</div>
      </form>
    </div>
  );
}

/** Gaveta lateral à direita com formulário (ex.: Novo lançamento). */
export function Gaveta({ titulo, onFechar, onEnviar, rodape, children }: JanelaProps) {
  useEsc(onFechar);
  return (
    <div className="sobreposicao gaveta-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <form className="gaveta" role="dialog" aria-modal="true" aria-label={titulo} onSubmit={onEnviar} noValidate>
        <div className="modal-topo">
          <h2>{titulo}</h2>
          <button type="button" className="btn-icone btn-fechar" aria-label="Fechar" onClick={onFechar}>
            <Icone nome="fechar" tamanho={16} />
          </button>
        </div>
        <div className="modal-corpo">{children}</div>
        <div className="modal-rodape">{rodape}</div>
      </form>
    </div>
  );
}

type ConfirmacaoProps = {
  titulo: string;
  mensagem?: string;
  textoConfirmar?: string;
  onConfirmar: () => Promise<void>;
  onFechar: () => void;
};

/**
 * Diálogo de confirmação de exclusão. Se a ação falhar (ex.: 409 "possui
 * lançamentos"), o erro aparece dentro do próprio diálogo.
 */
export function Confirmacao({
  titulo,
  mensagem = "Essa ação não pode ser desfeita.",
  textoConfirmar = "Excluir",
  onConfirmar,
  onFechar,
}: ConfirmacaoProps) {
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  useEsc(onFechar);

  useEffect(() => botao.current?.focus(), []);

  async function confirmar() {
    setErro(null);
    setEnviando(true);
    try {
      await onConfirmar();
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  }

  return (
    <div className="sobreposicao" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="modal confirmacao" role="alertdialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-corpo">
          <div className="icone-perigo">
            <Icone nome="lixeira" />
          </div>
          <h2>{titulo}</h2>
          <p>{mensagem}</p>
          {Boolean(erro) && (
            <div style={{ marginTop: 12 }}>
              <Erro erro={erro} />
            </div>
          )}
        </div>
        <div className="modal-rodape">
          <button type="button" className="btn" onClick={onFechar}>
            Cancelar
          </button>
          <button ref={botao} type="button" className="btn btn-perigo" onClick={confirmar} disabled={enviando}>
            {enviando ? "Excluindo..." : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
