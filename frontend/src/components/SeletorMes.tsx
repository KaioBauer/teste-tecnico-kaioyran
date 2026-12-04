import { nomeDoMes, somarMeses } from "../lib/datas";

type Props = { mes: string; onChange: (mes: string) => void };

/** Navegação entre meses: ‹ dezembro de 2026 › */
export function SeletorMes({ mes, onChange }: Props) {
  return (
    <div className="seletor-mes">
      <button type="button" aria-label="Mês anterior" onClick={() => onChange(somarMeses(mes, -1))}>
        ‹
      </button>
      <label>
        <span className="sr-only">Mês</span>
        <input
          type="month"
          value={mes}
          onChange={(e) => e.target.value && onChange(e.target.value)}
        />
      </label>
      <span className="seletor-mes-nome">{nomeDoMes(mes)}</span>
      <button type="button" aria-label="Próximo mês" onClick={() => onChange(somarMeses(mes, 1))}>
        ›
      </button>
    </div>
  );
}
