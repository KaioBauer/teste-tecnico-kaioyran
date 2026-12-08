import { Link } from "react-router-dom";

type Props = { titulo: string };

/** Página para endereços que não existem. */
export function EmConstrucao({ titulo }: Props) {
  return (
    <div className="pagina">
      <div className="painel vazio">
        <h1 style={{ fontSize: 20, color: "var(--texto)" }}>{titulo}</h1>
        <p style={{ margin: "6px 0 14px" }}>O endereço que você abriu não existe.</p>
        <Link to="/">Voltar ao dashboard</Link>
      </div>
    </div>
  );
}
