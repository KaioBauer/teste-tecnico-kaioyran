import { useEffect, useState } from "react";
import { api, mensagemDeErro } from "../api/client";

type Health = { status: string; db: string };

export function Home() {
  const [health, setHealth] = useState<Health | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Health>("/health")
      .then((res) => setHealth(res.data))
      .catch((err) => setErro(mensagemDeErro(err)));
  }, []);

  return (
    <section>
      <h1>Dashboard</h1>
      <div className="card">
        <h2>Status do sistema</h2>
        {!health && !erro && <p className="muted">Verificando...</p>}
        {health && (
          <p>
            API: <strong className="ok">{health.status}</strong> / Banco:{" "}
            <strong className="ok">{health.db}</strong>
          </p>
        )}
        {erro && (
          <p>
            <strong className="erro">Erro:</strong> {erro}
          </p>
        )}
      </div>
    </section>
  );
}
