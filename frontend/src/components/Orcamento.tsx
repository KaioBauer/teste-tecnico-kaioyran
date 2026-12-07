import type { StatusOrcamento } from "../api/tipos";

const TEXTO = { OK: "Dentro do limite", ALERTA_80: "Atenção", ESTOURADO: "Estourado" };
const COR = { OK: "badge-verde", ALERTA_80: "badge-amarelo", ESTOURADO: "badge-vermelho" };

export function BadgeStatus({ status }: { status: StatusOrcamento["status"] }) {
  return <span className={`badge ${COR[status]}`}>{TEXTO[status]}</span>;
}

/** Barra de uso do limite, com uma marca nos 80% (onde começa o alerta). */
export function BarraOrcamento({ orcamento: o }: { orcamento: StatusOrcamento }) {
  return (
    <div
      className={`barra barra-${o.status}`}
      role="progressbar"
      aria-valuenow={Math.round(o.percentual)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Orçamento de ${o.categoria}`}
    >
      <span style={{ width: `${Math.min(o.percentual, 100)}%` }} />
      <i className="marca-80" />
    </div>
  );
}
