import { Cadastro } from "./Cadastro";

export function Contas() {
  return <Cadastro recurso="/accounts" titulo="Contas" singular="Conta"
    tipos={{ CARTEIRA: "Carteira", BANCO: "Banco", CARTAO: "Cartão" }} />;
}
