# 🗄️ qa-database-testing-framework (Phase 1)

> **Portfolio-Grade Production-Style Database Testing Framework**  
> Built with **TypeScript**, **Playwright Test**, **SQLite (`better-sqlite3`)**, and modern SDET architectural patterns.

---

## 🎯 Project Overview & Purpose

The `qa-database-testing-framework` is a modern, maintainable database testing solution designed to demonstrate senior QA Automation / SDET engineering practices. It provides a clean database client abstraction layer, dynamic schema management, test data factories, domain-oriented database assertions, and strict per-test database isolation.

### Why Database Testing Matters for QA / SDET Engineers
- **Data Integrity Verification**: UI and API tests only verify what is rendered or returned. Direct database testing verifies that business logic correctly persists data, maintains constraints, and applies default column values.
- **Backend Edge Case Coverage**: Triggers, unique constraints, foreign keys, and nullability rules often fail silently at the API boundary. Direct SQL testing catches backend data corruption early.
- **Fast & Deterministic Feedback**: Direct database state setup and assertions execute in milliseconds compared to slow end-to-end browser workflows.
- **Test Isolation & Clean Slate**: Database-level fixtures allow tests to initialize isolated database instances, preventing test state leakage and flakiness.

---

## 🏗️ Architecture & Technology Stack

```mermaid
graph TD
    A[Playwright Test Suite] -->|Consumes| B[src/fixtures/test.fixture.ts]
    B -->|Instantiates per test| C[src/clients/database/SqliteDatabaseClient.ts]
    C -->|Implements| D[src/clients/database/DatabaseClient.ts Interface]
    C -->|Loads Schema| E[config/schema.sql]
    C -->|Reads Config| F[src/config/env.config.ts]
    A -->|Uses Factories| G[src/data/user.factory.ts]
    A -->|Uses Utilities & Assertions| H[src/utils/db-assertions.ts & db-helpers.ts]
    C -->|Executes Prepared SQL| I[(SQLite Test DB)]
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
│   └── schema.sql                  # Database DDL schema initialization script
├── src/
│   ├── clients/
│   │   └── database/
│   │       ├── DatabaseClient.ts       # Database client interface contract
│   │       └── SqliteDatabaseClient.ts # better-sqlite3 implementation wrapper
│   ├── config/
│   │   └── env.config.ts           # Environment variable manager & path resolution
│   ├── data/
│   │   └── user.factory.ts         # Deterministic test data builders
│   ├── fixtures/
│   │   └── test.fixture.ts         # Playwright fixture providing isolated db context
│   ├── models/
│   │   ├── database.model.ts       # Generic DB query result & parameter types
│   │   └── user.model.ts           # Strictly typed User record interfaces
│   └── utils/
│       ├── db-assertions.ts        # Domain-specific database assertion helpers
│       └── db-helpers.ts           # Database introspection & cleanup utilities
├── tests/
│   ├── api-db/
│   │   └── user-api-db.spec.ts     # API -> Database foundation validation
│   └── database/
│       ├── connection.spec.ts      # DB connection & schema sanity tests
│       ├── negative.spec.ts        # Constraint & negative error path testing
│       └── users.spec.ts           # CRUD database operation tests
├── .env.example                    # Environment variable template
├── .eslintrc.json                  # ESLint configuration
├── .gitignore                      # Git ignore rules for DB artifacts and secrets
├── package.json                    # Project scripts and dependencies
├── playwright.config.ts            # Playwright Test runner configuration
├── README.md                       # Architectural documentation
└── tsconfig.json                   # Strict TypeScript compiler options
```

---

## 📊 Database Schema

The database schema is initialized deterministically from `config/schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    age INTEGER,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
```

---

## 🧪 Test Strategy & Coverage

### 1. Connection & Schema Verification (`connection.spec.ts`)
- Database connection lifecycle validation.
- Schema verification ensuring `users` table exists.
- Column structure inspection (`id`, `first_name`, `last_name`, `email`, `age`, `is_active`, `created_at`).
- SELECT query execution and basic abstraction capability verification.

### 2. CRUD Operations (`users.spec.ts`)
- **CREATE**: Inserts valid user records, verifies auto-incremented primary key generation, and checks field persistence.
- **READ**: Queries records by ID and unique email address.
- **UPDATE**: Updates specific fields (`first_name`, `age`, `is_active`) and verifies targeted modification without side effects.
- **DELETE**: Removes user records and asserts absence using `assertUserNotExists()`.
- **DEFAULT VALUES**: Validates automatic application of `is_active = 1` and `created_at` timestamp generation.

### 3. Negative & Constraint Testing (`negative.spec.ts`)
- **Duplicate Email Constraint**: Verifies throwing of `UNIQUE constraint failed: users.email`.
- **NOT NULL Violations**: Verifies rejection of missing required fields like `first_name`.
- **Non-Existent Records**: Validates querying, updating, and deleting non-existent IDs return `null` or `0` changes cleanly.
- **SQLite Semantics**: Tests and documents SQLite-specific behavior (e.g., type affinity).

### 4. API → Database Validation Foundation (`user-api-db.spec.ts`)
- Architectural demonstration of multi-tier validation:  
  `API Request Layer` ➔ `Response Payload Validation` ➔ `DB Sync/Insert` ➔ `Direct SQL Assertion`.

---

## 🔄 Test Isolation Strategy

To eliminate test interdependence and flakiness:
1. Every test run consumes Playwright's custom `db` fixture in `src/fixtures/test.fixture.ts`.
2. The fixture generates a unique temporary SQLite database file for each test execution (`test_{id}_{title}.db`).
3. Schema DDL is executed dynamically from `config/schema.sql` on the clean database file.
4. Upon test completion, the connection is safely closed and the temporary database file is unlinked.

---

## 💡 SQLite Specific Limitations & Semantics

When testing SQLite databases compared to client-server RDBMS engines (e.g., PostgreSQL / MySQL):
1. **Type Affinity**: SQLite allows flexible typing unless `STRICT` mode tables are defined. Inserting a string representation of an integer (e.g. `'35'`) into an `INTEGER` column converts it automatically rather than throwing an error.
2. **Concurrency**: SQLite locks the database file during write operations. Tests are executed sequentially (`workers: 1`) or use isolated per-test database files to prevent file locking conflicts (`SQLITE_BUSY`).
3. **Foreign Key Enforcement**: SQLite requires `PRAGMA foreign_keys = ON;` to be explicitly executed on connection establishment.

---

## 🚀 Environment Setup & Execution Commands

### Prerequisites
- **Node.js**: v18+ 
- **npm**: v9+

### Setup
```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

### Execution Commands

| Command | Description |
| :--- | :--- |
| `npm run typecheck` | Validates TypeScript types with `tsc --noEmit` (0 errors expected) |
| `npm run lint` | Runs ESLint for TypeScript and Playwright rules (0 errors/warnings) |
| `npm run test` | Runs the full Playwright automated test suite |
| `npm run test:db` | Runs all database test specs in `tests/database/` |
| `npm run test:db:connection` | Runs database connection & schema verification tests |
| `npm run test:db:users` | Runs user CRUD database tests |
| `npm run test:db:negative` | Runs negative constraint & SQLite semantic tests |
| `npm run test:api-db` | Runs the API-to-database validation foundation test |

---

## 🔮 Roadmap & Future Directions

### Current Scope (Phase 1)
- [x] Pure SQLite client abstraction (`DatabaseClient`)
- [x] Strict TypeScript models (`UserRecord`, `CreateUserData`)
- [x] Deterministic test data factories (`user.factory.ts`)
- [x] Isolated Playwright `db` test fixture with teardown
- [x] Domain assertion helpers (`assertUserExists`, `assertRowCount`)
- [x] CRUD, Negative, and API-DB foundation test suites

### Phase 2 (Planned)
- Multi-table relational schemas (e.g., `orders`, `user_roles`).
- Database seeders and dynamic builder factories.
- In-memory database fixture optimizations and transaction rollback fixtures.

### Phase 3 (Planned)
- Production-grade database containerization with **Docker** & **PostgreSQL**.
- GitHub Actions CI/CD pipeline integration.
- Full End-to-End workflows integrating real HTTP API services, database verification, and Playwright UI tests.
