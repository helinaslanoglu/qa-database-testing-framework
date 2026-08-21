# 🗄️ qa-database-testing-framework (Phase 3)

> **Production-Like Database Quality Engineering & SDET Testing Framework**  
> Built with **TypeScript (`strict: true`)**, **Playwright Test**, **SQLite (`better-sqlite3`)**, **Docker**, **GitHub Actions CI/CD**, and enterprise-grade quality architecture.

---

## 🎯 Project Overview & SDET Architecture

The `qa-database-testing-framework` is a portfolio-grade Database Quality Engineering framework designed for senior QA Automation / SDET review. It provides end-to-end coverage across database client abstractions, atomic transactions, foreign key integrity, advanced SQL aggregations/JOINs, parameterization security, query SLA timing, containerized execution, runtime schema validation, database health checks, and CI/CD quality gates.

```mermaid
graph TD
    A[GitHub Actions CI/CD Pipeline] -->|8 Sequential Quality Gates| B[Container / Local Runner]
    B -->|Docker / Docker Compose| C[Playwright Test Runner]
    C -->|Dynamic Workers & Config| D[src/config/env.config.ts]
    C -->|Provisions Per-Test DB| E[src/fixtures/test.fixture.ts]
    E -->|Loads Schema DDL & Version| F[config/schema.sql - version 1.0.0]
    C -->|Executes Health & Schema Audits| G[src/utils/db-health.ts & schema-validator.ts]
    C -->|Consumes Data Factories| H[src/data/user.factory.ts & post.factory.ts]
    C -->|Uses Assertions & Helpers| I[src/utils/db-assertions.ts, transaction-helper.ts, query-timer.ts, sql-safety.ts]
    E -->|Executes Parameterized Queries| J[(Isolated SQLite Instance)]
```

---

## 📂 Project Directory Structure

```
qa-database-testing-framework/
├── .github/
│   └── workflows/
│       └── database-tests.yml      # 8-Gate GitHub Actions CI/CD Pipeline
├── config/
│   └── schema.sql                  # DDL schema (users, posts, schema_version = 1.0.0)
├── src/
│   ├── clients/
│   │   └── database/
│   │       ├── DatabaseClient.ts       # Database client contract interface
│   │       └── SqliteDatabaseClient.ts # better-sqlite3 driver wrapper implementation
│   ├── config/
│   │   └── env.config.ts           # Centralized environment & SLA configuration
│   ├── data/
│   │   ├── post.factory.ts         # Post relational test data builder factory
│   │   └── user.factory.ts         # User test data builder factory
│   ├── fixtures/
│   │   └── test.fixture.ts         # Isolated per-test database fixture
│   ├── models/
│   │   ├── database.model.ts       # Generic query parameter & result types
│   │   ├── post.model.ts           # Strictly typed Post record interfaces
│   │   └── user.model.ts           # Strictly typed User record interfaces
│   └── utils/
│       ├── db-assertions.ts        # Domain-specific database assertion helpers
│       ├── db-health.ts            # Database health & readiness check utility
│       ├── db-helpers.ts           # Schema introspection & cleanup helpers
│       ├── query-timer.ts          # Performance SLA query duration timer
│       ├── schema-validator.ts     # PRAGMA runtime schema metadata validator
│       ├── sql-safety.ts           # SQL injection parameterization safety checker
│       └── transaction-helper.ts   # Transaction execution & rollback wrapper
├── tests/
│   ├── api-db/
│   │   └── user-api-db.spec.ts     # API -> DB lifecycle validation (@smoke @integration)
│   └── database/
│       ├── aggregation.spec.ts     # Filtering, sorting, pagination, COUNT (@aggregation)
│       ├── connection.spec.ts      # DB connection & schema sanity tests (@connection)
│       ├── constraints.spec.ts     # FK, UNIQUE, NOT NULL, CASCADE tests (@constraint)
│       ├── health.spec.ts          # Database health & readiness checks (@smoke @health)
│       ├── joins.spec.ts           # INNER, LEFT, multi-table queries (@join)
│       ├── negative.spec.ts        # Constraint failure & SQLite semantics (@negative)
│       ├── performance.spec.ts     # Query duration measurement SLA tests (@performance)
│       ├── schema.spec.ts          # Runtime schema metadata & versioning (@smoke @schema)
│       ├── secret-hygiene.spec.ts  # Automated credential leak scanner (@security)
│       ├── sql-safety.spec.ts      # SQL injection safety tests (@security)
│       ├── transactions.spec.ts    # Commit, rollback & atomic transaction tests (@transaction)
│       └── users.spec.ts           # User CRUD operation tests (@crud)
├── .dockerignore                   # Docker build ignore rules
├── .env.example                    # Environment variable configuration template
├── .eslintrc.json                  # Strict ESLint configuration
├── .gitignore                      # Git ignore rules for DB artifacts and secrets
├── docker-compose.yml              # Container service orchestration
├── Dockerfile                      # Node.js LTS test runner container build
├── package.json                    # Project scripts and dependencies
├── playwright.config.ts            # Playwright Test runner configuration
├── README.md                       # Architectural documentation
└── tsconfig.json                   # Strict TypeScript compiler options
```

---

## ⚡ Key SDET Features (Phase 3 Enhancements)

### 1. Docker & Containerized Test Runner
- **Deterministic Build**: [Dockerfile](file:///Users/apple/qa-data-proj/qa-database-testing-framework/Dockerfile) builds Node.js 20 LTS environment with native compilation toolchains for `better-sqlite3`.
- **Orchestration**: [docker-compose.yml](file:///Users/apple/qa-data-proj/qa-database-testing-framework/docker-compose.yml) orchestrates containerized test execution with mounted report volumes.
- **Security**: Runs as non-root user (`USER node`).

### 2. Database Health & Readiness Checks (`src/utils/db-health.ts`)
- Evaluates database health before executing test suites (`checkDatabaseHealth`):
  1. Connection open verification.
  2. `SELECT 1` execution test.
  3. `PRAGMA foreign_keys` enforcement status.
  4. Required schema table existence (`users`, `posts`, `schema_version`).
- Evaluated via `@smoke @health` test suite.

### 3. Runtime Schema Metadata Validation & Versioning (`src/utils/schema-validator.ts`)
- Inspects live database metadata using SQLite PRAGMA APIs rather than text file comparisons:
  - `PRAGMA table_info` column types, primary key flags, NOT NULL constraints.
  - `PRAGMA foreign_key_list` ON DELETE CASCADE rules.
  - `schema_version` table version matching `'1.0.0'`.
- Evaluated via `@smoke @schema` test suite.

### 4. 8-Gate CI/CD Quality Pipeline (`.github/workflows/database-tests.yml`)
- **Gate 1**: Clean dependency installation (`npm ci`).
- **Gate 2**: TypeScript strict type check (`npm run typecheck`).
- **Gate 3**: ESLint quality audit (`npm run lint`).
- **Gate 4**: Database health & schema validation (`npm run test:db:health`, `npm run test:db:schema`).
- **Gate 5**: Fast smoke regression suite (`npm run test:db:smoke`).
- **Gate 6**: Full database regression suite (`npm run test:db:regression`).
- **Gate 7**: API ➔ Database integration validation (`npm run test:api-db`).
- **Gate 8**: Playwright report & trace artifact uploading.

### 5. Automated Secret Hygiene Scanner (`tests/database/secret-hygiene.spec.ts`)
- Scans source code and environment templates to ensure `.env` is git-ignored, no hardcoded API keys/passwords exist, and `.env.example` contains safe placeholders only.

---

## ⚡ Parallel Execution Strategy & Engineering Decision

- **Architecture**: The framework dynamically provisions an isolated SQLite database file per test (`test_{id}_{title}.db`) inside `src/fixtures/test.fixture.ts`.
- **Parallel Safety**: Because every test operates on its own dedicated database file with independent schema initialization and teardown unlinking, cross-test state contamination and SQLite file locking (`SQLITE_BUSY`) are eliminated.
- **Worker Configuration**: Worker count is configurable via `TEST_WORKERS` environment variable (defaults to `1` for deterministic local execution or scales to multi-core parallelism when configured).

---

## 🚀 Execution Command Matrix

| Command | Purpose | Playwright Tag |
| :--- | :--- | :--- |
| `npm run typecheck` | Validates TypeScript types (`strict: true`) | - |
| `npm run lint` | Runs ESLint for TypeScript & Playwright | - |
| `npm run test` | Runs the entire test suite | All |
| `npm run test:db:health` | Runs database health & readiness checks | `@health` |
| `npm run test:db:schema` | Runs runtime schema metadata & versioning tests | `@schema` |
| `npm run test:db:smoke` | Runs fast smoke test suite | `@smoke` |
| `npm run test:db:regression` | Runs full regression test suite | Non-smoke specs |
| `npm run test:db:connection` | Runs database connection specs | `@connection` |
| `npm run test:db:users` | Runs User CRUD specs | `@crud` |
| `npm run test:db:negative` | Runs negative constraint & SQLite semantic tests | `@negative` |
| `npm run test:db:constraints` | Runs Foreign Key & integrity constraint tests | `@constraint` |
| `npm run test:db:transactions` | Runs transaction commit & rollback tests | `@transaction` |
| `npm run test:db:joins` | Runs relational JOIN specs | `@join` |
| `npm run test:db:aggregation` | Runs filtering, sorting & pagination specs | `@aggregation` |
| `npm run test:db:security` | Runs parameterization & secret hygiene tests | `@security` |
| `npm run test:db:performance` | Runs query duration performance SLA tests | `@performance` |
| `npm run test:api-db` | Runs API-to-database integration tests | `@integration` |
| `npm run docker:test` | Runs test suite inside Docker Compose container | Containerized |

---

## 💡 Engineering Trade-Offs & SQLite Limitations

1. **SQLite vs Client-Server RDBMS**: SQLite is used for fast, deterministic, self-contained local SDET framework validation without requiring heavyweight database server infrastructure.
2. **Type Affinity**: SQLite converts numeric strings in integer columns. Tests explicitly document and assert this behavior.
3. **Foreign Keys**: `PRAGMA foreign_keys = ON;` is enforced on every connection setup.
