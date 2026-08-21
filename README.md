# 🗄️ qa-database-testing-framework

> **Portfolio-Grade Production-Style Database Testing Framework**  
> Built with **TypeScript**, **Playwright Test**, **SQLite (`better-sqlite3`)**, and modern SDET quality engineering architectural patterns.

---

## 🎯 Project Overview & Purpose

The `qa-database-testing-framework` is an enterprise-grade database quality engineering solution demonstrating advanced SQL validation, relational integrity, ACID transaction behavior, parameterization safety, and performance timing.

### Why Database Testing Matters for QA / SDET Engineers
- **Data Integrity Verification**: UI and API tests only verify what is rendered or returned. Direct database testing verifies that business logic correctly persists data, enforces foreign keys, maintains unique constraints, and applies default column values.
- **Backend Edge Case Coverage**: Triggers, unique constraints, foreign keys, and nullability rules often fail silently at the API boundary. Direct SQL testing catches backend data corruption early.
- **Fast & Deterministic Feedback**: Direct database state setup and assertions execute in milliseconds compared to slow end-to-end browser workflows.
- **Test Isolation & Clean Slate**: Database-level fixtures allow tests to initialize isolated database instances per test, preventing test state leakage and flakiness.

---

## 🏗️ Architecture & Technology Stack

```mermaid
graph TD
    A[Playwright Test Runner] -->|Injects Fixture| B[src/fixtures/test.fixture.ts]
    B -->|Instantiates Isolated Instance| C[src/clients/database/SqliteDatabaseClient.ts]
    C -->|Implements Interface| D[src/clients/database/DatabaseClient.ts]
    C -->|Loads Multi-Table DDL| E[config/schema.sql]
    C -->|Reads SLA & Paths| F[src/config/env.config.ts]
    A -->|Consumes Data Factories| G[src/data/user.factory.ts & post.factory.ts]
    A -->|Uses Utilities & Assertions| H[src/utils/db-assertions.ts, transaction-helper.ts, query-timer.ts, sql-safety.ts]
    C -->|Executes Parameterized Queries| I[(Isolated SQLite DB Instance)]
```

### Technology Stack
- **Language**: TypeScript (`strict: true`)
- **Test Runner**: Playwright Test (`@playwright/test`)
- **Database Engine**: SQLite via synchronous native driver (`better-sqlite3`)
- **Config Management**: `dotenv`
- **Linting & Code Quality**: ESLint (`@typescript-eslint`, `eslint-plugin-playwright`)
- **Package Manager**: `npm`

---

## 📁 Directory & Folder Structure

```
qa-database-testing-framework/
├── config/
│   └── schema.sql                  # Multi-table DDL schema (users, posts)
├── src/
│   ├── clients/
│   │   └── database/
│   │       ├── DatabaseClient.ts       # Database client contract interface
│   │       └── SqliteDatabaseClient.ts # better-sqlite3 driver wrapper implementation
│   ├── config/
│   │   └── env.config.ts           # Environment configuration & SLA manager
│   ├── data/
│   │   ├── post.factory.ts         # Post relational test data factory
│   │   └── user.factory.ts         # User test data factory
│   ├── fixtures/
│   │   └── test.fixture.ts         # Isolated Playwright database fixture
│   ├── models/
│   │   ├── database.model.ts       # Generic SQL parameter & query result interfaces
│   │   ├── post.model.ts           # Strictly typed Post record interfaces
│   │   └── user.model.ts           # Strictly typed User record interfaces
│   └── utils/
│       ├── db-assertions.ts        # Domain-specific database assertion helpers
│       ├── db-helpers.ts           # Database schema introspection utilities
│       ├── query-timer.ts          # Execution duration SLA timing helper
│       ├── sql-safety.ts           # SQL injection safety & parameterization checker
│       └── transaction-helper.ts   # Transaction & rollback execution wrapper
├── tests/
│   ├── api-db/
│   │   └── user-api-db.spec.ts     # API -> Database full lifecycle validation (@integration)
│   └── database/
│       ├── aggregation.spec.ts     # Filtering, sorting, pagination, COUNT (@aggregation)
│       ├── connection.spec.ts      # DB connection & schema sanity tests (@connection)
│       ├── constraints.spec.ts     # FK, UNIQUE, NOT NULL, CASCADE tests (@constraint)
│       ├── joins.spec.ts           # INNER, LEFT, multi-table queries (@join)
│       ├── negative.spec.ts        # Constraint failure & SQLite semantics (@negative)
│       ├── performance.spec.ts     # Query duration measurement SLA tests (@performance)
│       ├── sql-safety.spec.ts      # SQL injection safety tests (@security)
│       ├── transactions.spec.ts    # Commit, rollback & atomic transaction tests (@transaction)
│       └── users.spec.ts           # User CRUD operation tests (@crud)
├── .env.example                    # Environment variable configuration template
├── .eslintrc.json                  # Strict ESLint configuration
├── .gitignore                      # Git ignore rules for DB artifacts and secrets
├── package.json                    # Project scripts and dependencies
├── playwright.config.ts            # Playwright Test runner configuration
├── README.md                       # Architectural documentation
└── tsconfig.json                   # Strict TypeScript compiler options
```

---

## 📊 Database Schema & Relational Model

The database schema is initialized deterministically from `config/schema.sql`:

```sql
-- DDL for users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    age INTEGER,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- DDL for posts table (Relational table referencing users)
CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## ⚡ Phase 2 — Advanced Quality Engineering Capabilities

### 1. Relational Query & JOIN Validation (`joins.spec.ts` - `@join`)
- **INNER JOIN**: Verifies exact matching records across `users` and `posts`.
- **LEFT JOIN**: Verifies retrieval of users with and without associated posts (null handling).
- **One-to-Many Relationships**: Validates multi-post retrieval per author.

### 2. Advanced SQL Filtering, Aggregation & Pagination (`aggregation.spec.ts` - `@aggregation`)
- **Filtering**: Exact match, partial match (`LIKE`), numeric range (`>=`), and boolean status.
- **Sorting**: Multi-field `ORDER BY ASC / DESC`.
- **Pagination**: Boundary testing with `LIMIT` and `OFFSET` (page 1, page 2, out-of-range offset).
- **Aggregates**: `COUNT(*)`, `COUNT(WHERE)`, and `DISTINCT` value verification.
- **Conditional Updates & Deletes**: Targeted modifications without side effects on unrelated rows.

### 3. Data Integrity & Constraint Verification (`constraints.spec.ts` - `@constraint`)
- **Foreign Key Integrity**: Enforces valid user references (`PRAGMA foreign_keys = ON;`).
- **Cascade Deletion**: Verifies automatic post removal when parent user is deleted.
- **Strict Constraints**: Validates `UNIQUE` email and `NOT NULL` columns.

### 4. Atomic Transactions & Explicit Rollbacks (`transactions.spec.ts` - `@transaction`)
- **Commit Flow**: Atomic multi-table insertion (`users` + `posts`) committed successfully.
- **Rollback Flow**: Transactional rollback when secondary operation fails (zero persisted state).
- **Explicit Rollback**: Programmatic rollback on business condition failure.

### 5. Parameterization & SQL Injection Safety (`sql-safety.spec.ts` - `@security`)
- Tests malicious payloads (`' OR '1'='1`, `'; DROP TABLE users; --`, `" OR ""="`).
- Validates parameterization safety ensuring input parameters are treated strictly as data literals.

### 6. Query Timing Performance & Regression Testing (`performance.spec.ts` - `@performance`)
- Measures query execution duration via `measureQuery()`.
- Asserts query duration against configurable SLA threshold (`DB_QUERY_SLA_MS=100`).

---

## 🔄 Test Isolation Strategy

To eliminate test interdependence and flakiness:
1. Every test run consumes Playwright's custom `db` fixture in `src/fixtures/test.fixture.ts`.
2. The fixture generates a unique temporary SQLite database file for each test execution (`test_{id}_{title}.db`).
3. Schema DDL is executed dynamically from `config/schema.sql` on the clean database file.
4. Upon test completion, the connection is safely closed and the temporary database file is unlinked.

---

## 🚀 Environment Setup & Execution Commands

### Execution Commands

| Command | Description | Tag |
| :--- | :--- | :--- |
| `npm run typecheck` | Validates TypeScript types (`strict: true`) | - |
| `npm run lint` | Runs ESLint for TypeScript & Playwright | - |
| `npm run test` | Runs the entire test suite | All |
| `npm run test:db:connection` | Runs connection and schema tests | `@connection` |
| `npm run test:db:users` | Runs CRUD database tests | `@crud` |
| `npm run test:db:negative` | Runs negative constraint & SQLite semantic tests | `@negative` |
| `npm run test:db:constraints` | Runs FK, NOT NULL & constraint tests | `@constraint` |
| `npm run test:db:transactions` | Runs transaction commit & rollback tests | `@transaction` |
| `npm run test:db:joins` | Runs relational INNER/LEFT JOIN tests | `@join` |
| `npm run test:db:aggregation` | Runs filtering, sorting & pagination tests | `@aggregation` |
| `npm run test:db:security` | Runs SQL injection safety tests | `@security` |
| `npm run test:db:performance` | Runs query performance timing SLA tests | `@performance` |
| `npm run test:api-db` | Runs API-to-database integration tests | `@integration` |

---

## 💡 SQLite Specific Limitations & Engineering Decisions

When testing SQLite databases compared to client-server RDBMS engines (e.g., PostgreSQL / MySQL):
1. **Type Affinity**: SQLite allows flexible typing unless `STRICT` mode tables are defined. Inserting a string representation of an integer (e.g. `'35'`) into an `INTEGER` column converts it automatically rather than throwing an error.
2. **Concurrency**: SQLite locks the database file during write operations. Tests are executed sequentially (`workers: 1`) or use isolated per-test database files to prevent file locking conflicts (`SQLITE_BUSY`).
3. **Foreign Key Enforcement**: SQLite requires `PRAGMA foreign_keys = ON;` to be explicitly executed on connection establishment.
