import { nomeDoMes, somarMeses } from "../lib/datas";
import { Icone } from "./Icone";

type Props = { mes: string; onChange: (mes: string) => void };

/** "‹ Dezembro 2026 ›" — clicar no nome abre o calendário de meses. */
export function SeletorMes({ mes, onChange }: Props) {
  const nome = nomeDoMes(mes).replace(" de ", " ");
  return (
    <div className="seletor-mes">
      <button type="button" aria-label="Mês anterior" onClick={() => onChange(somarMeses(mes, -1))}>
        <Icone nome="esquerda" tamanho={16} />
      </button>
      <label className="mes-nome">
        {nome.charAt(0).toUpperCase() + nome.slice(1)}
        <input
          type="month"
          aria-label="Mês"
          value={mes}
          onChange={(e) => e.target.value && onChange(e.target.value)}
        />
      </label>
      <button type="button" aria-label="Próximo mês" onClick={() => onChange(somarMeses(mes, 1))}>
        <Icone nome="direita" tamanho={16} />
      </button>
    </div>
  );
}
