# ti8m-ai-project — Code Review & Task Plan

Repository root: `~/Projects/ti8m-ai-project`
Modules: `backend/` (Spring Boot 4.0.7, Java, Maven), `frontend/` (Angular 22, guest app), `manager-app/` (Angular 22, staff app).

Baseline measured on 2026-08-29:
- `frontend`: `npx ng test --watch=false` → 60 tests pass. `npx eslint .` → clean.
- `manager-app`: `npx ng test --watch=false` → 17 tests pass (5 files). `npx eslint .` → clean.
- `backend`: `./mvnw compile` **fails** in this environment — the global `~/.m2/settings.xml` mirrors `*` to a private CodeArtifact repo that returns 401. See T01.

---

## Part 1 — Review findings

### Blocking / build
| # | Finding | Location |
|---|---|---|
| B1 | Backend cannot build: global Maven mirror `nivel-codeartifact` intercepts all downloads, 401 Unauthorized. Project has no local settings override. | `backend/pom.xml`, no `backend/.mvn/` |
| B2 | No root `README.md`. Three modules, no documented way to start the stack. | repo root |
| B3 | `docker-compose.yml` only defines `postgres` + `backend`. Neither Angular app is in it. | `docker-compose.yml` |

### Correctness bugs
| # | Finding | Location |
|---|---|---|
| C1 | Backend emits problem code `ILLEGAL_STATUS_TRANSITION`; manager frontend only knows `ILLEGAL_TRANSITION`. Every 409 renders the generic error. | `backend/.../GlobalExceptionHandler.java:81` vs `manager-app/src/app/core/error-mapper.ts` |
| C2 | Backend emits `INVALID_CREDENTIALS` on failed login; manager `KNOWN_ERROR_CODES` lacks it → generic message instead of "wrong password". | same pair |
| C3 | Backend emits `NOT_FOUND`; guest frontend `KNOWN_ERROR_CODES` lacks it, although `reservation-view.spec.ts:56` explicitly feeds a `NOT_FOUND` body. | `frontend/src/app/core/error-mapper.ts` |
| C4 | `OrderStatusControlComponent` hardcodes `errors.ILLEGAL_TRANSITION` for *any* failure (network, 500, 401) instead of mapping the Problem Details body. | `manager-app/src/app/orders/order-status-control.component.ts` |
| C5 | `PollingService.pollWhileActive` has no error handling inside `switchMap`. One failed HTTP poll terminates the observable forever — the orders/reservations pages silently stop refreshing until reload. | `manager-app/src/app/shared/polling.service.ts` |
| C6 | `SessionRateLimiter.isBlocked` reads and prunes a non-thread-safe `ArrayDeque` **outside** the `synchronized (recent)` block that `recordFailure` uses. Concurrent session-open requests on the same table can corrupt the deque. | `backend/.../order/SessionRateLimiter.java` |
| C7 | `OrderService.place()` calls `Instant.now()` three times (validation, reminder, invoice). Non-atomic clock reads; also untestable without freezing system time. No `Clock` bean exists although `SessionRateLimiter` already accepts one. | `backend/.../order/OrderService.java`, `OrderSessionService.java` |

### Security
| # | Finding | Location |
|---|---|---|
| S1 | `ManagerSecurityConfig` ends with `.anyRequest().permitAll()`. Any endpoint added in the future is public by default. | `backend/.../manager/security/ManagerSecurityConfig.java` |
| S2 | `DevStaffSeeder` creates `manager@restaurant.local` / `manager123` in **every** profile and logs the plaintext password at INFO. | `backend/.../manager/auth/DevStaffSeeder.java` |
| S3 | `JwtService` falls back to a hardcoded default secret. A production deployment that forgets `MANAGER_JWT_SECRET` starts happily with a publicly-known signing key. | `backend/.../manager/security/JwtService.java` |
| S4 | `authInterceptor` attaches `Authorization: Bearer <jwt>` to **every** outbound HttpClient request, including `GET /i18n/en.json`. | `manager-app/src/app/auth/auth.interceptor.ts` |

### Simplification / duplication
| # | Finding | Location |
|---|---|---|
| D1 | **All 23 Angular components use inline `template:` strings.** `order.ts` is 304 lines, `reserve.ts` 302, `landing.ts` 158, `filter-bar.component.ts` 140. No `.html` file exists in either app. | both apps |
| D2 | Naming is inconsistent: `frontend` uses `order.ts` / `class Order`, `manager-app` uses `orders-page.component.ts` / `class OrdersPageComponent`. | both apps |
| D3 | `GlobalExceptionHandler` has 13 near-identical handler methods that differ only in (exception, status, code). | `backend/.../common/GlobalExceptionHandler.java` |
| D4 | `core/currency.ts`, `i18n/transloco-loader.ts` and `testing/transloco-testing.ts` are byte-identical copies in both apps; `core/error-mapper.ts` differs only in the code list. | both apps |
| D5 | `OrdersPageComponent.refresh()` duplicates the subscribe body of the constructor; `statuses` is a plain field while everything else is a signal. | `manager-app/src/app/orders/orders-page.component.ts` |
| D6 | `header.ts` declares an empty `styles: \`\``. Dead code. | `frontend/src/app/layout/header.ts` |
| D7 | `tsconfig.json` in both apps is missing `"strict": true` and `"strictTemplates": true` — Angular's own defaults. | `frontend/tsconfig.json`, `manager-app/tsconfig.json` |
| D8 | `manager-app` has 17 tests over 5 files; **zero** component tests. `frontend` has 60. | `manager-app/src` |
| D9 | `landing.ts` animates on scroll with no `prefers-reduced-motion` guard. | `frontend/src/app/pages/landing.ts` |

---

## Part 2 — Tasks

Rules that apply to **every** task below:

1. Work on one task at a time, in the given order. Do not start a task before the previous one is finished.
2. After each task, run the verification commands listed in that task. If they fail, fix the code until they pass. Never mark a task done with a failing command.
3. Never delete or weaken an existing test to make it pass.
4. Never introduce `any` in TypeScript. Never add `@ts-ignore` or `eslint-disable`.
5. Do not change public HTTP paths, JSON field names, or database migrations unless the task says so explicitly.
6. Do not reformat files you are not changing.
7. Keep every existing `data-testid` attribute exactly as it is — tests select on them.
8. Commit nothing. Leave the changes in the working tree.

---

### T01 — Make the backend build without the corporate Maven mirror

**Problem:** `cd backend && ./mvnw compile` fails with
`Could not transfer artifact org.springframework.boot:spring-boot-starter-parent:pom:4.0.7 from/to nivel-codeartifact (...): status code: 401`
because the user-global `~/.m2/settings.xml` mirrors `*` to a private repository.

**Do:**
1. Create the directory `backend/.mvn/`.
2. Create `backend/.mvn/settings.xml` with exactly this content:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0">
  <localRepository>${user.home}/.m2/repository</localRepository>
  <profiles>
    <profile>
      <id>central-only</id>
      <repositories>
        <repository>
          <id>central</id>
          <url>https://repo.maven.apache.org/maven2</url>
          <releases><enabled>true</enabled></releases>
          <snapshots><enabled>false</enabled></snapshots>
        </repository>
      </repositories>
      <pluginRepositories>
        <pluginRepository>
          <id>central</id>
          <url>https://repo.maven.apache.org/maven2</url>
          <releases><enabled>true</enabled></releases>
          <snapshots><enabled>false</enabled></snapshots>
        </pluginRepository>
      </pluginRepositories>
    </profile>
  </profiles>
  <activeProfiles>
    <activeProfile>central-only</activeProfile>
  </activeProfiles>
</settings>
```
3. Create `backend/.mvn/maven.config` containing exactly one line:
```
-s.mvn/settings.xml
```
(no space between `-s` and the path — that is the required `maven.config` syntax).
4. Do NOT touch `~/.m2/settings.xml`. Do NOT put any credential or token into the repository.

**Verify:** `cd backend && ./mvnw -DskipTests compile` exits 0.

---

### T02 — Add a root README.md

**Do:** Create `README.md` at the repository root with these sections, in this order:

- `# ti8m Restaurant` — one paragraph: a restaurant app with a Spring Boot REST backend, a public guest Angular app, and a staff manager Angular app.
- `## Modules` — a markdown table with columns `Path | Stack | Port | Purpose` and exactly three rows: `backend/` (Spring Boot 4 / Java / Maven, 8080, REST API + Postgres), `frontend/` (Angular 22, 4200, guest: menu, reservation, order), `manager-app/` (Angular 22, 4300, staff: orders + reservations dashboard).
- `## Prerequisites` — Java 25 (read the exact version from `backend/pom.xml` `<java.version>` and write that number), Node 22+, npm 11+, Docker.
- `## Running locally` — four fenced `bash` blocks, one per step: (1) `docker compose up -d postgres`, (2) `cd backend && ./mvnw spring-boot:run`, (3) `cd frontend && npm ci && npm start`, (4) `cd manager-app && npm ci && npm start`.
- `## Manager login` — state that a development MANAGER account is seeded on startup **only under the `dev` Spring profile** and give the email `manager@restaurant.local`. Do not print the password; write "password: see `DevStaffSeeder`".
- `## Tests` — three fenced blocks: `cd backend && ./mvnw verify`, `cd frontend && npm test`, `cd manager-app && npm test`. Note that backend integration tests require Docker (Testcontainers).
- `## API docs` — Swagger UI at `http://localhost:8080/swagger-ui.html`.

**Verify:** `README.md` exists at repo root and every command it lists is copy-pasteable.

---

### T03 — Fix the Problem Details error-code mismatches

**Problem:** three codes the backend emits are unknown to the frontends (findings C1, C2, C3).

**Do:**
1. In `manager-app/src/app/core/error-mapper.ts`, change the `KNOWN_ERROR_CODES` array to exactly:
```ts
export const KNOWN_ERROR_CODES = [
  'ILLEGAL_STATUS_TRANSITION',
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'NOT_FOUND',
  'UNAUTHORIZED',
  'FORBIDDEN'
] as const;
```
2. In `manager-app/public/i18n/en.json`, inside the `errors` object: rename the key `ILLEGAL_TRANSITION` to `ILLEGAL_STATUS_TRANSITION` (keep its existing English text), and add two new keys:
   - `"INVALID_CREDENTIALS": "Wrong email or password."`
   - `"NOT_FOUND": "Not found."`
3. In `frontend/src/app/core/error-mapper.ts`, add `'NOT_FOUND'` to the end of the `KNOWN_ERROR_CODES` array.
4. In `frontend/public/i18n/en.json`, inside `errors`, add `"NOT_FOUND": "We couldn't find that reservation."`
5. Search both apps for the literal string `ILLEGAL_TRANSITION` and replace every remaining occurrence with `ILLEGAL_STATUS_TRANSITION`.

**Verify:** `cd frontend && npx eslint . && npx ng test --watch=false` and `cd manager-app && npx eslint . && npx ng test --watch=false` both pass. `grep -r "ILLEGAL_TRANSITION" frontend/src manager-app/src manager-app/public frontend/public` returns nothing.

---

### T04 — Map real errors in the order status control

**File:** `manager-app/src/app/orders/order-status-control.component.ts`

**Problem:** the `error:` callback always sets `'errors.ILLEGAL_TRANSITION'`, regardless of what actually failed (finding C4).

**Do:**
1. Import `problemDetailsToTranslocoKey` from `../core/error-mapper`.
2. Change the `error:` callback of the `updateStatus(...)` subscription so it receives the error argument and sets `this.errorKey.set(problemDetailsToTranslocoKey(err?.error))` instead of the hardcoded key. Keep the existing rollback (`this.advance.emit(previous)`) and `this.busy.set(false)`.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false` passes.

---

### T05 — Stop the polling stream from dying on the first error

**File:** `manager-app/src/app/shared/polling.service.ts`

**Problem:** `fn()` errors propagate out of `switchMap` and complete the observable permanently (finding C5). Also `document` is referenced as a global instead of being injected.

**Do:**
1. Inject the DOM document: add `private readonly doc = inject(DOCUMENT);` using `inject` from `@angular/core` and `DOCUMENT` from `@angular/common`. Replace both `document` references with `this.doc`.
2. Wrap the inner `fn()` call so a failed poll is swallowed and polling continues:
   - Add a second parameter to `pollWhileActive`: `onError?: (err: unknown) => void`.
   - Inside the inner `switchMap(() => fn())`, pipe `catchError((err) => { onError?.(err); return EMPTY; })` onto `fn()` so one failure skips that tick instead of terminating the stream.
3. Import `catchError` from `rxjs/operators` (or from `rxjs`, matching the existing import style in the file).
4. Update the class JSDoc to state that a failed poll is skipped and polling continues.

**Then update both call sites:**
- `manager-app/src/app/orders/orders-page.component.ts`
- `manager-app/src/app/reservations/reservations-page.component.ts`

In each, pass a second argument `() => this.loading.set(false)` to `pollWhileActive`, and keep the existing `error:` handler in `subscribe` as-is.

**Also add a test** `manager-app/src/app/shared/polling.service.spec.ts` that:
- uses `TestBed` and `vi.useFakeTimers()`,
- calls `pollWhileActive(1000, fn)` where `fn` returns `throwError(...)` on the first call and `of(42)` afterwards,
- advances timers and asserts that the subscriber eventually receives `42` (i.e. the stream survived the first failure).

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false` passes and the new spec is green.

---

### T06 — Fix the SessionRateLimiter data race

**File:** `backend/src/main/java/ch/ti8m/restaurant/order/SessionRateLimiter.java`

**Problem:** `isBlocked(long)` calls `prune(recent)` and reads `recent.size()` outside any `synchronized` block, while `recordFailure(long)` mutates the same non-thread-safe `ArrayDeque` inside `synchronized (recent)` (finding C6).

**Do:**
1. In `isBlocked(long tableKey)`, wrap the `prune(...)` call and the size comparison in `synchronized (recent) { ... }`, using the same monitor object that `recordFailure` uses.
2. Make sure `recordFailure` and `reset` also mutate only inside `synchronized (recent)`.
3. Do not change the public method signatures, the window duration, or the failure threshold.
4. Add a test method to `backend/src/test/java/ch/ti8m/restaurant/order/SessionRateLimiterTest.java` named `concurrentFailuresAndChecksDoNotCorruptState` that starts 8 threads which each call `recordFailure(1L)` and `isBlocked(1L)` 200 times via an `ExecutorService`, awaits termination, and asserts no exception was thrown and `isBlocked(1L)` is `true` at the end.

**Verify:** `cd backend && ./mvnw -Dtest=SessionRateLimiterTest test` passes.

---

### T07 — Introduce a single injectable Clock

**Problem:** `OrderService` reads `Instant.now()` three separate times per request and `OrderSessionService` reads it once, so different parts of one request can see different times; neither is testable without the system clock (finding C7). `SessionRateLimiter` already has a `Clock` constructor but no `Clock` bean is published.

**Do:**
1. Create `backend/src/main/java/ch/ti8m/restaurant/common/ClockConfig.java`:
   - `@Configuration` class with a `@Bean public Clock clock() { return Clock.systemUTC(); }`.
2. In `SessionRateLimiter`, delete the no-arg constructor `this(Clock.systemUTC())` and keep only the `Clock`-taking constructor, so Spring injects the bean.
3. In `OrderService`: add a `private final Clock clock;` field, add `Clock clock` as the last constructor parameter, and replace **every** `Instant.now()` with `clock.instant()`. In `place(...)`, read the instant **once** into a local `Instant now` at the top of the method and reuse it for `resolveActiveReservation` and `reminderFor`. Change `resolveActiveReservation(String)` to `resolveActiveReservation(String, Instant now)`.
4. In `OrderSessionService`: same treatment — inject `Clock`, replace `Instant.now()` with `clock.instant()`.
5. Update every existing test that constructs these classes directly so it passes a fixed clock, e.g. `Clock.fixed(Instant.parse("2026-01-01T12:00:00Z"), ZoneOffset.UTC)`.

**Verify:** `cd backend && ./mvnw -DskipTests compile` exits 0, then `./mvnw test` (unit tests, `*Test`) passes.

---

### T08 — Deny by default in the security filter chain

**File:** `backend/src/main/java/ch/ti8m/restaurant/manager/security/ManagerSecurityConfig.java`

**Problem:** the chain ends with `.anyRequest().permitAll()` (finding S1).

**Do:**
1. Replace `.anyRequest().permitAll()` with `.anyRequest().denyAll()`.
2. Add these paths to the existing public `requestMatchers(...)` list so nothing that currently works breaks: `"/actuator/health"`, `"/actuator/health/**"`, `"/error"`, `"/v3/api-docs"`.
3. Run the backend integration tests and, for every request that now returns 403 but must stay public, add its exact path to the permit list. Do not solve a failure by reverting to `permitAll()`.
4. Update the class JSDoc to say that unknown paths are denied by default.

**Verify:** `cd backend && ./mvnw verify` passes (requires Docker for Testcontainers). If Docker is unavailable, at minimum `./mvnw -DskipTests compile` must pass and you must state that integration tests were not run.

---

### T09 — Gate the dev staff seeder and stop logging the password

**File:** `backend/src/main/java/ch/ti8m/restaurant/manager/auth/DevStaffSeeder.java`

**Problem:** the seeder creates a known account in every profile and logs its plaintext password (finding S2).

**Do:**
1. Annotate the class with `@Profile("dev")` (`org.springframework.context.annotation.Profile`).
2. Change the log line so it no longer contains the password: `log.info("Seeded dev MANAGER account: email={}", DEV_EMAIL);`.
3. Make `DEV_PASSWORD` overridable: add a constructor parameter `@Value("${manager.dev-seed.password:manager123}") String devPassword`, store it in a final field, and use it instead of the constant. Delete the `DEV_PASSWORD` constant.
4. In `backend/src/main/resources/application.yml`, add `spring.profiles.active: dev` **only if** no active profile is currently configured, so local runs keep working. If an active profile is already set, leave the file alone and instead note the required profile in `README.md`.
5. Check `backend/src/test/java/.../ManagerSecurityIT.java` and any other test that logs in as the seeded manager: add `@ActiveProfiles("dev")` to those test classes if it is missing.

**Verify:** `cd backend && ./mvnw -DskipTests compile` exits 0; `grep -rn "manager123" backend/src/main/java` returns nothing.

---

### T10 — Fail fast on a missing JWT secret

**File:** `backend/src/main/java/ch/ti8m/restaurant/manager/security/JwtService.java`

**Problem:** a hardcoded default signing secret silently applies in production (finding S3).

**Do:**
1. Add a `private static final String DEV_DEFAULT_SECRET` constant holding the current default string.
2. Add `org.springframework.core.env.Environment` as a constructor parameter.
3. In the constructor, after building the key: if the injected secret equals `DEV_DEFAULT_SECRET` **and** the environment's active profiles do not contain `dev` or `test`, throw `new IllegalStateException("MANAGER_JWT_SECRET must be set outside the dev/test profiles")`.
4. If the secret is shorter than 32 bytes, throw `IllegalStateException` with a message saying HS256 needs at least 32 bytes — regardless of profile.
5. Add a unit test `backend/src/test/java/ch/ti8m/restaurant/manager/security/JwtServiceTest.java` covering: (a) a valid custom secret issues and parses a token whose subject and `role` claim round-trip, (b) the default secret with an empty active-profile array throws `IllegalStateException`, (c) a 10-character secret throws `IllegalStateException`.

**Verify:** `cd backend && ./mvnw -Dtest=JwtServiceTest test` passes.

---

### T11 — Only send the Bearer token to the API

**File:** `manager-app/src/app/auth/auth.interceptor.ts`

**Problem:** the JWT is attached to every request including `GET /i18n/en.json` (finding S4).

**Do:**
1. Add a guard: attach the `Authorization` header only when `req.url.startsWith('/api/')`. For any other URL, forward `req` unchanged.
2. Keep the 401 handling as it is, but only trigger the logout+redirect for `/api/` URLs too.
3. Add `manager-app/src/app/auth/auth.interceptor.spec.ts` with two cases: a request to `/api/manager/orders` carries the `Authorization` header; a request to `/i18n/en.json` does not. Use `provideHttpClientTesting` and `HttpTestingController`.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false` passes.

---

### T12 — Collapse GlobalExceptionHandler onto a coded-exception base class

**Problem:** 13 handler methods differ only in (exception type, HTTP status, code string) (finding D3).

**Do:**
1. Create `backend/src/main/java/ch/ti8m/restaurant/common/CodedException.java`:
```java
package ch.ti8m.restaurant.common;

import org.springframework.http.HttpStatus;

/** Base for business rejections that map to an RFC 9457 problem with a machine code. */
public abstract class CodedException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected CodedException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
```
2. Make each of these exception classes extend `CodedException` and pass its status + code up through `super(...)`, preserving the **exact** status and code currently produced by `GlobalExceptionHandler`:

| Exception | Status | Code |
|---|---|---|
| `InvalidDurationException` | `UNPROCESSABLE_ENTITY` | `INVALID_DURATION` |
| `PartyTooLargeException` | `UNPROCESSABLE_ENTITY` | `PARTY_TOO_LARGE` |
| `ItemUnavailableException` | `UNPROCESSABLE_ENTITY` | `ITEM_UNAVAILABLE` |
| `EmptyOrderException` | `UNPROCESSABLE_ENTITY` | `EMPTY_ORDER` |
| `NoActiveReservationException` | `NOT_FOUND` | `NO_ACTIVE_RESERVATION` |
| `InvalidCodeException` | `UNPROCESSABLE_ENTITY` | `INVALID_CODE` |
| `ReservationExpiredException` | `UNPROCESSABLE_ENTITY` | `RESERVATION_EXPIRED` |
| `RateLimitedException` | `TOO_MANY_REQUESTS` | `RATE_LIMITED` |
| `InvalidCredentialsException` | `UNAUTHORIZED` | `INVALID_CREDENTIALS` |
| `IllegalStatusTransitionException` | `CONFLICT` | `ILLEGAL_STATUS_TRANSITION` |
| `NotFoundException` | `NOT_FOUND` | `NOT_FOUND` |

3. **Do not** convert `SlotFullException` — its status depends on `isRacing()`. Leave its dedicated handler in place.
4. In `GlobalExceptionHandler`, delete the 11 handlers listed in the table and replace them with a single:
```java
@ExceptionHandler(CodedException.class)
public ProblemDetail handleCoded(CodedException ex) {
    return problem(ex.getStatus(), ex.getCode(), ex.getMessage());
}
```
5. Keep the `SlotFullException` handler, the `MethodArgumentNotValidException` handler, and the private `problem(...)` helper unchanged.
6. Remove the now-unused imports.

**Verify:** `cd backend && ./mvnw -DskipTests compile` exits 0, then `./mvnw verify` passes. Response bodies must be byte-identical to before for every listed exception.

---

## Part 3 — Angular component refactor (the main goal)

**Target convention** — copy the layout used by `~/IdeaProjects/ramo-control-scs/ramo-control-ui/src/app/components/payment-details/`, which is one folder per component containing `<name>.component.ts`, `<name>.component.html` and (only when there are styles) `<name>.component.scss`.

Applied to this project the rules are:

1. Every component lives in **its own folder** named after the component in kebab-case.
2. The folder contains `<name>.component.ts` and `<name>.component.html`. Add `<name>.component.css` **only** if the component currently has a non-empty `styles:` array.
3. In the `@Component` decorator, `template:` is replaced by `templateUrl: './<name>.component.html'` and `styles:` by `styleUrl: './<name>.component.css'`.
4. Keep `standalone` components with the `imports: [...]` array. **Do not** introduce NgModules — ramo uses `standalone: false` because it is an older codebase; this project must stay standalone.
5. Keep `changeDetection: ChangeDetectionStrategy.OnPush` and the existing `selector` values unchanged.
6. Class names end in `Component`. File names end in `.component.ts`. Spec files end in `.component.spec.ts` and sit in the same folder.
7. The template HTML file contains the template body **only** — no backticks, no surrounding `template:`. Preserve indentation, control-flow blocks (`@if` / `@for` / `@else`), `*transloco="let t"`, every Tailwind class and every `data-testid` exactly.
8. Update every import path, every lazy `loadComponent` in `app.routes.ts`, and every spec import that references a moved file.

The refactor is split into batches so each one stays small. **After every batch** run the app's `npx eslint .` and `npx ng test --watch=false` and make them pass before starting the next batch.

---

### T13 — frontend: shell and layout

Move and rename:

| From | To | Class rename |
|---|---|---|
| `frontend/src/app/app.ts` | `frontend/src/app/app.component.ts` + `.html` | `App` → keep `App` (Angular CLI convention for the root; only extract the template) |
| `frontend/src/app/layout/header.ts` | `frontend/src/app/layout/header/header.component.ts` + `.html` | `Header` → `HeaderComponent` |

Also for `header.ts`: **delete the empty `styles:` array entirely** (finding D6) — do not create a CSS file for it.

Rename `frontend/src/app/app.spec.ts` to `frontend/src/app/app.component.spec.ts`. Update `frontend/src/main.ts`, `frontend/src/app/app.routes.spec.ts` and any file importing `Header` or `App`.

**Verify:** `cd frontend && npx eslint . && npx ng test --watch=false`.

---

### T14 — frontend: menu components

| From | To | Class rename |
|---|---|---|
| `frontend/src/app/menu/menu-grid.ts` | `frontend/src/app/menu/menu-grid/menu-grid.component.ts` + `.html` | `MenuGrid` → `MenuGridComponent` |
| `frontend/src/app/menu/menu-grid.spec.ts` | `frontend/src/app/menu/menu-grid/menu-grid.component.spec.ts` | — |
| `frontend/src/app/pages/menu.ts` | `frontend/src/app/pages/menu/menu.component.ts` + `.html` | `Menu` → `MenuComponent` |

Leave `menu-api.ts`, `menu-grouping.ts`, `menu.models.ts` where they are — they are not components. Update `app.routes.ts`.

**Verify:** `cd frontend && npx eslint . && npx ng test --watch=false`.

---

### T15 — frontend: landing page

| From | To | Class rename |
|---|---|---|
| `frontend/src/app/pages/landing.ts` | `frontend/src/app/pages/landing/landing.component.ts` + `.html` + `.css` | `Landing` → `LandingComponent` |
| `frontend/src/app/pages/landing.spec.ts` | `frontend/src/app/pages/landing/landing.component.spec.ts` | — |

This component **does** have a non-empty `styles:` array — move it verbatim into `landing.component.css` and use `styleUrl`.

While the CSS is being extracted, also fix finding D9: wrap the scroll/reveal animation rules in
```css
@media (prefers-reduced-motion: no-preference) { /* animation rules here */ }
```
so that users who ask for reduced motion see the final state immediately with no transition. Elements must be fully visible (not stuck at `opacity: 0`) when animations are suppressed.

Leave `frontend/src/app/landing/landing.config.ts` where it is. Update `app.routes.ts`.

**Verify:** `cd frontend && npx eslint . && npx ng test --watch=false`.

---

### T16 — frontend: order page (largest template, 304 lines)

| From | To | Class rename |
|---|---|---|
| `frontend/src/app/pages/order.ts` | `frontend/src/app/pages/order/order.component.ts` + `.html` | `Order` → `OrderComponent` |
| `frontend/src/app/pages/order.spec.ts` | `frontend/src/app/pages/order/order.component.spec.ts` | — |

The module-level helper `toPositiveInt` stays in `order.component.ts` above the `@Component` decorator, exactly as it is now.

Keep every one of these `data-testid` values working: `reminder`, `session-dialog`, `session-table`, `session-code`, `session-error`, `start`, `session-table-label`, `menu`, `qty-*`, `cart-total`, `error`, `submit`, `confirm-total`. Keep the `BUG-1 root cause` comment on `canSubmit` in the `.ts` file.

Update `app.routes.ts`.

**Verify:** `cd frontend && npx eslint . && npx ng test --watch=false`.

---

### T17 — frontend: reservation pages

| From | To | Class rename |
|---|---|---|
| `frontend/src/app/pages/reserve.ts` | `frontend/src/app/pages/reserve/reserve.component.ts` + `.html` | `Reserve` → `ReserveComponent` |
| `frontend/src/app/pages/reserve.spec.ts` | `frontend/src/app/pages/reserve/reserve.component.spec.ts` | — |
| `frontend/src/app/pages/reservation-view.ts` | `frontend/src/app/pages/reservation-view/reservation-view.component.ts` + `.html` | `ReservationView` → `ReservationViewComponent` |
| `frontend/src/app/pages/reservation-view.spec.ts` | `frontend/src/app/pages/reservation-view/reservation-view.component.spec.ts` | — |
| `frontend/src/app/reservation/reservation-confirmation.ts` | `frontend/src/app/reservation/reservation-confirmation/reservation-confirmation.component.ts` + `.html` | `ReservationConfirmationView` → `ReservationConfirmationComponent` |
| `frontend/src/app/reservation/reservation-confirmation.spec.ts` | same folder, `.component.spec.ts` | — |

Leave `reservation-api.ts`, `reservation-validation.ts`, `reservation.models.ts`, `google-calendar.ts` and their specs where they are. Update `app.routes.ts` — note the `reserve/:publicId` route.

**Verify:** `cd frontend && npx eslint . && npx ng test --watch=false`. `grep -rn "template: \`" frontend/src` must return nothing.

---

### T18 — manager-app: shell, login, layout

| From | To |
|---|---|
| `manager-app/src/app/app.ts` | `manager-app/src/app/app.component.ts` + `.html` (class stays `App`) |
| `manager-app/src/app/auth/login.component.ts` | `manager-app/src/app/auth/login/login.component.ts` + `.html` |
| `manager-app/src/app/layout/app-shell.component.ts` | `manager-app/src/app/layout/app-shell/app-shell.component.ts` + `.html` |

Class names in `manager-app` are already correct — only the folder layout and template extraction change here. Update `manager-app/src/main.ts` and the two `loadComponent` entries in `app.routes.ts`.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false`.

---

### T19 — manager-app: shared components

| From | To |
|---|---|
| `manager-app/src/app/shared/filter-bar.component.ts` | `manager-app/src/app/shared/filter-bar/filter-bar.component.ts` + `.html` |
| `manager-app/src/app/shared/status-badge.component.ts` | `manager-app/src/app/shared/status-badge/status-badge.component.ts` + `.html` |

`filter.store.ts` and `polling.service.ts` stay in `manager-app/src/app/shared/` — they are not components.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false`.

---

### T20 — manager-app: orders feature

| From | To |
|---|---|
| `orders/order-card.component.ts` | `orders/order-card/order-card.component.ts` + `.html` |
| `orders/order-status-control.component.ts` | `orders/order-status-control/order-status-control.component.ts` + `.html` |
| `orders/order-status-control.component.spec.ts` | `orders/order-status-control/order-status-control.component.spec.ts` |
| `orders/order-status-filter.component.ts` | `orders/order-status-filter/order-status-filter.component.ts` + `.html` |
| `orders/orders-page.component.ts` | `orders/orders-page/orders-page.component.ts` + `.html` |

(paths relative to `manager-app/src/app/`)

`orders.service.ts` and `orders.service.spec.ts` stay directly under `orders/`. The exported helper `sortFifo` stays in `orders-page.component.ts`. Update `app.routes.ts`.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false`.

---

### T21 — manager-app: reservations feature

| From | To |
|---|---|
| `reservations/free-tables-panel.component.ts` | `reservations/free-tables-panel/free-tables-panel.component.ts` + `.html` |
| `reservations/reservation-card.component.ts` | `reservations/reservation-card/reservation-card.component.ts` + `.html` |
| `reservations/reservations-page.component.ts` | `reservations/reservations-page/reservations-page.component.ts` + `.html` |
| `reservations/table-group.component.ts` | `reservations/table-group/table-group.component.ts` + `.html` |
| `reservations/walk-in-finder.component.ts` | `reservations/walk-in-finder/walk-in-finder.component.ts` + `.html` |

`reservations.service.ts` and its spec stay directly under `reservations/`. Update `app.routes.ts`.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false`. `grep -rn "template: \`" manager-app/src` must return nothing.

---

## Part 4 — Cleanup and hardening

### T22 — Simplify OrdersPageComponent

**File:** `manager-app/src/app/orders/orders-page/orders-page.component.ts` (after T20)

**Problem:** `refresh()` duplicates the constructor's subscribe body, and `statuses` is a mutable plain field while everything else uses signals (finding D5).

**Do:**
1. Change `private statuses: OrderStatus[] | 'ACTIVE' = 'ACTIVE';` into `private readonly statuses = signal<OrderStatus[] | 'ACTIVE'>('ACTIVE');` and update its reads/writes.
2. Extract the duplicated `next:`/`error:` bodies into one `private applyOrders(orders: ManagerOrder[]): void` and one `private stopLoading(): void`, and use them from both the polling subscription and `refresh()`.
3. Correct the misleading comment on `onAdvance` — the rollback is emitted by `OrderStatusControlComponent`, this method only applies whatever status it receives. Reword it to say exactly that.

**Verify:** `cd manager-app && npx eslint . && npx ng test --watch=false`.

---

### T23 — Enable TypeScript and Angular strict mode

**Files:** `frontend/tsconfig.json`, `manager-app/tsconfig.json`

**Do:**
1. In each file, add `"strict": true` to `compilerOptions` and `"strictTemplates": true` to `angularCompilerOptions`.
2. Run `npx ng build` in that app and fix **every** resulting error.
3. Rules for fixing: never use `any`; never add `!` non-null assertions to silence an error where a real narrowing check (`if (x == null) return;`) is possible; prefer widening a type in the model file over casting at the call site.
4. Do one app at a time and get it fully green before starting the other.

**Verify:** `cd frontend && npx ng build && npx eslint . && npx ng test --watch=false`, then the same three commands in `manager-app`.

---

### T24 — Add manager-app component tests

**Problem:** `manager-app` has 17 tests across 5 files and no component test at all (finding D8).

**Do:** Add these four spec files, using `TestBed`, `provideHttpClientTesting` and the existing `manager-app/src/testing/transloco-testing.ts` helper (copy the setup style from `frontend/src/app/pages/order/order.component.spec.ts`).

1. `auth/login/login.component.spec.ts` — the submit button is disabled while email or password is empty; a failed login renders the `errors.INVALID_CREDENTIALS` message.
2. `shared/status-badge/status-badge.component.spec.ts` — each `OrderStatus` value renders its own translation key and CSS class.
3. `orders/order-card/order-card.component.spec.ts` — the card renders the order's table number, its line items, and its formatted total.
4. `reservations/table-group/table-group.component.spec.ts` — the group renders one `app-reservation-card` per reservation and shows the table number in its heading.

Every assertion must select on `data-testid` or on role/text, never on Tailwind class strings.

**Verify:** `cd manager-app && npx ng test --watch=false` — total test count is at least 30 and all pass.

---

### T25 — Add the frontends to docker-compose

**File:** `docker-compose.yml`

**Problem:** only `postgres` and `backend` are defined (finding B3).

**Do:**
1. Create `frontend/Dockerfile` and `manager-app/Dockerfile`, each a two-stage build: stage 1 `node:22-alpine`, `npm ci`, `npm run build`; stage 2 `nginx:alpine` serving `/usr/share/nginx/html`.
2. In each app add an `nginx.conf` with a SPA fallback (`try_files $uri $uri/ /index.html;`) and a `location /api/ { proxy_pass http://backend:8080; }` block, and COPY it in the Dockerfile.
3. Read `frontend/angular.json` and `manager-app/angular.json` to get the exact `outputPath` for the COPY instruction — do not guess it.
4. Add two services to `docker-compose.yml`: `frontend` (build `./frontend`, port `4200:80`) and `manager-app` (build `./manager-app`, port `4300:80`), both with `depends_on: [backend]`.
5. Update the `## Running locally` section of `README.md` with a `docker compose up --build` alternative that brings up all four services.

**Verify:** `docker compose config` exits 0 and lists four services. If Docker is available, `docker compose up --build -d` then `curl -sf http://localhost:4200` and `curl -sf http://localhost:4300` both return HTTP 200; then `docker compose down`.
