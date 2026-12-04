import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, detalhesDeErro, mensagemDeErro } from "../api/client";
import { obterToken, salvarSessao, type Usuario } from "../auth/sessao";

type RespostaAuth = { token: string; usuario: Usuario };

/** Cadastro de novo usuário. Após criar, já entra logado. */
export function Registro() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [detalhes, setDetalhes] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);

  if (obterToken()) return <Navigate to="/" replace />;

  async function cadastrar(evento: FormEvent) {
    evento.preventDefault();
    setErro("");
    setDetalhes([]);
    setEnviando(true);
    try {
      const { data } = await api.post<RespostaAuth>("/auth/register", { nome, email, senha });
      salvarSessao(data.token, data.usuario);
      navigate("/", { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
      setDetalhes(detalhesDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-page">
      <form className="card auth-form" onSubmit={cadastrar}>
        <h1>Criar conta</h1>
        <label>
          Nome
          <input autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <label>
          E-mail
          <input type="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Senha
          <input type="password" autoComplete="new-password" required minLength={6} value={senha}
            onChange={(e) => setSenha(e.target.value)} />
        </label>
        {erro && (
          <div className="erro" role="alert">
            <p>{erro}</p>
            {detalhes.length > 0 && (
              <ul>{detalhes.map((d) => <li key={d}>{d}</li>)}</ul>
            )}
          </div>
        )}
        <button type="submit" disabled={enviando}>{enviando ? "Criando..." : "Criar conta"}</button>
        <p className="muted">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </form>
    </div>
  );
}
