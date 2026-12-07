import { useEffect, useRef, useState } from "react";
import { Icone, type NomeIcone } from "./Icone";

type Opcao = { texto: string; icone: NomeIcone; perigo?: boolean; onClick: () => void };

/** Botão "⋯" que abre um pequeno menu de ações (Editar, Excluir...). */
export function Menu({ rotulo, opcoes }: { rotulo: string; opcoes: Opcao[] }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function fora(e: MouseEvent) {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    }
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") setAberto(false);
    }
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  return (
    <div className="menu" ref={raiz}>
      <button
        type="button"
        className="btn-icone"
        aria-label={rotulo}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
      >
        <Icone nome="pontos" />
      </button>
      {aberto && (
        <div className="menu-lista" role="menu">
          {opcoes.map((o) => (
            <button
              key={o.texto}
              type="button"
              role="menuitem"
              className={o.perigo ? "perigo" : ""}
              onClick={() => {
                setAberto(false);
                o.onClick();
              }}
            >
              <Icone nome={o.icone} tamanho={16} />
              {o.texto}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
