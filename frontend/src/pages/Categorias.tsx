import { Cadastro } from "./Cadastro";

export function Categorias() {
  return <Cadastro recurso="/categories" titulo="Categorias" singular="Categoria"
    tipos={{ RECEITA: "Receita", DESPESA: "Despesa" }} />;
}
