import { useCallback, useEffect, useState } from "react";
import { Icone } from "./Icone";

/** Mensagem rápida de sucesso que some sozinha depois de 3 segundos. */
export function useToast() {
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    if (!mensagem) return;
    const timer = window.setTimeout(() => setMensagem(""), 3000);
    return () => window.clearTimeout(timer);
  }, [mensagem]);

  const toast = mensagem ? (
    <div className="toast" role="status">
      <Icone nome="check" tamanho={16} />
      {mensagem}
    </div>
  ) : null;

  return { toast, mostrar: useCallback((texto: string) => setMensagem(texto), []) };
}
