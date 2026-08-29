# Order Flow — Bug Report & Rework

**Source:** manual testing feedback
**Related:** `restaurant-app-feature-spec.md` (E2 reservation, E3 ordering, E4 confirmation)
**Stack:** Angular FE · Spring Boot 4 / Java 25 BE · PostgreSQL

---

## A. Bug — "Place Order" button never enables

**Observed:** In the Order screen, the **Place Order** button stays disabled and is never clickable, even after selecting dishes and entering a table number.

**Expected (interim, before rework):** the button should enable once the order is valid (≥1 item with quantity ≥ 1 and a resolved table).

**Likely root cause:** the button's `disabled` binding / form-validity condition is wrong (e.g. validates a field that's never set, the cart total/array isn't reactive, or a signal/`valueChanges` isn't firing). Needs inspection of the enablement predicate.

> Note: the rework in **section B** removes the manual table-number entry from the order screen (the table comes from a validated session), so part of this UI changes. Still worth pinning the exact root cause so the same bug doesn't reappear in the reworked button.

### Tasks
- [ ] **BUG-1** Reproduce and identify the exact `disabled`/validity predicate on the Place Order button.
- [ ] **BUG-2** Fix enablement: enabled iff cart has ≥1 item (qty ≥ 1) **and** a valid ordering session exists (see section B).
- [ ] **BUG-3** Add a unit/component test covering empty cart, valid cart, and invalid-session states.

---

## B. Rework — reservation code + ordering session

### New behaviour (target flow)

1. **At reservation time:** the guest is assigned a **table** *and* a **4-digit code** (e.g. `0427`).
2. The code is shown on the reservation confirmation (and later in the email / ICS).
3. **To order:** guest taps **Order** → a first popup/box asks for **table number** + **4-digit reservation code**.
4. Guest taps **"Start ordering"** → BE validates; if OK, the **menu opens** and any order placed is tied to that table's active reservation.
5. **Validation on "Start ordering":** BE checks there is an **active reservation for that table** *and* that the **4-digit code matches**. Otherwise an **error** is shown.

### Reservation changes
- Add a server-generated **4-digit code** to each reservation.
- Store it as a **string** (`CHAR(4)` / `VARCHAR(4)`) to preserve leading zeros (`"0042"`, not `42`).
- The pair **(table, code)** identifies the active dining session, since a table has at most one active reservation at a time.

### Ordering-session validation
- "Active reservation" = `status = CONFIRMED` **and** current time within the booking window `[reserved_at − grace, reserved_at + duration_minutes + grace]`.
- On success, the BE returns a reference the order screen carries (reservation id and/or a short-lived **session token**); subsequent `POST /api/orders` attaches to that reservation.
- On failure (no active reservation, wrong code, or expired window) → clear, distinct error messages.

### Data model
```
reservation
  ...existing fields...
  code VARCHAR(4)              -- server-generated 4-digit, leading zeros preserved
```
- Index/lookup on `(table_id, code, status)` for fast validation.

### API changes
```
POST /api/reservations
     -> 201 { reservationId, table, code, ...confirmation }   // now also returns `code`

POST /api/orders/session            // NEW — validates and opens an ordering session
     body: { tableId, code }
     -> 200 { reservationId, tableNumber, sessionToken?, validUntil }
     -> 404/422 { error: "NO_ACTIVE_RESERVATION" | "INVALID_CODE" | "RESERVATION_EXPIRED" }

POST /api/orders                    // CHANGED — no manual table entry; uses the session
     body: { reservationId (or sessionToken), items: [{ dishId, quantity }], notes? }
     -> 201 { orderId, status: "PLACED", lines, totalCents, netCents, vatCents,
              reservationReminder?, invoicePreview }
```

### FE changes
- Order entry point opens the **table + code** dialog first (not the menu).
- "Start ordering" calls `POST /api/orders/session`; on success store the session and open the menu, on error show the message inline in the dialog.
- Remove the manual table-number field from the order/cart screen; table now comes from the validated session and can be shown read-only ("Table 12").
- Place Order button enablement updated per **BUG-2**.

### Security / robustness
- **Rate-limit** code validation per table (e.g. 5 attempts / 10 min) — a 4-digit code is only 10,000 combinations, so unthrottled it's brute-forceable.
- Generate codes with a CSPRNG; avoid trivially guessable values if cheap to do.
- Session token (if used) should be short-lived and bound to the reservation window.

### Tasks
**Backend**
- [ ] **BE-1** Add `code` (VARCHAR(4)) to `reservation`; Flyway migration.
- [ ] **BE-2** Generate a 4-digit code on reservation creation; return it in the response.
- [ ] **BE-3** Implement `POST /api/orders/session`: validate active reservation + code; return session ref or typed error.
- [ ] **BE-4** Define "active reservation" window + grace period (see Open questions) and enforce it.
- [ ] **BE-5** Update `POST /api/orders` to require a valid session/reservation instead of a manual table number.
- [ ] **BE-6** Rate-limit session validation attempts per table.

**Frontend**
- [ ] **FE-1** Add the "table + 4-digit code" dialog as the order entry point with a "Start ordering" action.
- [ ] **FE-2** Wire "Start ordering" to `POST /api/orders/session`; handle success (open menu) and typed errors (inline message).
- [ ] **FE-3** Remove manual table-number entry from the cart screen; show the validated table read-only.
- [ ] **FE-4** Fix Place Order enablement (BUG-2) and carry the session into `POST /api/orders`.
- [ ] **FE-5** Show the 4-digit code on the reservation confirmation screen.

**Migration / data**
- [ ] **DB-1** Backfill strategy for existing reservations without a code (dev data: re-seed; or generate on read).
- [ ] **DB-2** Add index on `(table_id, code, status)`.

---

## Acceptance criteria
- Creating a reservation returns and displays a 4-digit code (with leading zeros intact).
- Ordering requires entering the correct table + code; wrong/expired/absent reservation produces a clear error and **no** menu access.
- With a valid session and ≥1 item in the cart, Place Order is enabled and submits successfully, tied to the right reservation/table.
- Orders cannot be placed without a validated session.

## Open questions
- **Walk-ins:** ordering now requires a reservation + code. Do we still allow walk-in ordering (no reservation), or is a reservation mandatory to order? (Current rework assumes mandatory.)
- **Grace window:** how early before `reserved_at` and how long after `reserved_at + duration` may a guest still start/continue ordering? (Suggest: from 15 min before start to slot end.)
- **Re-entry:** if the guest closes the app mid-meal, can they re-enter the same session with the same code until the window ends? (Suggested: yes.)
- **Code delivery:** confirm channels — confirmation screen now; email + ICS later.
