import { useEffect, useState, type FormEvent } from "react";
import { api, mensagemDeErro } from "../api/client";
import "./Cadastros.css";

type Registro = { id: string; nome: string; tipo: string };
type Props = {
  recurso: string;
  singular: string;
  titulo: string;
  tipos: Record<string, string>;
};

export function Cadastro({ recurso, singular, titulo, tipos }: Props) {
  const primeiroTipo = Object.keys(tipos)[0];
  const [lista, setLista] = useState<Registro[]>([]);
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState(primeiroTipo);
  const [edicao, setEdicao] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [listaDisponivel, setListaDisponivel] = useState(false);

  // Cancela a consulta quando o usuário sai da página.
  useEffect(() => {
    const controle = new AbortController();
    setCarregando(true);
    setErro("");
    api.get<Registro[]>(recurso, { signal: controle.signal })
      .then(({ data }) => { setLista(data); setListaDisponivel(true); })
      .catch(e => { if (!controle.signal.aborted) setErro(mensagemDeErro(e)); })
      .finally(() => { if (!controle.signal.aborted) setCarregando(false); });
    return () => controle.abort();
  }, [recurso, tentativa]);

  useEffect(() => {
    if (!sucesso) return;
    const timer = window.setTimeout(() => setSucesso(""), 3000);
    return () => window.clearTimeout(timer);
  }, [sucesso]);

  function limpar() {
    setNome("");
    setTipo(primeiroTipo);
    setEdicao(null);
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (ocupado) return;
    setErro("");
    setSucesso("");
    if (!nome.trim()) { setErro("Informe o nome"); return; }
    const dados = { nome: nome.trim(), tipo };
    setOcupado(true);
    try {
      if (edicao) {
        const { data } = await api.put<Registro>(recurso + "/" + edicao, dados);
        setLista(anterior => anterior.map(item => item.id === edicao ? data : item));
        setSucesso(singular + " atualizada");
      } else {
        const { data } = await api.post<Registro>(recurso, dados);
        setLista(anterior => [...anterior, data]);
        setSucesso(singular + " criada");
      }
      limpar();
    } catch (e) { setErro(mensagemDeErro(e)); }
    finally { setOcupado(false); }
  }

  async function excluir(item: Registro) {
    if (ocupado || !window.confirm("Excluir " + item.nome + "?")) return;
    setErro("");
    setSucesso("");
    setOcupado(true);
    try {
      await api.delete(recurso + "/" + item.id);
      setLista(anterior => anterior.filter(registro => registro.id !== item.id));
      if (edicao === item.id) limpar();
      setSucesso(singular + " excluída");
    } catch (e) { setErro(mensagemDeErro(e)); }
    finally { setOcupado(false); }
  }

  return <section className="cadastros">
    <h1>{titulo}</h1>
    <form onSubmit={salvar} noValidate>
      <fieldset disabled={ocupado || carregando || !listaDisponivel}>
        <legend>{edicao ? "Editar " : "Nova "}{singular.toLowerCase()}</legend>
        <label>Nome<input required value={nome} onChange={e => setNome(e.target.value)} /></label>
        <label>Tipo<select value={tipo} onChange={e => setTipo(e.target.value)}>
          {Object.entries(tipos).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
        </select></label>
        <button>{edicao ? "Atualizar" : "Salvar"}</button>
        {edicao && <button type="button" onClick={limpar}>Cancelar</button>}
      </fieldset>
    </form>
    {erro && <p role="alert">{erro}</p>}
    {sucesso && <p role="status">{sucesso}</p>}
    {carregando ? <p>Carregando...</p> : !listaDisponivel ?
      <button onClick={() => setTentativa(t => t + 1)}>Tentar novamente</button> :
      lista.length === 0 ? <p>Nenhuma {singular.toLowerCase()} cadastrada</p> :
      <table><thead><tr><th>Nome</th><th>Tipo</th><th>Ações</th></tr></thead>
        <tbody>{lista.map(item => <tr key={item.id}><td>{item.nome}</td><td>{tipos[item.tipo]}</td>
          <td><button disabled={ocupado} onClick={() => {
            setEdicao(item.id); setNome(item.nome); setTipo(item.tipo); setErro(""); setSucesso("");
          }}>Editar</button> <button disabled={ocupado} onClick={() => excluir(item)}>Excluir</button></td>
        </tr>)}</tbody>
      </table>}
  </section>;
}
