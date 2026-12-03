# Diagramas

## Arquitetura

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

## Modelo de dados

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
