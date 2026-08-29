# ti8m Restaurant

A restaurant app with a Spring Boot 4 REST backend, a public guest Angular 22 app for browsing the menu, placing orders and making reservations, and a staff manager Angular 22 app for the orders and reservations dashboard.

## Modules

| Path | Stack | Port | Purpose |
|---|---|---|---|
| `backend/` | Spring Boot 4 / Java / Maven | 8080 | REST API + Postgres |
| `frontend/` | Angular 22 | 4200 | guest: menu, reservation, order |
| `manager-app/` | Angular 22 | 4300 | staff: orders + reservations dashboard |

## Prerequisites

- Java 25
- Node 22+
- npm 11+
- Docker

## Running locally

```bash
docker compose up -d postgres
```

```bash
cd backend && ./mvnw spring-boot:run
```

```bash
cd frontend && npm ci && npm start
```

```bash
cd manager-app && npm ci && npm start
```

Alternatively, build and start all four services (postgres + backend + both Angular apps) with a single command:

```bash
docker compose up --build
```

This exposes the guest app at `http://localhost:4200` and the manager dashboard at `http://localhost:4300`; both proxy `/api/` to the backend.

## Manager login

A development MANAGER account is seeded on startup **only under the `dev` Spring profile**:

- email: `manager@restaurant.local`
- password: see `DevStaffSeeder`

## Tests

```bash
cd backend && ./mvnw verify
```

```bash
cd frontend && npm test
```

```bash
cd manager-app && npm test
```

Note: the backend integration tests require Docker (Testcontainers, for Postgres).

## API docs

Swagger UI at `http://localhost:8080/swagger-ui.html`.
