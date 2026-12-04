# Controle Financeiro Pessoal — Teste Técnico (Proposta 5)

## Grupo

Grupo KaioYran · Proposta 5 — Controle financeiro pessoal.

| Integrante | GitHub |
|---|---|
| Kaio Guilherme Bauer | @KaioBauer |
| Yran Mauro | @yranmauro |

## O problema

O protótipo ajuda clientes de uma fintech a organizar receitas e despesas do mês, acompanhar gastos por categoria e planejar limites.

## Funcionalidades entregues

- [x] Estrutura Docker, migração inicial e consulta à saúde da API e do banco.
- [x] Dados de demonstração de dois meses, com valores em centavos, transferência e orçamentos.
- [x] Telas de contas e categorias com criação, edição, confirmação de exclusão e exibição de erros. A integração depende dos endpoints da issue #8 e do login da #15.
- [ ] Cadastro, login e isolamento de dados nas rotas de negócio.
- [ ] API de contas e categorias, lançamentos e transferências.
- [ ] Dashboard mensal com totais e gráfico, alertas de orçamento em 80% e 100%.
- [ ] Importação de CSV e relatório por linha.

## Tecnologias

| Tecnologia | Uso | Por quê |
|---|---|---|
| Node.js 20, TypeScript e Express 5 | API | Tipagem dos contratos e tratamento central de erros |
| Prisma 6 | Migrações, consultas e seed | Um schema descreve tabelas e relações |
| PostgreSQL 16 | Persistência | Transações e restrições de integridade |
| Zod | Validação | Erros estruturados por campo |
| JWT e bcrypt | Autenticação planejada e hash de senha | Token para a API e senha de demonstração armazenada como hash |
| React, Vite e Axios | Interface | Componentes reutilizáveis e cliente HTTP com prefixo comum |
| Recharts | Gráficos previstos na issue #17 | Visualização dos gastos por categoria |
| nginx e Docker Compose | Entrega e execução | Proxy de mesma origem e rede compartilhada |
| Vitest e Supertest | Testes da API | Requisições HTTP com banco simulado |

## Como rodar

Instale o Docker com Compose. Para baixar pelo terminal, use Git.

```sh
git clone https://github.com/KaioBauer/teste-tecnico-kaioyran.git
cd teste-tecnico-kaioyran
docker compose up --build
```

Para testar esta entrega antes do merge, selecione a branch `feature/env-gitignore` antes de subir os serviços. O Compose tem valores padrão. Se quiser personalizar as portas ou as credenciais locais, copie `.env.example` para `.env` com `cp .env.example .env` (no CMD do Windows, `copy .env.example .env`). O Compose monta a URL do banco com as variáveis `POSTGRES_*`. No início do backend, o Prisma aplica as migrações e executa o seed.

Para parar, use `docker compose down`. Para apagar **todos os dados locais** e recomeçar, use `docker compose down -v`.

## Acessos

| Serviço | Endereço padrão |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:8080/health |
| Banco dentro da rede do Compose | `db:5432` (sem publicação no host) |

O seed cria a conta de demonstração `teste@teste.com` com senha `123456`. O login da interface depende da entrega de autenticação.

## Endpoints da API

| Método | Rota implementada | Descrição |
|---|---|---|
| GET | `/health` | Confere o banco. Retorna 200 quando disponível ou 503 quando indisponível. |

Pelo frontend, a mesma rota atende em `/api/health`. Uma rota desconhecida retorna 404. O formato de erro é `{"erro":"mensagem","detalhes":[]}`. As telas de cadastro esperam o contrato de `/accounts` e `/categories` definido na issue #8. O cliente envia `Authorization: Bearer <token>` quando existe um token de sessão.

## Importação de CSV

O [arquivo de exemplo](exemplos/lancamentos.csv) usa UTF-8, separador ponto e vírgula e este cabeçalho:

```csv
data;descricao;valor;tipo;categoria;conta
2026-12-01;Feira;45.20;DESPESA;Alimentação;Carteira
```

Use data `YYYY-MM-DD`, valor em reais com ponto decimal, tipo `RECEITA` ou `DESPESA` e nomes de categoria e conta presentes no cadastro. O exemplo tem dez linhas válidas e três inválidas para testar valor vazio, data inválida e conta desconhecida. O contrato previsto na issue #19 pede que a importação aceite as válidas e informe o motivo da rejeição das demais.

## Testes

Com Node.js 20 e npm, rode na raiz:

```sh
cd backend
npm ci
npx prisma generate
npm test
```

Os testes verificam a saúde da API com banco disponível (200), a falha do banco (503) e uma rota inexistente (404). Usam um mock do Prisma. Para conferir o banco real com a stack em execução, abra http://localhost:3000/api/health. Para garantir que o seed é idempotente, execute-o novamente com `docker compose exec backend npx prisma db seed` e confira as quantidades da conta de teste.

## Arquitetura e modelo de dados

### Arquitetura

```mermaid
flowchart LR
    usuario["Usuário (navegador)"]
    subgraph compose["docker compose"]
        web["Frontend React + Vite (nginx, porta 3000 no host)"]
        api["Backend Node.js + Express + Prisma (8080)"]
        db["PostgreSQL 16 (5432, volume pgdata)"]
        web -->|"proxy /api"| api
        api -->|SQL| db
    end
    usuario -->|HTTP| web
```

O navegador acessa o frontend e envia as requisições para a mesma origem em `/api`. O nginx remove esse prefixo e encaminha a chamada ao backend pela rede do Compose. Isso evita configuração de CORS e permite compilar o frontend sem fixar o endereço da API. O Prisma acessa o banco, cujos dados ficam no volume `pgdata`.

### Modelo de dados

```mermaid
erDiagram
    User ||--o{ Account : possui
    User ||--o{ Category : organiza
    User ||--o{ Transaction : registra
    User ||--o{ Budget : define
    Account ||--o{ Transaction : movimenta
    Category |o--o{ Transaction : classifica
    Category ||--o{ Budget : limita
    User {
        String id PK
        String nome
        String email UK
        String senhaHash
        DateTime criadoEm
    }
    Account {
        String id PK
        String userId FK
        String nome
        AccountType tipo
        DateTime criadoEm
    }
    Category {
        String id PK
        String userId FK
        String nome
        CategoryType tipo
    }
    Transaction {
        String id PK
        String userId FK
        String accountId FK
        String categoryId FK "opcional"
        TransactionType tipo
        Int valorCentavos
        Date data
        String descricao
        String transferId "opcional"
        DateTime criadoEm
    }
    Budget {
        String id PK
        String userId FK
        String categoryId FK
        String mes
        Int limiteCentavos
    }
```

- Valores em centavos inteiros preservam a precisão dos cálculos.
- Uma transferência gera dois lançamentos com o mesmo `transferId`, uma saída e uma entrada, ambos sem categoria. Os totais de receitas e despesas consideram apenas os tipos `RECEITA` e `DESPESA`.
- Cada usuário pode definir um orçamento por categoria e mês (`YYYY-MM`).
- Contas, categorias, lançamentos e orçamentos identificam o proprietário por `userId`. A API deve filtrar as consultas pelo usuário autenticado.

## Divisão de tarefas

| Integrante | Papel | Escopo combinado |
|---|---|---|
| Kaio | Backend, infraestrutura e testes | Compose, API, regras de negócio, telas de lançamentos, dashboard e importação, testes |
| Yran | Documentação, dados de exemplo e cadastros | Ambiente e Git, seed, CSV, telas de contas e categorias, diagramas e README |
| Ambos | Revisão | Comentar e revisar os PRs do colega |

## Fluxo de trabalho

A equipe registra requisitos nas issues, desenvolve em branches como `feature/*` e envia pull requests para a `main`. O colega revisa antes do merge. Os prefixos dos commits indicam o tipo de mudança, como `feat:`, `fix:`, `docs:` e `test:`.
