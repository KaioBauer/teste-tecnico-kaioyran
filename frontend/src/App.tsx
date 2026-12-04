import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { EmConstrucao } from "./components/EmConstrucao";
import { RotaProtegida } from "./components/RotaProtegida";
import { Login } from "./pages/Login";
import { Registro } from "./pages/Registro";
import { Dashboard } from "./pages/Dashboard";
import { Lancamentos } from "./pages/Lancamentos";
import { Contas } from "./pages/Contas";
import { Categorias } from "./pages/Categorias";
import { Orcamentos } from "./pages/Orcamentos";
import { Importar } from "./pages/Importar";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas */}
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />

        {/* Rotas que exigem login */}
        <Route element={<RotaProtegida />}>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="lancamentos" element={<Lancamentos />} />
            <Route path="contas" element={<Contas />} />
            <Route path="categorias" element={<Categorias />} />
            <Route path="orcamentos" element={<Orcamentos />} />
            <Route path="importar" element={<Importar />} />
            <Route path="*" element={<EmConstrucao titulo="Página não encontrada" />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
