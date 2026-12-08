# Controle Financeiro Pessoal — Teste Técnico (Proposta 5)

## Grupo

Grupo KaioYran · Proposta 5 — Controle financeiro pessoal.

| Integrante | GitHub |
|---|---|
| Kaio Guilherme Bauer | @KaioBauer |
| Yran Mauro | @yranmauro |

## O problema

O protótipo ajuda clientes de uma fintech a organizar receitas e despesas do mês, acompanhar gastos por categoria e planejar limites. Cada usuário tem seus próprios dados: contas (carteira, banco, cartão), categorias, lançamentos, transferências entre contas, orçamentos mensais e lançamentos recorrentes.

## Funcionalidades entregues

- [x] Cadastro e login com JWT; todas as rotas de negócio exigem token e só enxergam os dados do usuário logado.
- [x] Contas e categorias: listar, criar, editar e excluir (sem apagar o que tem lançamentos, orçamentos ou recorrências).
- [x] Lançamentos de receita e despesa com filtros por mês, conta e categoria.
- [x] Transferência entre contas: gera dois lançamentos vinculados e **não conta como receita nem despesa**.
- [x] Orçamento mensal por categoria com alertas em **80%** (amarelo) e **100%** (vermelho).
- [x] Dashboard do mês: receitas, despesas, saldo, gráfico de despesas por categoria e alertas de orçamento.
- [x] Importação de lançamentos por CSV: as linhas válidas entram e as inválidas são listadas com o motivo.
- [x] Valores sempre em **centavos inteiros** (sem `float`), no banco, na API e na conversão do que o usuário digita.
- [x] Docker Compose sobe banco, API e interface com um único comando, aplicando migrações e dados de demonstração.
- [x] 63 testes automatizados (Vitest + Supertest).
- [x] **Bônus:** comparativo com o mês anterior no dashboard.
- [x] **Bônus:** lançamentos recorrentes (ex.: aluguel todo dia 10).

## Tecnologias

| Tecnologia | Uso | Por quê |
|---|---|---|
| Node.js 20, TypeScript e Express 5 | API | Tipagem dos contratos e tratamento central de erros (inclusive de handlers `async`) |
| Prisma 6 | Migrações, consultas e seed | Um schema descreve tabelas e relações; migrações versionadas |
| PostgreSQL 16 | Persistência | Transações e restrições de integridade (unique, chaves estrangeiras) |
| Zod | Validação | Erros estruturados por campo, com mensagens em português |
| JWT e bcrypt | Autenticação | Token sem estado para a API e senha armazenada como hash |
| Multer | Upload do CSV | Leitura do arquivo em memória, com limite de tamanho |
| React 19, Vite, React Router e Axios | Interface | Componentes reutilizáveis e cliente HTTP com token e prefixo comum |
| Recharts | Gráfico do dashboard | Despesas por categoria |
| nginx e Docker Compose | Entrega e execução | Proxy de mesma origem (`/api`) e rede compartilhada |
| Vitest e Supertest | Testes da API | Requisições HTTP reais contra o app, com o Prisma simulado |

## Como rodar

Só é preciso ter o **Docker com Compose**. Não precisa de Node nem de `.env`.

```sh
git clone https://github.com/KaioBauer/teste-tecnico-kaioyran.git
cd teste-tecnico-kaioyran
docker compose up --build
```

Quando os três serviços estiverem prontos (`docker compose ps` mostra `healthy`), abra **http://localhost:3000**.

Na subida, o backend aplica as migrações (`prisma migrate deploy`) e roda o seed (`prisma db seed`). Os dois são idempotentes: reiniciar não duplica dados.

- Parar: `docker compose down`
- Apagar **todos os dados locais** e recomeçar do zero: `docker compose down -v`

### Variáveis de ambiente (opcional)

Todas as variáveis têm valor padrão no `docker-compose.yml`. Para mudar portas ou credenciais, copie o exemplo e edite: `cp .env.example .env` (no CMD do Windows, `copy .env.example .env`).

| Variável | Padrão | Para que serve |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `financeiro` | Credenciais do banco (o Compose monta a `DATABASE_URL` com elas) |
| `JWT_SECRET` | `troque-este-segredo` | Segredo de assinatura dos tokens |
| `JWT_EXPIRES_IN` | `1d` | Validade do token |
| `BACKEND_PORT` | `8080` | Porta da API no host |
| `FRONTEND_PORT` | `3000` | Porta da interface no host |

## Acessos

| Serviço | Endereço padrão |
|---|---|
| Interface | http://localhost:3000 |
| API (direto) | http://localhost:8080/health |
| API (pela interface) | http://localhost:3000/api/health |
| Banco dentro da rede do Compose | `db:5432` (não publicado no host) |

### Usuário de demonstração

| E-mail | Senha |
|---|---|
| `teste@teste.com` | `123456` |

O seed cria para ele, no **mês atual e no anterior**:

- 3 contas (Carteira, Nubank, Cartão Visa) e 7 categorias (Salário, Freelance, Alimentação, Transporte, Moradia, Lazer, Saúde).
- Lançamentos de receita e despesa e uma transferência Nubank → Carteira.
- Um **aluguel recorrente** todo dia 10.
- 3 orçamentos no mês atual, escolhidos para mostrar os três estados: Lazer **estourado**, Alimentação **em alerta** (≥ 80%) e Transporte **dentro do limite**.

Também é possível criar um usuário novo pela tela **Criar conta**.

## Como usar (roteiro rápido)

1. Entre com o usuário de demonstração.
2. **Dashboard**: veja receitas, despesas e saldo do mês, a variação em relação ao mês anterior, o gráfico por categoria e os alertas de orçamento. Use ‹ › para trocar de mês.
3. **Lançamentos**: filtre por mês, conta e categoria; crie um lançamento digitando o valor como `12,50`; marque **Repetir todo mês** para torná-lo recorrente; use **Nova transferência** para mover dinheiro entre contas.
4. **Contas** e **Categorias**: cadastre, edite e exclua.
5. **Orçamentos**: defina o limite mensal de uma categoria de despesa.
6. **Importar CSV**: envie o arquivo [`exemplos/lancamentos.csv`](exemplos/lancamentos.csv). Ele tem 10 linhas válidas e 3 inválidas, e a tela mostra o motivo de cada rejeição.

## Endpoints da API

Base: `http://localhost:8080` (ou `http://localhost:3000/api` pela interface).

**Convenções**
- Exceto `/health`, `/auth/register` e `/auth/login`, todas as rotas exigem `Authorization: Bearer <token>`. Sem token, ou com token inválido, a resposta é `401`.
- Cada usuário só enxerga os próprios dados; recurso de outro usuário → `404`.
- Valores em **centavos inteiros** (`valorCentavos`, `limiteCentavos`); datas `YYYY-MM-DD`; meses `YYYY-MM`.
- Erros sempre no formato `{ "erro": "mensagem", "detalhes": [{ "campo": "...", "mensagem": "..." }] }`. Os códigos são `400` (validação), `401`, `404`, `409` (conflito, ex.: nome repetido), `422` (regra de negócio) e `500`.

### Saúde e autenticação

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| GET | `/health` | — | `200 { status: "ok", db: "ok" }` · `503` se o banco estiver fora |
| POST | `/auth/register` | `{ nome, email, senha }` (senha ≥ 6) | `201 { token, usuario }` · `400` · `409` e-mail já cadastrado |
| POST | `/auth/login` | `{ email, senha }` | `200 { token, usuario }` · `401` |
| GET | `/auth/me` | — | `200 { id, nome, email }` |

### Contas e categorias

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| GET | `/accounts` | — | `200 [{ id, nome, tipo }]` (tipo: `CARTEIRA`, `BANCO` ou `CARTAO`) |
| POST | `/accounts` | `{ nome, tipo }` | `201` · `400` · `409` nome repetido |
| PUT | `/accounts/:id` | `{ nome, tipo }` | `200` · `400` · `404` · `409` |
| DELETE | `/accounts/:id` | — | `204` · `404` · `409` se tiver lançamentos ou recorrências |
| GET | `/categories` | — | `200 [{ id, nome, tipo }]` (tipo: `RECEITA` ou `DESPESA`) |
| POST | `/categories` | `{ nome, tipo }` | `201` · `400` · `409` |
| PUT | `/categories/:id` | `{ nome, tipo }` | `200` · `400` · `404` · `409` |
| DELETE | `/categories/:id` | — | `204` · `404` · `409` se tiver lançamentos, orçamentos ou recorrências |

### Lançamentos

| Método | Rota | Corpo / query | Resposta |
|---|---|---|---|
| GET | `/transactions` | `?mes=YYYY-MM&conta=<id>&categoria=<id>` (opcionais) | `200 [lançamento]`, mais recente primeiro |
| GET | `/transactions/:id` | — | `200` · `404` |
| POST | `/transactions` | `{ descricao, valorCentavos, data, tipo, accountId, categoryId }` | `201` · `400` |
| PUT | `/transactions/:id` | mesmo corpo | `200` · `400` · `404` · `422` se for transferência |
| DELETE | `/transactions/:id` | — | `204` · `404` · `422` se for transferência |
| POST | `/transactions/import` | multipart, campo `arquivo` (CSV, até 1 MB) | `200 { importadas, rejeitadas: [{ linha, motivo }] }` · `400` |

Formato do lançamento:
```json
{ "id": "...", "tipo": "DESPESA", "valorCentavos": 18990, "data": "2026-12-02", "descricao": "Mercado",
  "transferId": null, "recurrenceId": null, "conta": { "id": "...", "nome": "Nubank" },
  "categoria": { "id": "...", "nome": "Alimentação" } }
```

Validação: descrição obrigatória, `valorCentavos` inteiro maior que zero, data existente (`2026-02-31` → `400`), `tipo` `RECEITA` ou `DESPESA`. Conta e categoria precisam ser do próprio usuário, e a categoria precisa ser do mesmo tipo do lançamento.

### Transferências

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| POST | `/transfers` | `{ contaOrigemId, contaDestinoId, valorCentavos, data, descricao? }` | `201 { transferId, saida, entrada }` · `400` · `422` origem = destino |
| DELETE | `/transfers/:transferId` | — | `204` (remove as duas pernas) · `404` |

### Orçamentos

| Método | Rota | Corpo / query | Resposta |
|---|---|---|---|
| GET | `/budgets` | `?mes=YYYY-MM` (opcional) | `200 [{ id, mes, limiteCentavos, categoria }]` |
| POST | `/budgets` | `{ categoryId, mes, limiteCentavos }` (categoria de despesa) | `201` · `400` · `409` já existe para a categoria no mês |
| PUT | `/budgets/:id` | mesmo corpo | `200` · `400` · `404` · `409` |
| DELETE | `/budgets/:id` | — | `204` · `404` |
| GET | `/budgets/status` | `?mes=YYYY-MM` (padrão: mês atual) | `200 [{ budgetId, categoryId, categoria, gasto, limite, percentual, status }]` |

`status`: `OK`, `ALERTA_80` (gasto ≥ 80% do limite) ou `ESTOURADO` (≥ 100%). A lista vem ordenada da mais crítica para a menos.

### Dashboard

| Método | Rota | Query | Resposta |
|---|---|---|---|
| GET | `/dashboard` | `?mes=YYYY-MM` (padrão: mês atual) | totais do mês, despesas por categoria e comparativo |

```json
{ "mes": "2026-12", "receitasCentavos": 535000, "despesasCentavos": 193070, "saldoCentavos": 341930,
  "despesasPorCategoria": [{ "categoryId": "...", "categoria": "Moradia", "totalCentavos": 120000 }],
  "mesAnterior": { "mes": "2026-11", "receitasCentavos": 535000, "despesasCentavos": 193070, "saldoCentavos": 341930 },
  "variacaoPercentual": { "receitas": 0, "despesas": 0, "saldo": 0 } }
```
`variacaoPercentual` é `null` quando o valor do mês anterior é zero.

### Lançamentos recorrentes

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| GET | `/recurrences` | — | `200 [recorrência]` |
| POST | `/recurrences` | `{ descricao, valorCentavos, tipo, accountId, categoryId, diaDoMes, inicio, fim? }` | `201` · `400` |
| PUT | `/recurrences/:id` | mesmo corpo (+ `ativo` opcional) | `200` · `400` · `404` |
| PATCH | `/recurrences/:id` | `{ ativo }` | `200` · `404` |
| DELETE | `/recurrences/:id` | — | `204` · `404` |

`diaDoMes` vai de 1 a 28, para existir em todos os meses. `inicio` e `fim` usam `YYYY-MM`, e `fim` é opcional.

Os lançamentos de cada mês são gerados **sob demanda**: ao consultar `/transactions?mes=`, `/dashboard?mes=` ou `/budgets/status?mes=`, o sistema cria os lançamentos das recorrências ativas daquele mês que ainda não existirem. Consultar de novo não duplica, por causa do índice único `(recurrenceId, data)`. Editar, desativar ou excluir uma recorrência não altera os lançamentos já gerados.

## Importação de CSV

O [arquivo de exemplo](exemplos/lancamentos.csv) usa UTF-8, separador ponto e vírgula e este cabeçalho:

```csv
data;descricao;valor;tipo;categoria;conta
2026-12-01;Feira;45.20;DESPESA;Alimentação;Carteira
```

| Coluna | Regra |
|---|---|
| `data` | `YYYY-MM-DD` e precisa existir no calendário |
| `descricao` | obrigatória |
| `valor` | em reais, com ponto ou vírgula decimal (`45.20` ou `45,20`), maior que zero |
| `tipo` | `RECEITA` ou `DESPESA` |
| `categoria` | nome de uma categoria do usuário **do mesmo tipo** (sem diferenciar maiúsculas) |
| `conta` | nome de uma conta do usuário (sem diferenciar maiúsculas) |

As linhas válidas são importadas e as inválidas voltam com o número da linha no arquivo (o cabeçalho é a linha 1) e o motivo, **sem bloquear as válidas**. Com o arquivo de exemplo e o usuário de demonstração, o resultado é:

```json
{ "importadas": 10, "rejeitadas": [
  { "linha": 12, "motivo": "Valor vazio" },
  { "linha": 13, "motivo": "Data inválida (use AAAA-MM-DD)" },
  { "linha": 14, "motivo": "Conta \"Banco Inexistente\" não encontrada" } ] }
```

Cabeçalho errado, arquivo ausente ou arquivo maior que 1 MB → `400`.

## Testes

Com Node.js 20 e npm:

```sh
cd backend
npm ci
npx prisma generate
npm test
```

Os testes **não precisam de banco**: usam Supertest contra o app Express com o Prisma simulado (`vi.mock`). São 63 testes em 6 arquivos:

| Arquivo | O que cobre |
|---|---|
| `tests/regras.test.ts` | 0,10 + 0,20 = exatamente 30 centavos; datas inválidas; alertas 85% → `ALERTA_80`, 110% → `ESTOURADO` e os limites exatos; transferência fora dos totais; CSV misto usando o próprio `exemplos/lancamentos.csv` |
| `tests/lancamentos.test.ts` | Usuário A recebe 404 ao buscar lançamento do usuário B; sem valor ou com data inválida → 400; transferência cria 2 lançamentos vinculados numa transação; mesma conta → 422; filtros; importação; status dos orçamentos; dashboard |
| `tests/recorrencias.test.ts` | Consultar o mesmo mês duas vezes não duplica; recorrência desativada não gera mês novo; período início/fim; validações |
| `tests/auth.test.ts` | Cadastro com senha em hash; e-mail duplicado → 409; login; rota sem token → 401; token inválido → 401 |
| `tests/cadastros.test.ts` | CRUD de contas e categorias, nome repetido → 409, exclusão bloqueada → 409, isolamento por usuário |
| `tests/health.test.ts` | Health check com banco ok (200) e fora (503); rota inexistente → 404 |

Para conferir com o banco real, suba a stack e acesse http://localhost:3000/api/health. Para conferir que o seed é idempotente, rode `docker compose exec backend npx prisma db seed` e veja que as quantidades não mudam.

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

O navegador acessa o frontend e envia as requisições para a mesma origem, em `/api`. O nginx remove esse prefixo e encaminha a chamada ao backend pela rede do Compose. Isso evita configuração de CORS e permite compilar o frontend sem fixar o endereço da API. O Prisma acessa o banco, cujos dados ficam no volume `pgdata`.

O backend só sobe depois que o banco responde ao healthcheck, e o frontend só depois que o backend responde em `/health`.

### Modelo de dados

```mermaid
erDiagram
    User ||--o{ Account : possui
    User ||--o{ Category : organiza
    User ||--o{ Transaction : registra
    User ||--o{ Budget : define
    User ||--o{ Recurrence : agenda
    Account ||--o{ Transaction : movimenta
    Account ||--o{ Recurrence : usa
    Category |o--o{ Transaction : classifica
    Category ||--o{ Budget : limita
    Category ||--o{ Recurrence : classifica
    Recurrence |o--o{ Transaction : gera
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
        String recurrenceId FK "opcional"
        DateTime criadoEm
    }
    Budget {
        String id PK
        String userId FK
        String categoryId FK
        String mes
        Int limiteCentavos
    }
    Recurrence {
        String id PK
        String userId FK
        String accountId FK
        String categoryId FK
        CategoryType tipo
        Int valorCentavos
        String descricao
        Int diaDoMes
        String inicio
        String fim "opcional"
        Boolean ativo
    }
```

### Decisões técnicas

- **Dinheiro em centavos inteiros.** Os valores ficam em `Int` no banco e na API. A conversão do que o usuário digita (`"12,50"`) e do CSV (`"45.20"`) é feita por texto, sem `parseFloat`, para evitar erros como `0.1 + 0.2 = 0.30000000000000004`.
- **Transferência = dois lançamentos.** Uma saída (`TRANSF_SAIDA`) na conta de origem e uma entrada (`TRANSF_ENTRADA`) no destino, com o mesmo `transferId` e sem categoria, gravadas na mesma transação do banco. Os totais de receitas e despesas consideram apenas `RECEITA` e `DESPESA`.
- **Orçamento único por categoria e mês**, garantido pela restrição `@@unique([userId, categoryId, mes])`.
- **Isolamento por usuário.** Todas as consultas filtram pelo `userId` do token; tentar acessar o recurso de outro usuário responde `404`, sem revelar que ele existe.
- **Recorrências geradas sob demanda**, de forma idempotente pelo índice único `(recurrenceId, data)`. Não precisa de agendador (cron).
- **Erros padronizados** num único middleware: `ZodError` → 400 com detalhes por campo; erros de regra (`AppError`) → o status deles; o resto → 500 sem expor detalhes internos.

### Limitações conhecidas

- Ao excluir um lançamento gerado por uma recorrência ainda ativa, ele volta a ser gerado na próxima consulta daquele mês. Para pular meses, desative a recorrência ou defina o `fim`.
- A importação de CSV não aceita `;` dentro da descrição.

## Divisão de tarefas

| Integrante | Papel | Entregas |
|---|---|---|
| Kaio | Backend, infraestrutura, interface das regras de negócio e testes | Docker Compose, Dockerfiles e nginx; schema e migrações; autenticação; API de contas, categorias, lançamentos, transferências, orçamentos, dashboard, importação e recorrências; telas de login, lançamentos, dashboard, orçamentos e importação; testes automatizados |
| Yran | Documentação, dados de exemplo e cadastros | Ambiente e Git (`.env.example`, `.gitignore`); seed e CSV de exemplo; telas de contas e categorias; diagramas e README |
| Ambos | Revisão | Revisão e comentários nos PRs um do outro antes do merge |

## Fluxo de trabalho

A equipe registra os requisitos em issues, desenvolve em branches `feature/*` e envia pull requests para a `main`. O colega revisa antes do merge. Os commits seguem o padrão Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `build:`, `chore:`).

| PR | Conteúdo |
|---|---|
| #25 | Estrutura base: Docker, backend, frontend e schema |
| #26 | Ambiente, seed, CSV de exemplo, telas de contas e categorias, diagramas e README |
| #27 | Autenticação, CRUD de contas e categorias, login e cadastro |
| #28 | Regras de negócio: lançamentos, transferências, orçamentos, dashboard e importação |
| #29 | Telas de lançamentos, dashboard, orçamentos e importação |
| #30 | Lançamentos recorrentes (bônus) |
