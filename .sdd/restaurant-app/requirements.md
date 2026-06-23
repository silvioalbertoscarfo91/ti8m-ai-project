# Restaurant App (MVP) — Requirements Specification

## Problem Statement

A single-location Italian/international restaurant on the Loeb rooftop terrace in Bern (NIDO-style) has no digital presence for guests. Prospective guests cannot get a feel for the place online, cannot check table availability or reserve a table without phoning, and once seated have no fast way to browse the menu and place an order. The restaurant wants an elegant but frictionless web experience that reflects an upscale setting while keeping the reserve/order flows short, guest-only (no accounts), and fast.

## Solution

A responsive, mobile-first web app with three guest journeys, all without login:

- A visually striking **landing page** presenting the restaurant (hero, about, gallery, opening hours, location, contact) with persistent "Reserve a table" and "Order" calls-to-action.
- A **table reservation** flow showing real, server-computed availability for a chosen date, service period, party size and turn-time, ending in an on-screen confirmation and a calendar (ICS) download.
- A **menu browsing & ordering** flow where a seated guest (reached via a per-table QR link or by entering the table number) builds a cart with live totals and submits an order. The backend recomputes the price authoritatively, stores a price snapshot per line, and returns a confirmation with an invoice preview that breaks out the VAT contained in the gross total.

The system is built English-first but fully internationalisation-ready (Transloco on the frontend, all UI text via keys), so German (primary for Bern), French and Italian can be added later without refactoring. All prices are in Swiss Francs, VAT-inclusive at the Swiss standard rate of 8.1%. There is no online payment, no admin interface and no authentication in this MVP.

## User Stories

### Landing & presentation
1. As a visitor, I want a visually striking landing page, so that I get an immediate feel for the restaurant.
2. As a visitor, I want to see the restaurant's about text, gallery, opening hours, location/map and contact details, so that I can decide whether to visit.
3. As a visitor, I want a sticky header with always-visible "Reserve a table" and "Order" buttons, so that I can act at any point without scrolling back up.
4. As a mobile visitor, I want the page to load quickly and work well on my phone, so that I am not put off by slowness or broken layout.
5. As a visitor, I want a visible language switcher in the header, so that I can read the site in my language (once more languages are added).
6. As a visitor with accessibility needs, I want the landing page to meet basic accessibility standards, so that I can use it comfortably.

### Reservation
7. As a guest, I want to choose a date, service period (lunch or dinner) and party size, so that I can look for a table that suits my plans.
8. As a guest, I want to pick a turn-time (how long I keep the table) from the options allowed for that service period, so that the restaurant can plan seatings.
9. As a guest, I want to see only the time slots that are genuinely available for my party size and turn-time, so that I do not waste time on slots that cannot be booked.
10. As a guest, I do not want to be offered slots that begin in the next few minutes or further than the booking window allows, so that the choices shown are realistic.
11. As a guest, I want to fill in a reservation form with my first name, last name, email, phone (with country-code selector) and party size, so that the restaurant can hold and contact me about the booking.
12. As a guest, I want clear validation of my form inputs both as I type and when I submit, so that I can correct mistakes easily.
13. As a guest with a party of 10 or more, I want to be told to call the restaurant with the phone number shown, so that I know how to book a large group.
14. As a guest, I want my reservation confirmed on screen with its details, so that I know it succeeded.
15. As a guest, I want to download an ICS calendar file for my reservation, so that I can add it to my calendar.
16. As a guest, I want an "Add to Google Calendar" link, so that I can add the booking with one click without any sign-in.
17. As a guest, I want to reopen my reservation confirmation later via its link, so that I can review the details or re-download the calendar file.
18. As the restaurant, I want a reservation that would exceed table capacity for a slot to be rejected by the server, so that we never double-book a table.
19. As the restaurant, I want availability to reflect a new booking immediately, so that two guests cannot grab the same table at the same time.

### Menu & ordering
20. As a guest, I want to browse dishes and drinks grouped by category, so that I can find what I want.
21. As a guest, I want to see only items that are currently available, so that I do not order something that cannot be served.
22. As a guest, I want categories shown in a sensible fixed order (starters, mains, desserts, drinks, kids), so that the menu reads naturally.
23. As a guest, I want each dish to appear once with a plus/minus quantity stepper, so that I can adjust how many I want without duplicate rows.
24. As a guest, I want a running cart total shown as I add items, so that I get instant feedback on the cost.
25. As a guest arriving at a table, I want to reach the ordering screen by scanning the table's QR code, so that I can start ordering with no typing.
26. As a guest, I want to enter my table number manually if I did not scan the QR code, so that I can still order.
27. As a guest, I want to submit my order with my table number, party size, chosen items and optional notes, so that the kitchen receives it.
28. As a guest, I want the restaurant to charge me the correct price even if my device showed a wrong total, so that billing is always trustworthy.
29. As a guest, I want to be prevented from ordering an unavailable item, so that I am not disappointed later.
30. As a guest, I want to place more than one order during my visit, so that I can order additional items as the meal goes on.
31. As a guest ordering near the end of my reserved time, I want a polite note that my table is reserved until a certain time, so that I know to check with staff if I want to stay longer.
32. As a walk-in guest without a reservation, I want to order normally, so that I can eat even though I did not book.

### Confirmation & invoice
33. As a guest, after ordering I want an on-screen confirmation with an order number, so that I have a reference.
34. As a guest, I want an invoice preview listing each item with name, quantity and unit price, so that I can check what I ordered.
35. As a guest, I want the invoice to show the gross total I pay and the VAT contained within it (net + VAT = gross), so that the tax breakdown is transparent.
36. As a guest, I want the invoice totals to match the stored order exactly to the cent, so that there is no ambiguity.
37. As a guest, I want to reopen my order confirmation later via its link, so that I can review it again.

### Internationalisation & data
38. As the product owner, I want all user-facing text to come from translation keys, so that I can add German, French and Italian later without code changes.
39. As the product owner, I want menu item names/descriptions structured so a translation table can be added later, so that the menu can be localised without a rewrite.
40. As the system, I want tables and menu items seeded by database migration, so that the app has consistent reference data from first run.

## User Acceptance Tests

1. Given the landing page on a mobile device, when it loads, then the "Reserve a table" and "Order" buttons are visible without scrolling and the page is usable on a narrow screen.
2. Given the landing page, when a basic accessibility check is run, then it passes the basic accessibility criteria.
3. Given the reservation flow, when I select a date, dinner service, party of 4 and a 90-minute turn-time, then I am shown only time slots where a table for 4 is free for the full 90 minutes and that finish by closing time.
4. Given the current time is 18:02, when I view dinner availability for today, then no slot starting before 18:07 is offered.
5. Given a date more than 15 days in the future, when I request availability, then no slots are offered.
6. Given the reservation form, when I enter a party size of 10 or more, then I am shown the message to call the restaurant with its phone number and cannot submit an online booking.
7. Given the reservation form with an invalid email or phone, when I try to submit, then I see validation errors and the booking is not sent.
8. Given a valid reservation form, when I submit, then I see an on-screen confirmation with the booking details, an ICS download and an "Add to Google Calendar" link.
9. Given a slot where the last suitable table has just been booked by someone else, when I submit a reservation for that same slot, then my booking is rejected and I am informed the slot is full.
10. Given two guests submitting reservations for the last available table in the same slot at the same time, when both are processed, then only one succeeds and the other is rejected.
11. Given a confirmed reservation, when I open its confirmation link again later, then I see the same details and can re-download the ICS file.
12. Given the menu, when it loads, then items are grouped by category in the order starters, mains, desserts, drinks, kids, items within a category are sorted by name, and no unavailable item appears.
13. Given the menu, when I add the same dish twice, then it appears as a single row with quantity 2 (via the plus/minus stepper), not two rows.
14. Given a cart with items, when I change quantities, then the displayed total updates immediately.
15. Given a table QR code, when I scan it, then the ordering screen opens with that table number already set.
16. Given the ordering screen reached without a QR code, when I enter a valid table number, then I can proceed to order.
17. Given an order submitted with a deliberately wrong total, when it is processed, then the stored and displayed total is the server-recomputed total, not the submitted one.
18. Given an order containing an item that is no longer available, when I submit it, then the order is rejected and I am told the item is unavailable.
19. Given a confirmed order, when I view the confirmation, then I see an order number and an invoice preview where each line shows name, quantity and unit price, and net + VAT equals the gross total to the cent.
20. Given I am seated under a reservation and place an order within the last 15 minutes of my reserved time, when the order is confirmed, then the response includes a polite note stating the time my table is reserved until.
21. Given I am a walk-in with no reservation, when I place an order within any time window, then no reservation reminder note is shown and the order succeeds.
22. Given I place a second order during the same visit, when I submit it, then it is accepted as a separate order.
23. Given a freshly migrated database, when the app starts, then the seeded tables and menu items are present, including at least one table seating 9 and a kids category.
24. Given any rejected request, when the error is returned, then it carries a machine-readable code that the frontend renders as a translatable message.

## Definition of Done

- All user acceptance tests pass.
- All three guest journeys (landing, reservation, ordering+invoice) work end-to-end without any login.
- Availability, table capacity, turn-time validity, party-size bounds, item availability and order totals are all enforced by the server, not only the browser.
- No reservation can double-book a table, including under concurrent submissions.
- All order and invoice totals match the persisted order to the cent, with VAT shown as contained in the gross at 8.1%.
- All user-facing text is sourced from translation keys; no hardcoded display strings in the reserve/order/landing paths.
- Reference data (tables and menu) is created solely by database migrations and present on first run.
- The landing page is responsive, mobile-first, loads quickly, and passes a basic accessibility check.
- Automated tests for the agreed modules pass (see Technical Annex).
- The backend runs via Docker (with PostgreSQL) using docker-compose; the frontend runs locally against it.
- No regression in existing features.

## Out of Scope

- Online payment (Stripe) — future epic E7.
- Email confirmations and ICS email attachment (Resend) — future epic E8.
- Any admin, staff, kitchen-display or menu-management interface.
- Any authentication, accounts or user login.
- Reservation cancellation or modification by guests.
- Multiple restaurant locations or multiple seating areas (single area only; the area concept is removed entirely).
- Table combining for parties larger than the biggest single table; parties of 10+ are directed to phone the restaurant.
- Server-side cart persistence / cross-device resume.
- German, French and Italian translations (foundation only; English content shipped).
- Robust phone validation via libphonenumber (regex only for now).
- CI/CD pipelines and cloud/production deployment.

## Further Notes

- Real-world design reference is NIDO (`nido-ristorante.ch`); other inspiration: Ballena, Quay (Sydney), Crav Burgers. Elegant but fast — the panorama and food photography carry the elegance so the UX stays minimal.
- Landing media and copy are placeholders for the MVP. During build, attempt to source free-license stock (Italian food, Bern panorama); if none usable, keep structured placeholders wired via config + translation keys and request real assets from the product owner for a later visual iteration.
- Target locales (future): de-CH (real primary), fr-CH, it-CH; build in English now.
- The `ui-ux-pro-max` skill is the design authority for all frontend views — invoke it when planning/building/reviewing UI so styling, layout and accessibility decisions stay consistent and high-quality.
- Business time zone is fixed to Europe/Zurich (CET/CEST with DST).

---

## Technical Annex
> Written against codebase as of: 2026-06-23

The repository is greenfield (only the feature spec and git scaffolding exist). All decisions below are new construction.

### Architectural Decisions

**Repository layout & runtime**
- Monorepo with sibling directories: `/frontend` (Angular 22 — standalone components, signals, zoneless) and `/backend` (Spring Boot 4, Java 25, **Maven**).
- `docker-compose.yml` runs **PostgreSQL + backend** (backend has a Dockerfile building the Spring Boot jar). Frontend runs locally via `ng serve`, proxying `/api/*` to the backend container. Local development only — no CI/CD, no cloud deploy.
- No authentication, no admin surface anywhere.

**Backend modules (deep, isolation-first)**

1. **AvailabilityEngine** (pure, no Spring/DB) — `List<Slot> availableSlots(LocalDate date, ServicePeriod service, int partySize, int durationMinutes, List<Reservation> existing, List<RestaurantTable> tables, Instant now)`. Generates `slotStart` at the period granularity, keeps only slots where `slotStart + duration <= periodEnd`, where `slotStart >= now + 5min`, and where `date` is within `[today, today+15days]`. A slot is available if at least one table with `capacity >= partySize` is not overlapped by a CONFIRMED reservation in `[slotStart, slotStart+duration)`. Returns per-slot free-table count. All boundaries computed in `Europe/Zurich`, converted to `Instant` for overlap math.
   - Service periods / granularity / durations:
     - LUNCH 11:30–14:00, 15-min granularity, durations {30, 45, 60}.
     - DINNER 18:00–23:00, 30-min granularity, durations {60, 90}.
   - The "must finish by period end" rule and the 5-min lead and 15-day horizon are config constants (tunable, future closed-days rule slots in here too).
2. **TableAssigner** (pure) — given candidate tables free for a slot, returns the **smallest-capacity** fitting table, tie-broken by lowest table number. No table combining.
3. **PricingCalculator** (pure) — per order line: `gross = unitPriceCents * qty`; `net = round(gross / 1.081, HALF_UP)` at cent precision (BigDecimal, `setScale(0, HALF_UP)`); `vat = gross - net`. Order totals are the **sum of per-line** net/vat/gross (no recompute on grand total) so the invoice matches to the cent. `vat_rate_bp` per dish (default 810) feeds the divisor as `1 + bp/10000`.
4. **IcsBuilder** (pure) — reservation → `text/calendar` string built by hand (zero deps); ical4j deferred.
5. **ReminderPolicy** (pure) — `reservationReminder` present iff order has a linked reservation and `now >= reservationEnd - 15min`; returns a translation key (not server-hardcoded prose).
6. **ReservationService** (Spring + DB) — validates request, calls AvailabilityEngine + TableAssigner, persists. Relies on the DB exclusion constraint as the final guarantee; on constraint violation, re-attempts assignment with the next fitting table, else returns SLOT_FULL (422).
7. **OrderService** (Spring + DB) — re-fetches current dish prices/availability, rejects unavailable items (422 ITEM_UNAVAILABLE), merges duplicate `dishId`, computes totals via PricingCalculator, persists order with a **price snapshot per line**, builds invoice preview + reminder. Ignores any client-supplied total.
8. **Web layer** — controllers + request/response DTOs + Jakarta Bean Validation; a `@ControllerAdvice` maps all errors to **RFC 9457 Problem Details** (`application/problem+json`) with a machine `code` field. Status mapping: 422 business/validation, 404 unknown id, 409 race, 400 malformed.
9. **Persistence** — JPA entities + repositories; Flyway migrations.

**Data model & schema (revised from the spec)**
- `restaurant_table(id BIGINT PK, number INT UNIQUE, capacity INT)` — **`area` column dropped**. Seed includes a capacity-9 table.
- `dish(id, name, description, category, price_cents BIGINT, vat_rate_bp INT default 810, available BOOLEAN)`. `category` is a fixed enum: STARTER, MAIN, DESSERT, DRINK, KIDS. English columns now; a `dish_translation(dish_id, locale, name, description)` table is deferred (structure isolated so the later migration is clean).
- `reservation(id BIGINT PK, public_id UUID UNIQUE, first_name, last_name, email, phone_country_code, phone_number, party_size INT CHECK BETWEEN 1 AND 9, table_id BIGINT FK, service_period VARCHAR, reserved_at TIMESTAMPTZ, duration_minutes INT, status VARCHAR default CONFIRMED, created_at TIMESTAMPTZ)` — **`area_preference` dropped**; **`public_id UUID` added**. Status enum kept (CONFIRMED/CANCELLED) but only CONFIRMED is reachable in MVP.
- `food_order(id BIGINT PK, public_id UUID UNIQUE, table_id FK, reservation_id FK NULL, party_size INT, status VARCHAR default PLACED, total_cents, net_cents, vat_cents, notes TEXT, created_at TIMESTAMPTZ)` — **`public_id UUID` added**.
- `order_item(id, order_id FK, dish_id FK, quantity INT, unit_price_cents BIGINT)` — price snapshot.
- **Money**: integer cents (`BIGINT` / Java `long`) everywhere, CHF, VAT-inclusive gross. No floats.
- **Overbooking guard**: `CREATE EXTENSION btree_gist`; on `reservation` an `EXCLUDE USING gist (table_id WITH =, tstzrange(reserved_at, reserved_at + (duration_minutes || ' minutes')::interval) WITH &&) WHERE (status = 'CONFIRMED')`.
- **Flyway**: `V1__schema.sql` (schema + extension + exclusion constraint), `V2__seed_tables.sql` (fixed tables incl. capacity-9), `V3__seed_menu.sql` (dishes/drinks incl. KIDS). Repeatable `R__` menu re-seed optional for dev.

**API contracts (revised)**
- `GET /api/menu` → `[{ id, name, description, category, priceCents, vatRateBp, available }]` (available only; grouped/ordered client-side by the fixed category order, items by name).
- `GET /api/reservations/availability?date=&service=&partySize=&durationMinutes=` → `[{ slotStart, availableTables }]` — **`areas` field removed**.
- `POST /api/reservations` body `{ firstName, lastName, email, phoneCountryCode, phoneNumber, partySize, service, slotStart, durationMinutes }` (**`areaPreference` removed**) → `201 { reservationId, publicId, ...confirmation }`; `422` (code) if party≥10 / SLOT_FULL / INVALID_DURATION; `409` on race.
- `GET /api/reservations/{publicId}` → reservation confirmation (keyed by UUID, not numeric PK).
- `GET /api/reservations/{publicId}/calendar.ics` → `text/calendar` (keyed by UUID).
- `POST /api/orders` body `{ tableId, reservationId?, partySize, items:[{dishId, quantity}], notes? }` → `201 { orderId, publicId, status:"PLACED", lines, totalCents, netCents, vatCents, reservationReminder?, invoicePreview }`.
- `GET /api/orders/{publicId}` → same shape as the POST response (reloadable confirmation).
- **Input bounds** (Bean Validation): quantity 1–20 per line, ≤50 lines, notes ≤500 chars, empty order rejected (422), duplicate `dishId` merged. Phone via regex `@Pattern` only (country code e.g. `^\+[1-9]\d{0,2}$`, number digits/spaces) — libphonenumber-java deferred.

**Frontend modules**
- **ApiClient** — typed services per resource.
- **CartStore** — signal-based: items, plus/minus stepper (one row per dish), display-only total. No NgRx, no server persistence.
- **Reservation feature** — availability picker (date/service/party/duration) + form (`intl-tel-input` + `libphonenumber-js` client-side, party-size guard, 10+ → call message), confirmation with ICS download + Google Calendar URL.
- **Order feature** — entry via QR deep-link `/order?table=N` (primary) or manual table-number field (fallback); menu grid grouped by fixed category order; cart; confirmation + invoice preview rendered from BE values.
- **Landing feature** — hero/about/gallery/hours/location/contact, sticky header with Reserve/Order CTAs, placeholders + i18n keys.
- **i18n core** — Transloco (runtime switching), header language switcher, `code → translation key` mapping for Problem Details errors.
- Styling Tailwind + a component library (Taiga UI or PrimeNG) for forms/dialogs; GSAP/Motion One for hero micro-animations.
- **All frontend UI/UX work uses the `ui-ux-pro-max` skill** — for planning, building, designing, reviewing and improving every FE view (landing, menu, cart/order, reservation). It drives style/palette/typography/layout choices and a UX/accessibility review pass so the result is distinctive and not generic.

### Automated Testing Decisions

**What makes a good test:** assert external behavior through a module's public interface, not its internals. Pure domain modules are tested as black boxes over inputs/outputs; DB-dependent services are tested against a real PostgreSQL (Testcontainers) so the exclusion constraint and Flyway migrations are exercised as in production. No assertions on private fields, call order, or implementation structure.

**Modules with tests, and test type:**
- **AvailabilityEngine** — unit. Slot generation per period/granularity, finish-by-close rule, 5-min lead, 15-day horizon, overlap exclusion, capacity filtering, free-table counts, DST boundary dates.
- **TableAssigner** — unit. Smallest-fit selection, tie-break by lowest number, no-fit → empty.
- **PricingCalculator** — unit. Per-line HALF_UP net/VAT, per-line sum equals order totals to the cent, mixed quantities, edge cents.
- **IcsBuilder** — unit. Valid `text/calendar` output, correct DTSTART/DTEND/timezone.
- **ReminderPolicy** — unit. Reminder only with linked reservation inside the last 15 minutes; none for walk-ins / outside window.
- **ReservationService** — integration (Testcontainers). Successful booking persists with assigned table; capacity-exceeding booking rejected; availability reflects new booking immediately; **concurrent bookings for the last table → exactly one succeeds** (exclusion-constraint test).
- **OrderService** — integration (Testcontainers). BE-authoritative total wins over tampered client total; unavailable item rejected; duplicate dishId merged; price snapshot stored; invoice totals match persisted order to the cent; reminder presence.
- **Web layer** — integration (MockMvc / `@SpringBootTest`). Validation rejections return Problem Details with the correct machine `code` and HTTP status; party-size, duration, bounds enforced server-side.
- **CartStore (FE)** — unit. Add/increment/decrement/remove, single row per dish, total recomputation.
- **Reservation form validation (FE)** — unit. Email/phone/required/party-size rules, 10+ guard message.

**Not separately tested** (thin or low-risk): web DTO mappers (covered via web-layer tests), ApiClient (covered via feature behavior), landing page (covered by the Lighthouse accessibility acceptance gate).

**Prior art:** none — greenfield. Establish the Testcontainers PostgreSQL base test class and a pure-domain unit-test convention as the reference pattern for later features.
