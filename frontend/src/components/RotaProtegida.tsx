import { Navigate, Outlet, useLocation } from "react-router-dom";
import { obterToken } from "../auth/sessao";

/** Só renderiza as rotas filhas com usuário logado; senão manda para /login. */
export function RotaProtegida() {
  const location = useLocation();

  if (!obterToken()) {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />;
  }

  return <Outlet />;
}
