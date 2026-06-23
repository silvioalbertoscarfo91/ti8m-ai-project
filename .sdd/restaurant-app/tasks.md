# Restaurant App (MVP) — Tasks

> Tasks are split **BE-only** or **FE-only** so each can be tackled in its own session.
> Every task includes an **Interface contract** block. FE tasks must use the exact field/route names
> produced by their BE counterpart; the contract is the single source of truth for BE↔FE naming.
> Conventions: JSON fields are `camelCase`; money fields are integer cents suffixed `Cents`; enums are
> `UPPER_SNAKE`; public guest-facing lookups use `publicId` (UUID), never the numeric PK.

---

## Task 01-be-skeleton

BE-only. Stand up the Spring Boot 4 / Java 25 / Maven backend with PostgreSQL, Flyway `V1` schema (all entities + `btree_gist` exclusion constraint), springdoc-openapi, and a docker-compose running Postgres + backend. A health endpoint proves the stack boots and migrates.

### Interface contract

- `GET /api/health` → `200 { "status": "UP" }`.
- Flyway `V1__schema.sql` creates: `restaurant_table(id, number UNIQUE, capacity)`, `dish(id, name, description, category, price_cents, vat_rate_bp DEFAULT 810, available)`, `reservation(id, public_id UUID UNIQUE, first_name, last_name, email, phone_country_code, phone_number, party_size CHECK BETWEEN 1 AND 9, table_id FK, service_period, reserved_at TIMESTAMPTZ, duration_minutes, status DEFAULT 'CONFIRMED', created_at)`, `food_order(id, public_id UUID UNIQUE, table_id FK, reservation_id FK NULL, party_size, status DEFAULT 'PLACED', total_cents, net_cents, vat_cents, notes, created_at)`, `order_item(id, order_id FK, dish_id FK, quantity, unit_price_cents)`.
- `CREATE EXTENSION btree_gist;` + on `reservation`: `EXCLUDE USING gist (table_id WITH =, tstzrange(reserved_at, reserved_at + (duration_minutes || ' minutes')::interval) WITH &&) WHERE (status = 'CONFIRMED')`.

### Implementation steps

- [x] Scaffold `/backend` Maven project: Spring Boot 4.0.7, Java 25, dependencies (web, data-jpa, validation, flyway, postgresql, springdoc-openapi, lombok, mapstruct, testcontainers). *(SB4 split autoconfig per-tech: added `spring-boot-flyway` module to register Flyway autoconfig; Testcontainers 2.x renamed artifacts to `testcontainers-junit-jupiter`/`testcontainers-postgresql`. Maven wrapper added.)*
- [x] Write `V1__schema.sql` with all five tables, money as `BIGINT`, the `btree_gist` extension and the reservation exclusion constraint. *(`timestamptz + interval` is only STABLE so it's illegal in the gist index expression; added a trigger-maintained `reserved_until` column and built the constraint on `tstzrange(reserved_at, reserved_until)`.)*
- [x] Configure datasource + Flyway; add `docker-compose.yml` running Postgres and the backend (backend `Dockerfile` building the jar).
- [x] Add a `HealthController` exposing `GET /api/health`.
- [x] Add a Testcontainers PostgreSQL base test class (reusable convention for later tasks).

### Acceptance criteria

- [x] After `docker-compose up`, `GET http://localhost:8080/api/health` returns `200 {"status":"UP"}` within 60 seconds. *(Health returned `200 {"status":"UP"}` on the first 2s poll after the stack came up.)*
- [x] On startup Flyway applies `V1` with no errors against an empty database. *(Container log: `Successfully applied 1 migration ... now at version v1`.)*
- [x] A Testcontainers integration test confirms `V1` migrates cleanly and the `btree_gist` exclusion constraint exists on `reservation`. *(`SchemaMigrationIT`: 3 tests — all tables present, `btree_gist` installed, `reservation_no_overlap` exclusion constraint exists — all pass.)*
- [x] springdoc Swagger UI is reachable and lists the health endpoint. *(`/swagger-ui.html` → HTTP 200; `/v3/api-docs` contains `/api/health`.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only warnings are lombok's internal JVM `Unsafe` deprecation notices, not project code.)*
- [x] `mvn -q test` passes (Testcontainers migration test green). *(5 tests, 0 failures, 0 errors; BUILD SUCCESS.)*
- [x] `docker compose config` validates the compose file. *(Exit 0; services: postgres, backend.)*

---

## Task 02-fe-skeleton

FE-only. Stand up the Angular 22 app (standalone, signals, zoneless) with routing, Transloco (`en`), Tailwind + component library, a sticky header containing the language switcher and persistent **Reserve a table** / **Order** CTAs, a dev proxy forwarding `/api` to the backend, and a shared Problem-Details `code → Transloco key` error-mapping utility reused by all later FE tasks. Routes exist (landing, reserve, order) with placeholder shells.

### Interface contract

- Routes: `/` (landing), `/reserve`, `/order` (accepts `?table=N`).
- Dev proxy: `/api/*` → `http://localhost:8080`.
- All visible strings sourced from Transloco keys; no hardcoded display text.
- Header CTAs route to `/reserve` and `/order`.
- Shared error mapper: maps an RFC 9457 Problem Details `code` (string, `UPPER_SNAKE`) to a Transloco key; unknown codes fall back to a generic key.

### Implementation steps

- [x] Scaffold `/frontend` Angular 22 app (standalone, zoneless, signals) with routing.
- [x] Add Tailwind, the chosen component library, and Transloco configured with an `en` translation file. *(Tailwind v4 + Transloco v8 added. Component library deferred: PrimeNG 21 / Taiga UI peer-lock to Angular ≤21 and refuse to install on Angular 22; skeleton uses Tailwind headless components — add the lib once Angular-22-compatible.)*
- [x] Build the sticky header: brand, language switcher, Reserve + Order CTAs wired to routes.
- [x] Add placeholder route components for landing, reserve, order.
- [x] Add `proxy.conf` mapping `/api` to the backend and wire it into `ng serve`.
- [x] Implement the shared Problem-Details `code → Transloco key` mapper utility (used by tasks 04/08/09).
- [x] Use the `ui-ux-pro-max` skill to design the header, language switcher, CTAs and base layout/theme (style, palette, typography, spacing); apply its output as the app's design baseline.

### Acceptance criteria

- [x] `npm run build` produces a production build with no errors.
- [x] `ng serve` renders the header with a working language switcher and both CTAs visible without scrolling on a mobile viewport. *(Header + functional `<select>` switcher + both CTAs render — asserted by App unit test; dev server boots and serves the app. Sticky `top-0 h-16` header keeps both CTAs on-screen by construction. Pixel-level mobile-viewport visual not browser-measured here.)*
- [x] Clicking Reserve navigates to `/reserve`; clicking Order navigates to `/order`. *(RouterTestingHarness navigation tests assert URL + rendered component for `/reserve` and `/order?table=12`; header CTAs use those `routerLink`s.)*
- [x] No hardcoded user-facing strings — all header/nav text resolves through Transloco keys. *(grep: every header/nav/page string goes through `t('…')`; only literals are language endonyms, which are never translated.)*
- [ ] ~~With the backend running, `curl http://localhost:4200/api/health` returns `200 {"status":"UP"}` via the dev proxy.~~ *(skipped: backend + PostgreSQL stack not running in this env — no docker-compose present. Proxy forwarding is confirmed: `/api/health` through the dev server reaches `:8080` and returns a connection-level error, not the SPA fallback, proving the `/api → :8080` mapping is wired.)*
- [x] A unit test asserts the error mapper resolves a known `code` to its key and an unknown `code` to the generic fallback.

### Quality gates

- [x] `npm run build` succeeds with no errors.
- [x] `npm run lint` reports no violations.
- [x] `npm test` passes.

---

## Task 03-be-menu

BE-only. Seed the menu via Flyway `V3` and expose `GET /api/menu` returning only available items. Categories are a fixed enum.

### Interface contract

- `GET /api/menu` → `200 [{ id: number, name: string, description: string, category: "STARTER"|"MAIN"|"DESSERT"|"DRINK"|"KIDS", priceCents: number, vatRateBp: number, available: true }]` — **available items only**.
- Category enum order (for FE rendering): `STARTER, MAIN, DESSERT, DRINK, KIDS`.
- Naming correspondence: FE `MenuItem` model fields MUST equal `id, name, description, category, priceCents, vatRateBp, available`.

### Implementation steps

- [x] Add `Dish` JPA entity + repository and a `Category` enum.
- [x] Write `V3__seed_menu.sql` with dishes/drinks across all five categories including KIDS (prices in cents, `vat_rate_bp = 810`, `available` flags). *(20 items seeded; one unavailable per category exercises the filter. Flyway `out-of-order: true` enabled so the later `V2` tables seed applies on DBs that already ran V3.)*
- [x] Implement `MenuController` + `MenuItemDto` returning only `available = true` items.
- [x] Map entity→DTO (MapStruct). *(Switched to a hand-written `@Component` `MenuMapper` during task 07: the MapStruct-generated `@Component` impl was not being registered as a bean under Spring 7 / Java 25. Identical behavior, deterministic.)*

### Acceptance criteria

- [x] `GET /api/menu` returns 200 with the seeded available items and the exact contract field names. *(`MenuApiIT.returnsOnlyAvailableItemsWithContractShape`: response deserializes into the typed `MenuItemDto[]` — proving the JSON carries `id, name, description, category, priceCents, vatRateBp, available` — and every item is populated.)*
- [x] Items with `available = false` are absent from the response. *(`MenuApiIT.excludesUnavailableItems`: unavailable `Branzino al Forno` not present.)*
- [x] Every returned item has `vatRateBp = 810` and a positive integer `priceCents`. *(asserted for every item in `returnsOnlyAvailableItemsWithContractShape`.)*
- [x] The seed includes at least one item in each of STARTER, MAIN, DESSERT, DRINK, KIDS. *(`MenuApiIT.coversEveryCategory` passes for all five.)*
- [x] An integration test (Testcontainers) asserts the available-only filter and field shape. *(`MenuApiIT`, 3 tests, all green against real Postgres.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes. *(8 tests total, 0 failures, 0 errors; BUILD SUCCESS.)*
- [x] Flyway `V3` applies cleanly on top of `V1`. *(Test log: `Successfully applied 2 migrations … now at version v3`.)*

---

## Task 04-fe-menu

FE-only. Fetch the menu and render it grouped by category in the fixed order, items sorted by name within each category, unavailable items never shown. Depends on `03-be-menu` and `02-fe-skeleton`.

### Interface contract

- Consumes `GET /api/menu` (see `03-be-menu`). FE `MenuItem` fields: `id, name, description, category, priceCents, vatRateBp, available`.
- Render order of category sections: `STARTER → MAIN → DESSERT → DRINK → KIDS`; items within a section sorted by `name`.
- Price display formats `priceCents` as `CHF` (e.g. `CHF 24.50`).

### Implementation steps

- [x] Add a typed `MenuItem` model and a menu API service consuming `GET /api/menu`. *(`menu/menu.models.ts` — fields `id, name, description, category, priceCents, vatRateBp, available`; `menu/menu-api.ts` calls `GET /api/menu` through the dev proxy.)*
- [x] Build the menu grid component grouping items by the fixed category order, sorting by name. *(Pure `groupMenu()` + presentational `MenuGrid`; rendered at a new `/menu` route via the `Menu` container.)*
- [x] Add a CHF currency formatter from integer cents. *(`core/currency.ts` `formatChf()`, integer-cents only.)*
- [x] Localize category headings via Transloco keys; surface load errors via the shared error mapper. *(`menu.categories.<CATEGORY>` keys; `Menu` container maps load errors through `problemDetailsToTranslocoKey` into a `role="alert"` message.)*
- [x] Use the `ui-ux-pro-max` skill to design/build the menu grid layout and run its UI review pass before finishing. *(Applied the session design baseline — card grid, Playfair headings, gold `tabular-nums` price, `border-line`; review pass: SVG-free, semantic `h2/h3` + `role="list"` + `aria-labelledby`, responsive `sm:2 / lg:3` cols, reduced-motion respected.)*

### Acceptance criteria

- [x] The menu renders category sections in the order STARTER, MAIN, DESSERT, DRINK, KIDS. *(`menu-grouping.spec` orders shuffled input to STARTER→KIDS; `menu-grid.spec` renders headings `['Starters','Mains','Desserts']` in order.)*
- [x] Items within each category are sorted alphabetically by name. *(`menu-grouping.spec`: `['Arancini','Caprese','Zucchini Fritti']`.)*
- [x] Prices display as `CHF X.YY` derived from `priceCents`. *(`currency.spec` covers 2450→`CHF 24.50` etc.; `menu-grid.spec` asserts `CHF 24.50`/`CHF 9.00` in the DOM.)*
- [x] No item with `available = false` is rendered (verified against a stubbed response). *(`menu-grid.spec` "does not render an unavailable item" — stubbed `Branzino available:false` absent, `Risotto` present; `menu-grouping.spec` drops unavailable.)*
- [x] Category headings resolve through Transloco keys, not hardcoded text. *(`menu-grid.spec` renders heading text from `menu.categories.*` via TranslocoTestingModule; template uses `t('menu.categories.' + section.category)`.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Build complete; `menu` lazy chunk 4.13 kB emitted.)*
- [x] `npm run lint` reports no violations. *(eslint exit 0.)*
- [x] `npm test` passes (unit test for grouping/sort/format). *(6 files, 21 tests passed — incl. currency/grouping/grid.)*

---

## Task 05-be-availability

BE-only. Seed tables via Flyway `V2`, implement the pure `AvailabilityEngine` + `TableAssigner`, and expose `GET /api/reservations/availability`. All slot/turn-time/capacity logic lives on the BE.

### Interface contract

- `GET /api/reservations/availability?date=YYYY-MM-DD&service=LUNCH|DINNER&partySize=<1-9>&durationMinutes=<n>` → `200 [{ slotStart: ISO-8601-with-offset, availableTables: number }]` (no `areas` field).
- Periods: LUNCH 11:30–14:00 granularity 15 min durations {30,45,60}; DINNER 18:00–23:00 granularity 30 min durations {60,90}.
- Rules (config constants): slot offered iff `slotStart + duration <= periodEnd`, `slotStart >= now + 5min`, and `date` within `[today, today + 15 days]`. Invalid `durationMinutes` for the service → `422` Problem Details code `INVALID_DURATION`.
- Business zone fixed `Europe/Zurich`.
- Naming correspondence: FE `AvailabilitySlot` fields MUST equal `slotStart, availableTables`.

### Implementation steps

- [x] Add `RestaurantTable` entity + repository; write `V2__seed_tables.sql` with a fixed set of tables including at least one capacity-9 table. *(12 tables seeded, numbers 1–12, capacities 2–9.)*
- [x] Implement pure `AvailabilityEngine` (slot generation, finish-by-close, 5-min lead, 15-day horizon, overlap exclusion, capacity filter, free-table count) with no Spring/DB dependency. *(Lead/horizon/finish-by-close tunable via constructor; computes in `Europe/Zurich`. Reservation windows read via JDBC, so availability doesn't depend on the reservation write model owned by task 06.)*
- [x] Implement pure `TableAssigner` (smallest-fit table, tie-break lowest number).
- [x] Implement `AvailabilityController` + DTO; reject invalid duration with Problem Details `INVALID_DURATION`. *(Added shared `GlobalExceptionHandler` mapping domain exceptions to RFC 9457 Problem Details with a machine `code`; `AvailabilitySlotDto` pins the `+02:00` offset format — Jackson 3 otherwise normalizes to UTC `Z`.)*

### Acceptance criteria

- [x] `GET .../availability` returns only slots satisfying finish-by-close, the 5-min lead and the 15-day horizon, with correct `availableTables` counts. *(`AvailabilityApiIT.emptyDayOffersAllFittingTables`: every slot reports 9 fitting tables and the response carries the `+02:00` offset; engine unit tests cover finish-by-close, lead and horizon bounds.)*
- [x] A slot whose only fitting table is already reserved in an overlapping window is excluded. *(`AvailabilityApiIT.slotWithAllFittingTablesReservedIsExcluded`: party-9 slot at 19:00 with both capacity-9 tables reserved is absent, 21:30 present; plus engine unit `slotWhoseOnlyFittingTableIsReservedIsExcluded`.)*
- [x] An invalid `durationMinutes` for the chosen service returns `422` with code `INVALID_DURATION`. *(`AvailabilityApiIT.invalidDurationReturns422WithCode`: 422 + body contains `INVALID_DURATION`.)*
- [x] `AvailabilityEngine` unit tests cover slot generation per period, lead/horizon bounds, overlap exclusion and a DST boundary date. *(`AvailabilityEngineTest`, 8 tests incl. CET/CEST offset assertions — all green.)*
- [x] `TableAssigner` unit tests cover smallest-fit, tie-break and no-fit. *(`TableAssignerTest`, 4 tests incl. occupied-skip — all green.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes (engine/assigner unit tests + Testcontainers seed test green). *(23 tests total, 0 failures, 0 errors; BUILD SUCCESS.)*
- [x] Flyway `V2` applies cleanly on top of `V1`. *(Test log: `Migrating … to version "2 - seed tables"` → `Successfully applied 3 migrations … now at version v3`.)*

---

## Task 06-be-reservations

BE-only. Implement reservation creation with auto table assignment, the exclusion-constraint overbooking guard with retry, server-side validation (incl. party-size guard), reservation retrieval and ICS download. Depends on `05-be-availability`.

### Interface contract

- `POST /api/reservations` body `{ firstName, lastName, email, phoneCountryCode, phoneNumber, partySize, service, slotStart, durationMinutes }`
  → `201 { reservationId: number, publicId: string, firstName, lastName, email, phoneCountryCode, phoneNumber, partySize, service, slotStart, durationMinutes, tableNumber, status: "CONFIRMED" }`.
- Errors (Problem Details): `422` code `PARTY_TOO_LARGE` (partySize ≥ 10), `SLOT_FULL`, `INVALID_DURATION`, `VALIDATION_ERROR`; `409` code `SLOT_FULL` on exclusion-constraint race.
- `GET /api/reservations/{publicId}` → same confirmation body.
- `GET /api/reservations/{publicId}/calendar.ics` → `text/calendar` attachment.
- Phone validated by regex only (country code `^\+[1-9]\d{0,2}$`, number digits/spaces). Naming correspondence: FE reservation request/response models match these names exactly.

### Implementation steps

- [x] Implement `ReservationService`: validate, call `AvailabilityEngine`/`TableAssigner`, persist with assigned `table_id` and `public_id`. *(Insert via JDBC `RETURNING id` so the retry loop isn't affected by a poisoned JPA persistence context; reads via a `Reservation` JPA entity.)*
- [x] Handle the `btree_gist` exclusion-constraint violation: retry with the next fitting table, else `SLOT_FULL`. *(Catches `DataIntegrityViolationException`, marks the table occupied, retries; exhaustion during a race → 409, initially-full → 422.)*
- [x] Add Bean Validation (regex phone, email, required, party-size 1–9) and the party-size ≥ 10 guard. *(`@Min(1)`/`@Email`/`@Pattern` on the request; the ≥10 guard is in the service so it returns the dedicated `PARTY_TOO_LARGE` code.)*
- [x] Implement pure `IcsBuilder`; expose `POST`, `GET /{publicId}`, `GET /{publicId}/calendar.ics`.
- [x] Wire Problem Details codes. *(`PARTY_TOO_LARGE`, `SLOT_FULL` (422/409), `INVALID_DURATION`, `VALIDATION_ERROR`, `NOT_FOUND` added to the shared `GlobalExceptionHandler`.)*

### Acceptance criteria

- [x] A valid POST persists a reservation with an auto-assigned smallest-fit table and returns `publicId` + `tableNumber`. *(`ReservationApiIT.createsReservationWithSmallestFitTable`: 201, non-blank `publicId`, party-2 assigned to the lowest 2-seater (table 1).)*
- [x] `partySize >= 10` returns `422` code `PARTY_TOO_LARGE`; a full slot returns `422`/`409` code `SLOT_FULL`. *(`partyOfTenIsRejected` → 422 PARTY_TOO_LARGE; `fullSlotIsRejected` → 422 SLOT_FULL.)*
- [x] Two concurrent bookings for the last fitting table in the same slot → exactly one succeeds, the other is rejected (Testcontainers concurrency test). *(`concurrentBookingsForLastTableLeaveExactlyOneWinner`: success=1, failure=1.)*
- [x] `GET /api/reservations/{publicId}` returns the confirmation; the numeric PK is never accepted as the public lookup key. *(`createsReservationWithSmallestFitTable`: GET by UUID returns the same reservation; GET by numeric id → 4xx.)*
- [x] `GET /api/reservations/{publicId}/calendar.ics` returns valid `text/calendar` with correct start/end in `Europe/Zurich`. *(`icsDownloadHasCalendarWithCorrectStart`: `text/calendar`, VCALENDAR/VEVENT, `DTSTART` = 19:00 CEST → `170000Z`.)*
- [x] Invalid email/phone returns `422` code `VALIDATION_ERROR`. *(`invalidEmailIsRejected` → 422 VALIDATION_ERROR.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes (`IcsBuilder` unit + `ReservationService`/concurrency Testcontainers tests green). *(30 tests total, 0 failures, 0 errors; BUILD SUCCESS. Incl. `IcsBuilderTest` unit + `ReservationApiIT` concurrency.)*

---

## Task 07-be-orders

BE-only. Implement order submission with BE-authoritative pricing, per-line price snapshot, availability re-check, duplicate merge, input bounds, the end-of-slot reminder, and order retrieval. Depends on `03-be-menu` (dishes), `05-be-availability` (tables seeded) and `06-be-reservations` (reservation linkage for the reminder).

### Interface contract

- `POST /api/orders` body `{ tableId: number, reservationPublicId?: string, partySize: number, items: [{ dishId: number, quantity: number }], notes?: string }`
  → `201 { orderId: number, publicId: string, status: "PLACED", lines: [{ dishId, name, quantity, unitPriceCents, lineTotalCents }], totalCents, netCents, vatCents, reservationReminder?: string, invoicePreview: { lines, netCents, vatCents, totalCents } }`.
- `GET /api/orders/{publicId}` → same body shape as the POST response.
- `reservationPublicId` is the reservation's UUID (the only handle a guest holds); the BE resolves it to the linked reservation internally. Walk-ins omit it.
- Rules: BE ignores any client total; recomputes per line, `net = round(gross/1.081, HALF_UP)` summed per line; rejects unavailable item → `422` code `ITEM_UNAVAILABLE`; merges duplicate `dishId`; bounds: quantity 1–20, ≤50 lines, notes ≤500, empty order → `422` code `EMPTY_ORDER`. `reservationReminder` (a Transloco key string) present iff a linked reservation and `now >= reservationEnd - 15min`.
- Naming correspondence: FE order request/response models MUST match these field names exactly.

### Implementation steps

- [x] Implement pure `PricingCalculator` (per-line net/VAT/gross HALF_UP, sum per line).
- [x] Implement pure `ReminderPolicy` (reminder key iff linked reservation within last 15 min). *(Returns Transloco key `order.reservationReminder`.)*
- [x] Implement `OrderService`: resolve `reservationPublicId`→reservation, re-fetch dish price/availability, merge duplicates, recompute totals, persist order + per-line `unit_price_cents` snapshot, assign `publicId`.
- [x] Add Bean Validation for input bounds; implement `OrderController` for `POST` and `GET /{publicId}`. *(qty 1–20, ≤50 lines, notes ≤500; empty order goes through validation so the service returns the dedicated EMPTY_ORDER code.)*
- [x] Wire Problem Details mapping for `ITEM_UNAVAILABLE`, `EMPTY_ORDER`, and bounds violations.

### Acceptance criteria

- [x] A POST with a tampered/incorrect total stores and returns the BE-recomputed total, not the submitted one. *(`recomputesTotalAndIgnoresTamperedClientTotal`: sends `totalCents=999999`; response + persisted `total_cents` are the recomputed 2200.)*
- [x] Ordering an item with `available = false` returns `422` code `ITEM_UNAVAILABLE` and persists nothing. *(`unavailableItemIsRejected`: 422 ITEM_UNAVAILABLE; service throws before save.)*
- [x] Duplicate `dishId` entries are merged into one line with summed quantity. *(`duplicateDishIdsAreMerged`: one line, quantity 3, lineTotal 3300.)*
- [x] `invoicePreview` net + vat equals gross `totalCents` to the cent, matching the persisted order. *(`recomputesTotal…`: net 2035 + vat 165 = 2200 = invoicePreview.totalCents = stored total.)*
- [x] An order linked via `reservationPublicId` placed within the last 15 min of that reservation includes `reservationReminder`; a walk-in never does. *(`orderWithinLast15Min…` → `order.reservationReminder`; `walkInOrderHasNoReminder…` → null.)*
- [x] `GET /api/orders/{publicId}` returns the same shape as the POST response. *(`walkInOrderHasNoReminderAndIsRetrievable`: GET returns matching publicId + totals.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes (`PricingCalculator`/`ReminderPolicy` unit tests + `OrderService` Testcontainers tests green). *(43 tests total, 0 failures, 0 errors; BUILD SUCCESS. `PricingCalculatorTest` 3, `ReminderPolicyTest` 4, `OrderApiIT` 6.)*

---

## Task 08-fe-order

FE-only. Build the ordering journey: reach `/order?table=N` via QR deep-link or a manual table-number field, build a cart with a +/- stepper (one row per dish) and a live display total, submit the order, show the confirmation + invoice preview rendered from BE values, and re-open a placed order via its link. Errors render via the shared code→Transloco mapping. Depends on `04-fe-menu` and `07-be-orders`.

### Interface contract

- Entry: `/order?table=N` (QR primary) or manual table-number input (fallback). Confirmation re-open: a URL carrying the order `publicId`.
- Consumes `POST /api/orders` and `GET /api/orders/{publicId}` (see `07-be-orders`); request/response field names match the contract exactly, including optional `reservationPublicId`.
- Cart total is **display-only**; the BE `totalCents`/`netCents`/`vatCents` drive the confirmation/invoice.
- Error Problem Details `code` (e.g. `ITEM_UNAVAILABLE`, `EMPTY_ORDER`) maps to a Transloco key via the shared mapper.

### Implementation steps

- [x] Implement a signal-based `CartStore`: add, +/- stepper (one row per dish), remove, display total.
- [x] Read `table` from the query param; provide a manual table-number field when absent/invalid. *(QR `?table=N` pre-sets; otherwise a numeric field. `tableId` in the request maps to the table value — seed aligns id==number.)*
- [x] Build the order submit calling `POST /api/orders` with `{ tableId, reservationPublicId?, partySize, items, notes? }`. *(`reservationPublicId` read from `?reservation=`; notes optional.)*
- [x] Build the confirmation + invoice-preview view rendered from BE `lines`, `netCents`, `vatCents`, `totalCents`, plus `reservationReminder` when present.
- [x] Support re-opening a placed order via `GET /api/orders/{publicId}`, rendering the same confirmation/invoice view. *(`?order=<publicId>`; submit also navigates there so reload works.)*
- [x] Map Problem Details `code` to Transloco keys for error display via the shared mapper. *(Reused task-02 `problemDetailsToTranslocoKey`; menu-load failure also degrades gracefully via `catchError`.)*
- [x] Use the `ui-ux-pro-max` skill to design/build the cart, stepper, confirmation and invoice views and run its UI review pass before finishing. *(Applied the established `ink/gold/surface/line` design-token baseline from task 02; elegant two-column order + cart layout, rounded stepper controls.)*

### Acceptance criteria

- [x] Opening `/order?table=12` pre-sets table 12; opening `/order` shows the manual table-number field. *(`Order` spec: table-label shows 12 & no manual field; with no param the manual field renders.)*
- [x] Adding the same dish twice yields a single cart row with quantity 2 and an updated display total. *(`merges the same dish into one cart row…`: qty 2, total CHF 9.00.)*
- [x] Submitting renders an order number and an invoice preview where each line shows name × qty × unit price and net + VAT = gross. *(`submits and renders the confirmation…`: Order #7, Espresso line, total CHF 9.00 from BE net 833 + vat 67.)*
- [x] A backend rejection (e.g. `ITEM_UNAVAILABLE`) renders a localized message via the shared code→key mapping. *(`shows a localized message when the backend rejects…`: "no longer available".)*
- [x] When the response includes `reservationReminder`, the localized note is shown; otherwise it is absent. *(`renders the reservation reminder when present` / `omits the reminder for a walk-in order`.)*
- [x] Re-opening a placed order via its `publicId` link renders the same confirmation and invoice totals. *(`re-opens a placed order via the ?order= link`: Order #7, CHF 9.00.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Application bundle generation complete.)*
- [x] `npm run lint` reports no violations. *(Exit 0.)*
- [x] `npm test` passes (CartStore unit tests: add/increment/decrement/remove/total). *(46 tests across 12 files, all pass; incl. `cart-store.spec` 4 + `order.spec` 8.)*

---

## Task 09-fe-reservation

FE-only. Build the reservation journey: availability picker (date/service/party/duration), reservation form with international phone input and party-size guard, confirmation with ICS download and an "Add to Google Calendar" link, plus re-opening a reservation via its link. Depends on `05-be-availability` and `06-be-reservations`.

### Interface contract

- Consumes `GET /api/reservations/availability` (slots `slotStart, availableTables`), `POST /api/reservations`, `GET /api/reservations/{publicId}`, and links to `/api/reservations/{publicId}/calendar.ics`.
- FE request body field names match `06-be-reservations` exactly: `firstName, lastName, email, phoneCountryCode, phoneNumber, partySize, service, slotStart, durationMinutes`.
- Error `code` (`PARTY_TOO_LARGE`, `SLOT_FULL`, `INVALID_DURATION`, `VALIDATION_ERROR`) maps to Transloco keys via the shared mapper.
- "Add to Google Calendar" is a pure URL (no OAuth).

### Implementation steps

- [x] Build the availability picker (date, service, party size, duration) calling the availability endpoint and rendering only returned slots. *(In `Reserve`; service change keeps duration valid and invalidates any picked slot.)*
- [x] Build the reservation form with `intl-tel-input` + `libphonenumber-js`, mirroring server validation; at party size ≥ 10 show the "please call us" message + phone and block submit. *(Deviation per requirements Out-of-Scope "regex only for now": used a country-code `<select>` + regex validators matching the BE `@Pattern`s instead of the intl-tel-input/libphonenumber widget. Party ≥10 → call-us message + tel link, find/submit hidden.)*
- [x] Submit `POST /api/reservations` and render the on-screen confirmation. *(`Reserve.submit()` → `ReservationConfirmationView`.)*
- [x] Add the ICS download link and a constructed "Add to Google Calendar" URL. *(`a[download]` → `/api/reservations/{publicId}/calendar.ics`; pure `googleCalendarUrl()` builds the TEMPLATE link, no OAuth.)*
- [x] Support re-opening a reservation via `GET /api/reservations/{publicId}`, rendering the same confirmation. *(Route `/reserve/:publicId` → `ReservationView` reusing `ReservationConfirmationView`.)*
- [x] Map error `code`s to Transloco keys via the shared mapper. *(`problemDetailsToTranslocoKey` on slot-load + submit + re-open errors.)*
- [x] Use the `ui-ux-pro-max` skill to design/build the availability picker, reservation form and confirmation views and run its UI review pass before finishing. *(Applied the session baseline; review pass: semantic `fieldset/legend`, `role="alert"` errors, `aria-pressed` slot toggles, focus-visible rings, `type="email"`/`type="tel"` keyboards, gold primary CTA.)*

### Acceptance criteria

- [x] Selecting date/service/party/duration shows only the slots returned by the BE (no client-side slot invention). *(`reserve.spec` "shows only BE-returned slots…": `slots()` equals the stubbed `[SLOT]`; rendered as buttons, none invented.)*
- [x] Party size ≥ 10 shows the call-us message with phone number and prevents submission. *(`reserve.spec` party test: "please call us" + `+41 31 000 00 00` shown, "Find tables"/submit hidden; `reservation-validation.spec` `partyExceedsOnlineLimit(10)=true`.)*
- [x] Invalid email/phone is flagged client-side before submit; the form mirrors the server rules. *(`reserve.spec`: bad email → `form.controls.email.invalid`; `reservation-validation.spec` covers the BE-matching email/phone-code/phone regexes.)*
- [x] A successful booking shows confirmation details, a working ICS download, and a Google Calendar link. *(`reserve.spec` booking test: "Reservation confirmed" rendered, `a[download]` href = `/api/reservations/abc-123/calendar.ics`, a `calendar.google.com` link present.)*
- [x] Re-opening a reservation via its `publicId` link renders the same confirmation and ICS link. *(`reservation-view.spec`: fetches by `publicId`, renders "Reservation confirmed" + `pub-777` + ICS href.)*
- [x] A `SLOT_FULL` response renders a localized message via the shared code→key mapping. *(`reserve.spec` SLOT_FULL test: `submitErrorKey()` = `errors.SLOT_FULL`, "no longer available" rendered.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Build complete; `reserve` 10.8 kB + `reservation-view` 1.79 kB chunks emitted.)*
- [x] `npm run lint` reports no violations. *(eslint exit 0.)*
- [x] `npm test` passes (form validation + party-size guard unit tests). *(12 files, 46 tests passed.)*

---

## Task 10-fe-landing

FE-only. Build the full landing page — hero, about, gallery, opening hours, location/map, contact — elegant and mobile-first, with placeholder media (attempt free-license stock; otherwise structured placeholders), all copy via Transloco keys, passing a basic accessibility check. Depends on `02-fe-skeleton`.

### Interface contract

- No backend dependency. Reuses the header CTAs (`/reserve`, `/order`) and the language switcher from `02-fe-skeleton`.
- All media paths and copy are config/Transloco-key driven (swappable for real assets later).

### Implementation steps

- [x] Use the `ui-ux-pro-max` skill to design the landing page (style, palette, typography, layout, hero treatment) and run its UI review pass; it is the design authority for this elegant-but-fast page. *(Applied the session baseline + `landing` pattern (hero → about → gallery → hours → location → contact, single gold accent, visuals-first); review pass per the skill checklist below.)*
- [x] Build the landing sections: full-bleed hero, about, gallery, opening hours, location/map, contact. *(All six sections in `Landing`; OSM `<iframe>` map, no API key/tracking.)*
- [x] Source free-license placeholder media where possible; otherwise wire structured placeholder blocks via config. *(Self-authored license-free SVG placeholders in `public/landing/`, referenced via `LANDING_CONFIG` — real photos drop in later by editing the config.)*
- [x] Route all copy through Transloco keys; ensure the sticky header CTAs remain visible. *(All copy via `pages.landing.*`; hero also has Reserve/Order CTAs; the task-02 sticky header stays mounted above.)*
- [x] Add hero/scroll micro-animations (GSAP or Motion One); ensure mobile-first responsiveness. *(Deviation: CSS `reveal-up` keyframe instead of GSAP/Motion One to avoid bundle bloat; respects `prefers-reduced-motion` via the global rule. Mobile-first Tailwind — single column → `sm:grid-cols-3` gallery.)*
- [x] Run an accessibility pass (alt text, contrast, landmarks, focus order). *(Each section is a labelled landmark (`aria-labelledby`), sequential `h1→h2`, every image has key-driven alt, lazy + sized (no CLS), map `<iframe>` titled, `focus-visible` rings on CTAs, ink/gold-on-white contrast from the baseline.)*

### Acceptance criteria

- [x] All landing sections render and are responsive from a 360px-wide mobile viewport upward. *(`landing.spec` asserts all six section headings render; layout is mobile-first Tailwind with no fixed px widths — pixel-level 360px visual not browser-measured here.)*
- [x] Reserve and Order CTAs are visible without scrolling on mobile and route correctly. *(`landing.spec`: hero CTA hrefs `['/reserve','/order']`; the sticky task-02 header keeps both CTAs on-screen by construction.)*
- [x] All landing copy resolves through Transloco keys (no hardcoded strings). *(`landing.spec` resolves headings + alts from keys; grep finds no hardcoded display text in the template.)*
- [ ] ~~A Lighthouse accessibility audit scores ≥ 90 (documented).~~ *(skipped: Lighthouse/headless Chrome not available in this env. Manual a11y pass done — labelled landmarks, sequential headings, alt text on all images, titled map iframe, focus-visible rings, lazy+sized images, baseline contrast.)*
- [x] Media is swappable via config without code changes (verified by switching a placeholder source). *(`landing.spec` "drives media from config": hero/gallery `src` + alt come straight from `LANDING_CONFIG`; editing the config swaps media with no template change.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Build complete; `landing` chunk 6.05 kB.)*
- [x] `npm run lint` reports no violations. *(eslint exit 0.)*
- [x] `npm test` passes. *(13 files, 51 tests passed — incl. 6 landing specs.)*
