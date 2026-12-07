import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { encerrarSessao, obterUsuario } from "../auth/sessao";
import { Icone, type NomeIcone } from "./Icone";
import "./Layout.css";

const links: { to: string; label: string; icone: NomeIcone; end?: boolean }[] = [
  { to: "/", label: "Dashboard", icone: "dashboard", end: true },
  { to: "/lancamentos", label: "Lançamentos", icone: "lancamentos" },
  { to: "/contas", label: "Contas", icone: "banco" },
  { to: "/categorias", label: "Categorias", icone: "etiqueta" },
  { to: "/orcamentos", label: "Orçamentos", icone: "alvo" },
  { to: "/importar", label: "Importar CSV", icone: "upload" },
];

/** "Usuário Teste" → "UT" */
function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const usuario = obterUsuario();
  const [menuAberto, setMenuAberto] = useState(false);

  // No celular o menu lateral abre por cima; fecha ao trocar de página
  useEffect(() => setMenuAberto(false), [location.pathname]);

  function sair() {
    encerrarSessao();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout">
      <aside className={`sidebar${menuAberto ? " aberta" : ""}`}>
        <div className="marca">
          <span className="marca-logo">
            <Icone nome="carteira" tamanho={18} />
          </span>
          <div>
            <strong>Controle</strong>
            <small>Financeiro</small>
          </div>
        </div>

        <nav aria-label="Menu principal">
          <span className="nav-titulo">Menu</span>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? "nav-link ativo" : "nav-link")}
            >
              <Icone nome={link.icone} />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="usuario">
          <span className="usuario-avatar">{iniciais(usuario?.nome ?? "?")}</span>
          <div className="usuario-dados" title={usuario?.email}>
            <strong>{usuario?.nome}</strong>
            <small>Conta pessoal</small>
          </div>
          <button type="button" className="btn-icone" aria-label="Sair" title="Sair" onClick={sair}>
            <Icone nome="sair" />
          </button>
        </div>
      </aside>

      {menuAberto && <div className="sidebar-fundo" onClick={() => setMenuAberto(false)} />}

      <main className="conteudo">
        <Outlet />
      </main>

      {/* Navegação inferior no celular */}
      <nav className="nav-mobile" aria-label="Navegação rápida">
        <NavLink to="/" end className={({ isActive }) => (isActive ? "ativo" : "")}>
          <Icone nome="dashboard" />
          Início
        </NavLink>
        <NavLink to="/lancamentos" className={({ isActive }) => (isActive ? "ativo" : "")}>
          <Icone nome="lancamentos" />
          Lançamentos
        </NavLink>
        <button
          type="button"
          className="nav-mobile-novo"
          aria-label="Novo lançamento"
          onClick={() => navigate("/lancamentos?novo=1")}
        >
          <Icone nome="mais" tamanho={22} />
        </button>
        <NavLink to="/orcamentos" className={({ isActive }) => (isActive ? "ativo" : "")}>
          <Icone nome="alvo" />
          Orçamentos
        </NavLink>
        <button type="button" onClick={() => setMenuAberto(true)}>
          <Icone nome="menu" />
          Mais
        </button>
      </nav>
    </div>
  );
}
