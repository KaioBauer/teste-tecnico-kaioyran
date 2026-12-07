import { detalhesDeErro, mensagemDeErro } from "../api/client";
import { Icone } from "./Icone";

/**
 * Mostra um erro: texto simples (validação feita no navegador) ou erro da API,
 * com a mensagem e os detalhes por campo.
 */
export function Erro({ erro }: { erro: unknown }) {
  if (!erro) return null;

  const mensagem = typeof erro === "string" ? erro : mensagemDeErro(erro);
  const detalhes = typeof erro === "string" ? [] : detalhesDeErro(erro);

  return (
    <div className="alerta alerta-erro" role="alert">
      <Icone nome="alerta" tamanho={16} />
      <div>
        <strong>{mensagem}</strong>
        {detalhes.length > 0 && (
          <ul>
            {detalhes.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
