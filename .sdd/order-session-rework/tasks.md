# Order Session Rework — Tasks

> Source: `order-flow-bug-and-rework.md` + locked clarify decisions.
> Tasks are split **BE-only** or **FE-only** so each can be tackled in its own session.
> Every task includes an **Interface contract** block — the single source of truth for BE↔FE naming.
> Conventions: JSON fields `camelCase`; money integer cents `*Cents`; enums/codes `UPPER_SNAKE`;
> guest-facing lookups use `publicId` (UUID), never the numeric PK.
>
> Core change: ordering is gated behind a validated dining session. **Reservation is mandatory to
> order; walk-in ordering is dropped.** The dining session is identified by the reservation's
> `publicId` (no separate token). Active window = `[reserved_at − 15 min, reserved_until]`.

---

## Task 01-be-reservation-code

BE-only. Give every reservation a server-generated 4-digit code, return it in the reservation
responses, and include it in the ICS file. The code (with the table) is what unlocks ordering.

### Interface contract

- Flyway `V4__reservation_code.sql`: `ALTER TABLE reservation ADD COLUMN code VARCHAR(4)` (nullable for
  migration safety; the app always sets it on new reservations) + index `(table_id, code, status)`.
- `POST /api/reservations` and `GET /api/reservations/{publicId}` responses gain `code: "0427"` —
  a 4-character string, leading zeros preserved.
- ICS: the 4-digit code appears in both the `SUMMARY` and the `DESCRIPTION`.
- Code generated once at creation with a CSPRNG (`SecureRandom`, `0000`–`9999`), immutable.
- Naming correspondence: FE `ReservationConfirmation` gains `code: string` (task 04).

### Implementation steps

- [x] Add the `code` column + index via Flyway `V4`. *(`V4__reservation_code.sql`: nullable `VARCHAR(4)` + `idx_reservation_table_code_status`.)*
- [x] Backfill existing rows in `V4` (dev-only data): `UPDATE reservation SET code = lpad(...)` so no pre-existing reservation is left without a code; no production data exists.
- [x] Add `code` to the reservation entity and generate it (CSPRNG, `%04d`) when persisting a new reservation. *(`SecureRandom.nextInt(10000)` → `%04d`, generated once per create, reused across the table-retry loop.)*
- [x] Add `code` to the reservation response DTO (POST + GET).
- [x] Include the code in the ICS `SUMMARY` and `DESCRIPTION`.

### Acceptance criteria

- [x] Creating a reservation returns a `code` matching `^[0-9]{4}$`, and a code like `0042` keeps its leading zeros. *(`ReservationApiIT.issuesAFourDigitCode…`: `code()` matches `^[0-9]{4}$`; stored as `VARCHAR(4)`/`String` so leading zeros are preserved by type.)*
- [x] `GET /api/reservations/{publicId}` returns the same code that was issued at creation. *(same test: GET `code` equals POST `code`.)*
- [x] The ICS body contains the code in both the `SUMMARY` and the `DESCRIPTION` lines. *(`IcsBuilderTest.includesTheCodeInSummaryAndDescription`: exactly 2 lines (SUMMARY + DESCRIPTION) contain `0042`.)*
- [x] Flyway `V4` applies cleanly on top of `V1`–`V3`, the `(table_id, code, status)` index exists, and no existing `CONFIRMED` reservation is left with a null code after migration. *(Test log: `version "4 - reservation code"` → `applied 4 migrations … v4`; throwaway-PG check: `ALTER` + `UPDATE 2` (0 nulls) + index created.)*
- [x] An integration test (Testcontainers) asserts the code round-trips through POST and GET. *(`ReservationApiIT.issuesAFourDigitCodeThatRoundTripsThroughPostAndGet`.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes. *(45 tests, 0 failures, 0 errors; BUILD SUCCESS.)*

---

## Task 02-be-ordering-session

BE-only. Validate a `(table, code)` pair against the active reservation and open a dining session,
rate-limited against brute force. Returns the reservation reference the order screen will carry.

### Interface contract

- `POST /api/orders/session` body `{ tableId: number, code: string }`
  → `200 { reservationPublicId: string, tableNumber: number, validUntil: ISO-8601-with-offset }`
  (`validUntil` = `reserved_until`).
- Active reservation = `status = CONFIRMED` **and** `now ∈ [reserved_at − 15 min, reserved_until]`.
- Resolution order → distinct Problem Details codes:
  - no CONFIRMED reservation for the table → `404 NO_ACTIVE_RESERVATION`
  - a reservation exists but no code matches → `422 INVALID_CODE`
  - code matches but `now` is outside the window → `422 RESERVATION_EXPIRED`
  - more than 5 failed attempts per table within 10 min → `429 RATE_LIMITED`
- Idempotent: re-validating the same `(table, code)` within the window reopens the session (no consumed state).
- Rate limiter: in-memory, per `tableId`, fixed 10-min window, reset on a successful validation.
- Naming correspondence: FE session response fields `reservationPublicId, tableNumber, validUntil` (task 05).

### Implementation steps

- [x] Add a session controller + service implementing the resolution order above. *(`SessionController` + `OrderSessionService`; `tableId` is the printed table number, resolved via `findByNumber`.)*
- [x] Reuse/extract the active-window check (`[reserved_at − 15 min, reserved_until]`, config constants). *(`OrderSessionService.inWindow` — `LEAD = 15 min`, end = `reserved_at + duration`.)*
- [x] Add an in-memory per-table rate limiter (injectable, clock-driven so it is unit-testable). *(`SessionRateLimiter`, sliding 10-min window, `Clock`-driven; default no-arg uses `Clock.systemUTC()`.)*
- [x] Map `NO_ACTIVE_RESERVATION`, `INVALID_CODE`, `RESERVATION_EXPIRED`, `RATE_LIMITED` in the shared Problem Details handler.

### Acceptance criteria

- [x] Valid table+code inside the window → `200` with `reservationPublicId`, `tableNumber`, and `validUntil` (offset preserved). *(`SessionApiIT.validTableAndCodeOpensSession`.)*
- [x] A wrong code for a table that has an active reservation → `422 INVALID_CODE`. *(`wrongCodeIsRejected`.)*
- [x] A table with no active reservation → `404 NO_ACTIVE_RESERVATION`. *(`tableWithNoReservationIsRejected`.)*
- [x] Correct code but current time outside the window → `422 RESERVATION_EXPIRED`. *(`correctCodeOutsideWindowIsExpired`.)*
- [x] A 6th failed attempt for the same table within 10 min → `429 RATE_LIMITED`; a successful validation resets the counter. *(`sixthFailedAttemptIsRateLimited`; reset covered by `SessionRateLimiterTest.successResetClearsTheCounter`.)*
- [x] Re-validating the same valid pair twice both succeed (idempotent) — Testcontainers integration test. *(`revalidatingTheSamePairIsIdempotent`: same `reservationPublicId` both times.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes (rate-limiter unit test + session Testcontainers tests green). *(55 tests, 0 failures; `SessionApiIT` 6 + `SessionRateLimiterTest` 4.)*

---

## Task 03-be-order-session-binding

BE-only. Rework `POST /api/orders` to attach to a reservation session instead of a manual table:
the body carries only the reservation reference; table and party size come from the reservation, and
the active window is re-checked on every order. Walk-in ordering is removed.

### Interface contract

- `POST /api/orders` body → `{ reservationPublicId: string, items: [{ dishId, quantity }], notes? }`
  (**removes** `tableId` and `partySize`).
- BE resolves the reservation by `publicId`; `tableId` and `partySize` are taken from it. The reservation
  must be `CONFIRMED` and `now` within `[reserved_at − 15 min, reserved_until]`, else `422 RESERVATION_EXPIRED`.
- A missing/blank `reservationPublicId` → `422 VALIDATION_ERROR`; unknown id → `404 NOT_FOUND`.
- Response shape unchanged: `{ orderId, publicId, status, lines, totalCents, netCents, vatCents, reservationReminder?, invoicePreview }`.
  `reservationReminder` still present only within the last 15 min. BE-authoritative total and `ITEM_UNAVAILABLE`/`EMPTY_ORDER` rules retained.
- Naming correspondence: FE order submit body matches exactly (task 06).

### Implementation steps

- [x] Change the order request DTO: drop `tableId`/`partySize`, require `reservationPublicId`. *(`@NotBlank reservationPublicId`; tampered `tableId`/`partySize`/`totalCents` are ignored unknown fields.)*
- [x] In the order service, resolve the reservation, derive table + party size from it, and reject if it is not an active session (`RESERVATION_EXPIRED`). *(`resolveActiveReservation`: CONFIRMED + `OrderSessionService.inWindow`; malformed UUID → NOT_FOUND.)*
- [x] Remove the walk-in path (no order without a reservation). *(`reservationPublicId` now required; no null-reservation branch.)*
- [x] Keep BE-authoritative pricing, price snapshot, duplicate merge, `ITEM_UNAVAILABLE`, `EMPTY_ORDER`, and the reminder.

### Acceptance criteria

- [x] A POST with a valid `reservationPublicId` inside the window → `201`; the order's table and party size come from the reservation, not the request. *(`recomputesTotalDerivesTableAndPartyAndIgnoresTamperedTotal`: request `tableId=999`/`partySize=99` ignored; stored `party_size=2`, `table_number=1` from the reservation.)*
- [x] A POST with no `reservationPublicId` → `422 VALIDATION_ERROR`; an unknown id → `404 NOT_FOUND`. *(`orderWithoutReservationIsRejected`, `unknownReservationIsRejected`.)*
- [x] A POST when the reservation window has expired → `422 RESERVATION_EXPIRED` and nothing is persisted. *(`expiredReservationIsRejected`.)*
- [x] A tampered client total is still ignored — the stored/returned total is BE-recomputed. *(`recomputesTotal…`: `totalCents=999999` ignored; total/stored = 2200.)*
- [x] Ordering an unavailable item still returns `422 ITEM_UNAVAILABLE`; an order in the last 15 min still carries `reservationReminder`. *(`unavailableItemIsRejected`, `orderWithinLast15MinOfReservationCarriesReminder`.)*

### Quality gates

- [x] `mvn -q compile` produces no errors or warnings. *(Exit 0; only lombok-internal JVM warnings.)*
- [x] `mvn -q test` passes (order Testcontainers tests updated for the session-bound flow). *(58 tests, 0 failures; `OrderApiIT` 9. Note: a transient mid-run 401 storm from concurrently-landing manager-auth files cleared once the tree settled.)*

---

## Task 04-fe-reservation-code

FE-only. Show the 4-digit reservation code on the confirmation screen so the guest can use it to
order. Depends on `01-be-reservation-code`.

### Interface contract

- `ReservationConfirmation` model gains `code: string` (matches `01` response).
- The confirmation screen displays the code prominently (leading zeros intact), sourced from the response.
- Reopened reservations (`GET /api/reservations/{publicId}`) show the same code.

### Implementation steps

- [x] Add `code` to the reservation confirmation model.
- [x] Render the code on the confirmation component (and the re-open view), via a Transloco label. *(Prominent gold code block in `ReservationConfirmationView`, reused by the re-open `ReservationView`.)*
- [x] Add the i18n key(s) for the code label. *(`reservation.confirmation.code` + `codeHint`.)*

### Acceptance criteria

- [x] The confirmation renders the `code` exactly as returned, including leading zeros (e.g. `0042`). *(`reservation-confirmation.spec`: `[data-testid=code]` text == `0042`.)*
- [x] The reopened reservation view shows the same code (component test against a stubbed `GET`). *(`reservation-view.spec`: re-open renders `0042`.)*
- [x] The code label resolves through a Transloco key (no hardcoded string). *(`reservation-confirmation.spec`: rendered text never contains the raw key `reservation.confirmation.code`.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Bundle generated; exit 0.)*
- [x] `npm run lint` reports no violations. *(Exit 0.)*
- [x] `npm test` passes (confirmation component test asserts the code is shown). *(53 tests across 14 files, all pass.)*

---

## Task 05-fe-order-session-dialog

FE-only. Make the order entry point a **table + 4-digit code** dialog that opens a session before any
menu is shown; persist the session so the guest can re-enter. Depends on `02-be-ordering-session`.

### Interface contract

- Consumes `POST /api/orders/session` → `{ reservationPublicId, tableNumber, validUntil }`.
- Entry: `/order` shows the dialog first; QR `?table=N` prefills the table field (code still required).
- Session persisted in `localStorage` as `{ reservationPublicId, tableNumber, validUntil }`; on load it is
  restored if `validUntil` is still in the future, otherwise the dialog is shown again.
- Error Problem Details codes `NO_ACTIVE_RESERVATION`, `INVALID_CODE`, `RESERVATION_EXPIRED`, `RATE_LIMITED`
  are added to the shared error mapper's known list and rendered inline in the dialog.

### Implementation steps

- [x] Add `openSession({ tableId, code })` to the order API client.
- [x] Build the table+code dialog with a "Start ordering" action; prefill table from `?table=N`. *(Gates the order page; QR `?table` prefills via an effect.)*
- [x] On success, store the session in `localStorage` and reveal the menu; on typed error, show the localized message inline. *(`OrderSessionStore` signal + localStorage; dialog error via shared mapper.)*
- [x] Restore a stored session on load when `validUntil` is in the future; otherwise show the dialog. *(`OrderSessionStore.load()` drops expired sessions; `isActive()` gates the menu.)*
- [x] Add the four session error codes to the shared mapper's known list + their Transloco messages.

### Acceptance criteria

- [x] Opening `/order` shows the table+code dialog and not the menu. *(`shows the table+code dialog…`: dialog present, menu absent.)*
- [x] `/order?table=12` prefills the table field with `12`. *(`prefills the table field…` + routing spec assert input value `12`.)*
- [x] A successful `openSession` stores the session and reveals the menu (component test with stubbed API). *(`reveals the menu and stores the session…`: menu shown, localStorage `reservationPublicId=res-1`.)*
- [x] An `INVALID_CODE` response shows the localized message inline and the menu stays hidden. *(`shows an inline localized error…`: "doesn't match", menu absent.)*
- [x] A stored session with a future `validUntil` is restored on load without re-prompting; an expired one re-shows the dialog. *(`restores a stored session…` / `re-shows the dialog for an expired…`.)*
- [x] Each session error code maps to a localized message via the shared mapper (unit test). *(`error-mapper.spec` iterates `KNOWN_ERROR_CODES` (now incl. the 4 session codes) → `errors.<CODE>`.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Bundle generated; exit 0.)*
- [x] `npm run lint` reports no violations. *(Exit 0.)*
- [x] `npm test` passes. *(53 tests / 14 files, all pass.)*

---

## Task 06-fe-order-rework

FE-only. Rework the order/cart screen to use the validated session: drop the manual table and party
fields, show the table read-only, fix the Place-Order enablement bug, and submit against the session.
Depends on `03-be-order-session-binding` and `05-fe-order-session-dialog`.

### Interface contract

- `POST /api/orders` body → `{ reservationPublicId, items: [{ dishId, quantity }], notes? }` (matches `03`).
- The session's `tableNumber` is shown read-only ("Table 12"); there is no manual table or party-size input.
- Place Order is enabled **iff** a valid session exists **and** the cart has ≥1 item **and** no submit is in flight.

### Implementation steps

- [x] Pin the root cause (BUG-1): identify the current Place-Order `disabled`/validity predicate that never enables, and note it so the reworked predicate doesn't reintroduce it. *(Comment in `order.ts`: old predicate required a `partySize >= 1` signal that the party-size number input could clear to null → permanently disabled.)*
- [x] Remove the manual table-number field and the party-size input from the order/cart screen. *(Manual table superseded by the session dialog in task 05; party-size input removed here.)*
- [x] Show the session's table read-only; carry `reservationPublicId` from the session.
- [x] Submit `{ reservationPublicId, items, notes? }` to `POST /api/orders`. *(FE `CreateOrderRequest` trimmed to drop `tableId`/`partySize`.)*
- [x] Fix the Place-Order enablement predicate (BUG-2): `validSession && cart not empty && !submitting`.
- [x] Update/extend component tests covering empty cart, valid cart, and invalid/expired-session states (BUG-3).

### Acceptance criteria

- [x] The order screen has no manual table-number field and no party-size field; the table shows read-only from the session. *(`reads the table read-only from the session…`: `session-table-label` shows 5, no `manual-table`.)*
- [x] Place Order is disabled with an empty cart or without a session, and enabled once there is a valid session and ≥1 item. *(`shows no Place Order button without a session`, `disables… empty cart`, `enables… with a session and at least one item`.)*
- [x] Submitting posts `{ reservationPublicId, items, notes? }` (no `tableId`/`partySize`) and renders the confirmation + invoice. *(`submits { reservationPublicId, items }…`: captured body has no `tableId`/`partySize`; `with an active session…` renders confirmation.)*
- [x] Component tests assert the enablement predicate for empty-cart, valid-cart, and no/invalid-session (BUG-1/2/3 regression). *(three enablement tests above.)*
- [x] A backend rejection (e.g. `RESERVATION_EXPIRED`) renders a localized message via the shared mapper. *(`renders a localized message when the backend rejects with RESERVATION_EXPIRED`.)*

### Quality gates

- [x] `npm run build` succeeds with no errors. *(Bundle generated; exit 0.)*
- [x] `npm run lint` reports no violations. *(Exit 0.)*
- [x] `npm test` passes (order component tests updated for the session-bound flow). *(59 tests / 14 files, all pass.)*
