import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { obterToken, salvarSessao, type Usuario } from "../auth/sessao";
import { Erro } from "../components/Erro";
import { TelaAuth, validarEmail } from "../components/TelaAuth";

type RespostaAuth = { token: string; usuario: Usuario };

/** Cadastro de novo usuário. Após criar, já entra logado. */
export function Registro() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erros, setErros] = useState<{ nome?: string; email?: string; senha?: string }>({});
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  if (obterToken()) return <Navigate to="/" replace />;

  async function cadastrar(evento: FormEvent) {
    evento.preventDefault();
    const novos = {
      nome: nome.trim() ? "" : "Informe o seu nome.",
      email: validarEmail(email),
      senha: senha.length >= 6 ? "" : "A senha precisa ter pelo menos 6 caracteres.",
    };
    setErros(novos);
    if (novos.nome || novos.email || novos.senha) return;

    setErro(null);
    setEnviando(true);
    try {
      const { data } = await api.post<RespostaAuth>("/auth/register", { nome, email, senha });
      salvarSessao(data.token, data.usuario);
      navigate("/", { replace: true });
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <TelaAuth aba="criar" titulo="Crie sua conta" subtitulo="Leva menos de um minuto.">
      <form className="form-coluna" onSubmit={cadastrar} noValidate>
        <label className={`campo${erros.nome ? " invalido" : ""}`}>
          Nome
          <input autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
          {erros.nome && <span className="campo-erro">{erros.nome}</span>}
        </label>
        <label className={`campo${erros.email ? " invalido" : ""}`}>
          E-mail
          <input
            type="email"
            autoComplete="email"
            placeholder="nome@dominio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {erros.email && <span className="campo-erro">{erros.email}</span>}
        </label>
        <label className={`campo${erros.senha ? " invalido" : ""}`}>
          Senha
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo de 6 caracteres"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          {erros.senha && <span className="campo-erro">{erros.senha}</span>}
        </label>
        <Erro erro={erro} />
        <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
          {enviando ? "Criando..." : "Criar conta"}
        </button>
      </form>
    </TelaAuth>
  );
}
