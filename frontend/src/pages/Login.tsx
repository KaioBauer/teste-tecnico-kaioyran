import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api, mensagemDeErro } from "../api/client";
import { obterToken, salvarSessao, type Usuario } from "../auth/sessao";

type RespostaAuth = { token: string; usuario: Usuario };

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { de?: string } | null)?.de ?? "/";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Já logado (ou acabou de logar e o componente re-renderizou): vai para o destino
  if (obterToken()) return <Navigate to={destino} replace />;

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const { data } = await api.post<RespostaAuth>("/auth/login", { email, senha });
      salvarSessao(data.token, data.usuario);
      navigate(destino, { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-page">
      <form className="card auth-form" onSubmit={entrar}>
        <h1>Entrar</h1>
        <label>
          E-mail
          <input type="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Senha
          <input type="password" autoComplete="current-password" required value={senha}
            onChange={(e) => setSenha(e.target.value)} />
        </label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button type="submit" disabled={enviando}>{enviando ? "Entrando..." : "Entrar"}</button>
        <p className="muted">
          Não tem conta? <Link to="/registro">Cadastre-se</Link>
        </p>
        <p className="muted dica">Demonstração: teste@teste.com / 123456</p>
      </form>
    </div>
  );
}
