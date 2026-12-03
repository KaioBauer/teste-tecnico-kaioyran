import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { EmConstrucao } from "./components/EmConstrucao";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="lancamentos" element={<EmConstrucao titulo="Lançamentos" />} />
          <Route path="contas" element={<EmConstrucao titulo="Contas" />} />
          <Route path="categorias" element={<EmConstrucao titulo="Categorias" />} />
          <Route path="importar" element={<EmConstrucao titulo="Importar CSV" />} />
          <Route path="*" element={<EmConstrucao titulo="Página não encontrada" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
