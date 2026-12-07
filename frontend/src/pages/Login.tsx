import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { obterToken, salvarSessao, type Usuario } from "../auth/sessao";
import { Erro } from "../components/Erro";
import { TelaAuth, validarEmail } from "../components/TelaAuth";

type RespostaAuth = { token: string; usuario: Usuario };

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { de?: string } | null)?.de ?? "/";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erroEmail, setErroEmail] = useState("");
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  // Já logado (ou acabou de logar e o componente re-renderizou): vai para o destino
  if (obterToken()) return <Navigate to={destino} replace />;

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    const invalido = validarEmail(email);
    setErroEmail(invalido);
    if (invalido) return;
    if (!senha) {
      setErro("Informe a senha.");
      return;
    }

    setErro(null);
    setEnviando(true);
    try {
      const { data } = await api.post<RespostaAuth>("/auth/login", { email, senha });
      salvarSessao(data.token, data.usuario);
      navigate(destino, { replace: true });
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <TelaAuth aba="entrar" titulo="Bem-vindo de volta" subtitulo="Entre para ver o seu mês.">
      <form className="form-coluna" onSubmit={entrar} noValidate>
        <label className={`campo${erroEmail ? " invalido" : ""}`}>
          E-mail
          <input
            type="email"
            autoComplete="email"
            placeholder="nome@dominio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => email && setErroEmail(validarEmail(email))}
            aria-invalid={Boolean(erroEmail)}
          />
          {erroEmail && <span className="campo-erro">{erroEmail}</span>}
        </label>
        <label className="campo">
          Senha
          <input
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </label>
        <Erro erro={erro} />
        <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
        <p className="auth-dica">Demonstração: teste@teste.com / 123456</p>
      </form>
    </TelaAuth>
  );
}
