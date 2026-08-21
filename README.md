# 🗄️ qa-database-testing-framework (Phase 4 — SDET Portfolio Showcase)

> **Enterprise-Grade Production-Style Database Quality Engineering Framework**  
> Built with **TypeScript (`strict: true`)**, **Playwright Test**, **SQLite (`better-sqlite3`)**, **Docker**, **GitHub Actions CI/CD**, and modern SDET architectural patterns.

---

## 🎯 Project Overview & Purpose

The `qa-database-testing-framework` is a portfolio-ready Database Quality Engineering framework designed for senior SDET and QA Automation Engineering review. It provides end-to-end coverage across database client abstractions, atomic transactions, foreign key integrity, advanced SQL aggregations/JOINs, parameterization security, query SLA timing, containerized execution, runtime schema validation, database health readiness, structured secret-safe logging, and CI/CD quality gates.

---

## 🏛️ System Architecture & Layered System Flow

```mermaid
graph TD
    A[Test Suites / Specs] -->|1. Consumes Fixtures & Builders| B[src/fixtures/test.fixture.ts]
    B -->|2. Provisions Isolated DB Path| C[src/clients/database/SqliteDatabaseClient.ts]
    C -->|3. Implements Interface| D[src/clients/database/DatabaseClient.ts Contract]
    C -->|4. Applies DDL Schema & Version| E[config/schema.sql - version 1.0.0]
    A -->|5. Asserts State via Domain Helpers| F[src/utils/db-assertions.ts]
    A -->|6. Audits Health & Observability| G[src/utils/db-health.ts & db-observability.ts]
    A -->|7. Measures Execution Duration| H[src/utils/query-timer.ts]
    C -->|8. Executes Parameterized SQL| I[(Isolated SQLite DB Instance)]
```

### Layered Responsibilities
1. **Tests Layer (`tests/`)**: Contains business-level spec assertions tagged with `@smoke`, `@crud`, `@constraint`, `@transaction`, `@join`, `@aggregation`, `@security`, `@performance`, `@integration`, `@health`, and `@schema`.
2. **Fixtures Layer (`src/fixtures/`)**: Dynamically provisions a clean, isolated SQLite database file per test execution and handles automatic teardown and file unlinking.
3. **Domain Helpers & Assertions Layer (`src/utils/`)**: Encapsulates database assertions (`assertUserExists`, `assertForeignKeyExists`), schema validators (`schema-validator.ts`), health checks (`db-health.ts`), query timing (`query-timer.ts`), and structured secret-safe logging (`logger.ts`).
4. **Client Abstraction Layer (`src/clients/database/`)**: Exposes the `DatabaseClient` contract hiding raw driver specifics from test specs.
5. **Driver Layer (`better-sqlite3`)**: Synchronous native C++ binding delivering fast, deterministic database queries.

---

## 📐 Engineering Decisions

| # | Engineering Decision | Rationale & Justification |
|---|:---|:---|
| **1** | **Why SQLite?** | Provides a zero-dependency, ultra-fast, self-contained database engine allowing deterministic per-test database creation and teardown in milliseconds without external server overhead. |
| **2** | **Why better-sqlite3?** | Delivers synchronous native C++ execution, eliminating async race conditions during database setup while offering superior performance compared to asynchronous SQLite drivers. |
| **3** | **Why Playwright Test?** | Serves as a modern, unified runner providing built-in fixture management, parallel execution control, HTML/JUnit reporting, and first-class TypeScript support. |
| **4** | **Why No ORM?** | Framework purpose is to test actual SQL logic, foreign key integrity, constraints, transactions, and parameterization safety. ORMs hide raw database behavior behind high-level abstractions. |
| **5** | **Why DatabaseClient Abstraction?** | Decouples tests from driver-specific APIs. Prevents spreading raw driver code across test files and enables swapping database implementations seamlessly if required. |
| **6** | **Why Per-Test Database Isolation?** | Dynamically provisioning a unique SQLite file per test (`test_{id}_{title}.db`) guarantees zero cross-test state leakage and eliminates flakiness without shared mutable state. |
| **7** | **Why Explicit Transaction Testing?** | Validates backend ACID compliance, atomic multi-table commits (`users` + `posts`), constraint failure rollbacks, and programmatic rollbacks without partial database state persistence. |
| **8** | **Why Parameterized Queries?** | Prevents SQL injection vulnerabilities and ensures inputs are treated strictly as data literals rather than executable SQL code. |
| **9** | **Why Runtime Schema Metadata Validation?** | Inspects live database structure via SQLite PRAGMAs (`PRAGMA table_info`, `PRAGMA foreign_key_list`) and `schema_version` tracking rather than relying on raw text file comparisons. |
| **10** | **Why Docker?** | Reproduces a clean, containerized Node.js LTS test execution environment across developer workstations and CI runners without environment drift. |
| **11** | **Why CI Smoke Gate?** | Executes critical health and connectivity checks first to fail fast on environment or schema regressions before running the full regression suite. |
| **12** | **Why Worker Concurrency Strategy?** | Per-test isolated database files eliminate `SQLITE_BUSY` file locking conflicts, allowing dynamic worker scaling via `TEST_WORKERS` environment configuration. |
| **13** | **Why Query SLA is Not a Load Test?** | `DB_QUERY_SLA_MS` measures query execution timing as a lightweight regression guard against unexpected query slowdowns, not as a heavy production load benchmark. |

---

## 🔺 Test Pyramid & Execution Matrix

```
       / \
      /   \     API -> DB Integration (@integration)
     /-----\
    /       \    Security, Performance & Transactions (@security, @performance, @transaction)
   /---------\
  /           \   Relational & Aggregations (@join, @aggregation, @constraint, @crud)
 /-------------\
/               \  Smoke, Health & Schema Integrity (@smoke, @health, @schema, @connection)
-----------------
```

### Execution Command Matrix

| Test Category | Command | Target Specs & Tags | Execution Time |
|:---|:---|:---|:---|
| **Type Check** | `npm run typecheck` | Strict TypeScript compilation (`strict: true`) | ~1s |
| **Lint Audit** | `npm run lint` | ESLint rules for TypeScript & Playwright | ~1s |
| **Smoke Suite** | `npm run test:db:smoke` | `@smoke` (`@health`, `@schema`, `@integration`) | ~400ms |
| **Database Health** | `npm run test:db:health` | `health.spec.ts` (`@health`) | ~400ms |
| **Runtime Schema** | `npm run test:db:schema` | `schema.spec.ts` (`@schema`) | ~350ms |
| **Connection & DDL** | `npm run test:db:connection` | `connection.spec.ts` (`@connection`) | ~320ms |
| **User CRUD** | `npm run test:db:users` | `users.spec.ts` (`@crud`) | ~330ms |
| **Negative Tests** | `npm run test:db:negative` | `negative.spec.ts` (`@negative`) | ~340ms |
| **Constraints & FK** | `npm run test:db:constraints` | `constraints.spec.ts` (`@constraint`) | ~360ms |
| **Transactions & Rollback** | `npm run test:db:transactions` | `transactions.spec.ts` (`@transaction`) | ~350ms |
| **Relational JOINs** | `npm run test:db:joins` | `joins.spec.ts` (`@join`) | ~420ms |
| **Aggregations & Pages** | `npm run test:db:aggregation` | `aggregation.spec.ts` (`@aggregation`) | ~530ms |
| **Security & Secrets** | `npm run test:db:security` | `sql-safety.spec.ts` & `secret-hygiene.spec.ts` (`@security`) | ~400ms |
| **Query SLA Timing** | `npm run test:db:performance` | `performance.spec.ts` (`@performance`) | ~330ms |
| **API-DB Integration** | `npm run test:api-db` | `user-api-db.spec.ts` (`@integration`) | ~360ms |
| **Full Regression** | `npm run test:db:regression` | Non-smoke regression suite | ~720ms |
| **Full Suite** | **`npm run test`** | **Complete Playwright Test Suite (56+ Tests)** | **~850ms** |
| **Docker Execution** | `npm run docker:test` | Containerized Playwright suite in Docker Compose | ~2s |

---

## 🔍 Database Observability & Secret Safety

- **Structured Logging (`src/utils/logger.ts`)**: `dbLogger` produces secret-safe structured output tracking operation type, table name, duration, and affected rows:
  ```text
  [DB] INSERT users | 2.15ms | rows=1
  [DB] SELECT users | 1.05ms | rows=1
  [DB] TRANSACTION COMMIT | 3.42ms
  ```
- **Diagnostics Inspection (`src/utils/db-observability.ts`)**: Returns connection status, SQLite version, schema version (`'1.0.0'`), `PRAGMA foreign_keys` status, table lists, and row count matrices.
- **Automated Secret Scanner (`tests/database/secret-hygiene.spec.ts`)**: Scans source files and configuration templates ensuring `.env` files are git-ignored and no tokens or credentials are committed.

---

## ⚙️ CI/CD Quality Pipeline (.github/workflows/database-tests.yml)

The framework enforces 8 sequential quality gates on every push and pull request:
1. **Gate 1**: Clean dependency installation (`npm ci`).
2. **Gate 2**: TypeScript strict type compilation check (`npm run typecheck`).
3. **Gate 3**: ESLint static code analysis (`npm run lint`).
4. **Gate 4**: Database health & schema version validation (`npm run test:db:health`, `npm run test:db:schema`).
5. **Gate 5**: Fast smoke regression suite (`npm run test:db:smoke`).
6. **Gate 6**: Full database regression suite (`npm run test:db:regression`).
7. **Gate 7**: API ➔ Database end-to-end integration suite (`npm run test:api-db`).
8. **Gate 8**: Report & trace artifact upload (`actions/upload-artifact@v4`).

---

## 🚀 Environment Setup & Local / Docker Execution

### Local Prerequisites & Execution
```bash
# 1. Install dependencies
npm ci

# 2. Copy environment file template
cp .env.example .env

# 3. Run full static analysis and test suite
npm run typecheck
npm run lint
npm run test
```

### Containerized Execution via Docker
```bash
# Run full containerized test suite inside Docker Compose
npm run docker:test
```

---

## 💡 Engineering Trade-Offs & SQLite Limitations

1. **SQLite vs Client-Server RDBMS**: SQLite is selected for fast, self-contained, deterministic SDET testing without external database server overhead.
2. **Type Affinity**: SQLite converts numeric strings in integer columns automatically. Tests document and assert this behavior cleanly.
3. **Foreign Keys**: `PRAGMA foreign_keys = ON;` is explicitly enabled on every connection initialization.
