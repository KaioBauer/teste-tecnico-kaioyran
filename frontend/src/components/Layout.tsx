import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { encerrarSessao, obterUsuario } from "../auth/sessao";
import "./Layout.css";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/lancamentos", label: "Lançamentos" },
  { to: "/contas", label: "Contas" },
  { to: "/categorias", label: "Categorias" },
  { to: "/orcamentos", label: "Orçamentos" },
  { to: "/importar", label: "Importar CSV" },
];

export function Layout() {
  const navigate = useNavigate();
  const usuario = obterUsuario();

  function sair() {
    encerrarSessao();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">Controle Financeiro</div>
        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-usuario">
          {usuario && <span title={usuario.email}>{usuario.nome}</span>}
          <button type="button" onClick={sair}>Sair</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
