import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icone } from "./Icone";
import "./TelaAuth.css";

type Props = { aba: "entrar" | "criar"; titulo: string; subtitulo: string; children: ReactNode };

/** Moldura das telas públicas: painel escuro à esquerda e formulário à direita. */
export function TelaAuth({ aba, titulo, subtitulo, children }: Props) {
  return (
    <div className="auth">
      <aside className="auth-painel">
        <div className="auth-marca">
          <span className="marca-logo">
            <Icone nome="carteira" tamanho={18} />
          </span>
          Controle Financeiro
        </div>

        <div className="auth-chamada">
          <h2>Registre um gasto em segundos. Entenda o mês num olhar.</h2>
          <div className="auth-exemplo" aria-hidden="true">
            <ExemploOrcamento nome="Alimentação" percentual={90} cor="var(--amarelo-forte)" />
            <ExemploOrcamento nome="Transporte" percentual={40} cor="var(--verde-forte)" />
          </div>
        </div>

        <small>Seus dados ficam só com você.</small>
      </aside>

      <main className="auth-lado">
        <div className="auth-caixa">
          <h1>{titulo}</h1>
          <p className="auth-subtitulo">{subtitulo}</p>
          <div className="segmentado" role="tablist">
            <Link to="/login" role="tab" aria-selected={aba === "entrar"} className={aba === "entrar" ? "ativo" : ""}>
              Entrar
            </Link>
            <Link to="/registro" role="tab" aria-selected={aba === "criar"} className={aba === "criar" ? "ativo" : ""}>
              Criar conta
            </Link>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

function ExemploOrcamento({ nome, percentual, cor }: { nome: string; percentual: number; cor: string }) {
  return (
    <div className="auth-exemplo-linha">
      <div>
        <span>{nome}</span>
        <span>{percentual}%</span>
      </div>
      <div className="auth-exemplo-barra">
        <span style={{ width: `${percentual}%`, background: cor }} />
      </div>
    </div>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mensagem de e-mail inválido (validação feita antes de chamar a API). */
export function validarEmail(email: string): string {
  if (!email.trim()) return "Informe o e-mail.";
  return EMAIL.test(email.trim()) ? "" : "Digite um e-mail válido, como nome@dominio.com.";
}
