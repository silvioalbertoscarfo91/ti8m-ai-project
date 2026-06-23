# Restaurant App — Feature Specification & User Stories

**Stack:** Angular (FE) · Spring Boot 4 / Java 25 (BE) · PostgreSQL · Flyway migrations · built with Claude Code
**Language:** English (i18n-ready from day one — keys, not hardcoded strings)
**MVP scope:** Landing page · Table reservation · Menu & ordering (no online payment)
**Future:** Online payment (Stripe) · Email confirmations with ICS attachment

---

## Brand & context

Italian + international restaurant on a **Loeb terrace in Bern** — a single location (no multi-venue). Loeb is the historic Swiss family-owned department store (est. 1881) in central Bern; the rooftop Italian restaurant **NIDO** is the direct real-world reference: panoramic terraces over the old town toward the Bernese Alps, authentic Italian cuisine, "la sala" + "terrazza nord" + "terrazza ovest", family-friendly (kids' menu).

**Theme: elegant setting, easy & fast service.** The space and visuals read refined/upscale, but the *flow* is frictionless — scan, reserve or order in a few taps, no account, no clutter. Speed and clarity beat decoration in the reserve/order paths.

- **Languages**: for a Bern audience the real primary is **German (de-CH)**, then FR, IT, EN. English is fine to build with, but the i18n foundation matters here.
- Audience is broad (shoppers, families, tourists, "tutta Berna") — refined but approachable, not intimidating fine-dining.

---

## 0. Design inspiration for the landing page

Primary reference: **NIDO** (`nido-ristorante.ch`) — it *is* this concept (Italian, panoramic terrace, on a Loeb roof). Study its mood: warmth + Italianità + the view as hero.

Other well-designed restaurant sites (steal patterns, not pixels):

- **Ballena – Fine Dining** (Awwwards-nominated, 2026): dark, cinematic, photo-led — borrow the elegance, but keep the journey light.
- **Quay (Sydney)**: full-width hero image, sticky header with a persistent "Reserve" button, off-canvas menu. Clean and conversion-oriented.
- **Crav Burgers / sakazuki** (Awwwards SOTD, 2026): bold typography and micro-animations — for a more playful accent.
- Browse hub: `awwwards.com/websites/hotel-restaurant/` and `awwwards.com/websites/food-drink/`.

**Design principle — elegant but fast:** a refined full-bleed terrace/panorama hero, restrained typography, generous whitespace; but the **Reserve / Order** CTAs are always one tap away, the reserve and order flows are short and guest-only (no login), and the menu loads instantly. Let the panorama and food photography carry the elegance so the UX can stay minimal. Visible language switcher in the header.

---

## 1. Epics overview

| # | Epic | MVP? |
|---|------|------|
| E1 | Restaurant presentation (landing) | ✅ |
| E2 | Table reservation | ✅ |
| E3 | Menu browsing & ordering (no payment) | ✅ |
| E4 | Order confirmation + invoice preview | ✅ |
| E5 | Reference data seeding (tables, dishes) via Flyway | ✅ |
| E6 | i18n foundation | ✅ |
| E7 | Online payment (Stripe) | 🔜 future |
| E8 | Email confirmation (Resend + ICS attachment) | 🔜 future |

---

## E1 — Restaurant presentation

**US-1.1** — As a visitor, I want a visually striking landing page so I get a feel for the restaurant.
- Hero section (image/video), about, gallery, opening hours, location/map, contact.
- Sticky header with persistent **Reserve a table** and **Order** CTAs.
- Fully responsive, mobile-first.
- All copy via i18n keys (no hardcoded strings).

*Acceptance:* page loads under ~2s on mobile; CTAs visible without scrolling; passes basic Lighthouse accessibility.

---

## E2 — Table reservation

**US-2.1** — As a guest, I want to see real availability so I can pick a slot that works.
- FE requests availability from BE for a given **date + party size**.
- BE returns available **time slots** based on table capacity and existing reservations (turn-time aware — see model below).

**US-2.2** — As a guest, I want to fill in a reservation form.
- Fields: **first name, last name, email, phone (with country-code prefix selector), party size**.
- Party size **must be < 10**. For 10+, show: *"For groups of 10 or more, please call us"* + phone number.
- Client-side + server-side validation (email format, phone, required fields, party-size bounds).

**US-2.3** — As a guest, when I submit, I want a confirmation + a way to add it to my calendar.
- BE persists the reservation, returns a confirmation payload.
- FE shows an on-screen confirmation.
- Provide an **ICS download** (and a "Add to Google Calendar" link as a bonus — pure URL, no OAuth).
- *(Future: email the confirmation with the ICS attached.)*

*Acceptance:* a reservation that would exceed table capacity for the slot is rejected by the BE (not just the FE); availability reflects the new booking immediately.

### Availability model (important)
A reservation occupies a table for a **turn time** the guest selects from the allowed set for the chosen service period (LUNCH: 30/45/60 · DINNER: 60/90). Availability for a `(date, service, partySize, durationMinutes)` request = any table whose `capacity >= partySize` that is **not** overlapped by another reservation within `[slotStart, slotStart + durationMinutes)`, with `slotStart` generated at the period's granularity (LUNCH 15 min, DINNER 30 min) and `slotStart + durationMinutes <= periodEnd`. All of this is computed on the **BE** — never trust the FE for capacity or duration logic.

---

## E3 — Menu browsing & ordering

**US-3.1** — As a guest, I want to browse dishes and drinks grouped by category.
- FE fetches menu from BE; only **available** items are shown (`available = true`).
- Categories: e.g. Starters, Mains, Desserts, Drinks (extensible).

**US-3.2** — As a guest, I want to add items to a cart and see a running total.
- FE computes the total **for display only** (instant feedback).
- Cart can live in FE state for the MVP; persisting the cart server-side is optional (see "Cart persistence" note).

**US-3.3** — As a guest, I want to submit my order (table number + party size + items).
- Payload: `tableId/number`, `partySize`, list of `{dishId, quantity}`, optional notes.
- **BE recalculates the total authoritatively** from current prices, ignores any FE-supplied total, persists the order with a **price snapshot per line**.

*Acceptance:* if the FE sends a tampered/incorrect total, the BE total wins and is the one stored and shown on confirmation. Ordering an unavailable item is rejected.

---

## E4 — Order confirmation + invoice preview

**US-4.1** — As a guest, after ordering I want a confirmation and an invoice preview.
- On-screen confirmation with order number.
- **Invoice preview**: line items (name × qty × unit price), gross total (what the guest pays), and the **VAT contained** broken out (net + 8.1% VAT = gross). Rendered from the **BE-computed** values (`totalCents`, `netCents`, `vatCents`).
- No payment in the MVP — order status = `PLACED` (later: `PAID`).

*Acceptance:* the invoice preview totals exactly match the persisted order total to the cent.

---

## E5 — Reference data via Flyway

**US-5.1** — As the system, tables and menu items are seeded by migration.
- `V1__schema.sql` — tables/dishes/orders/reservations schema.
- `V2__seed_tables.sql` — fixed set of tables (number + capacity + area: SALA / TERRAZZA_NORD / TERRAZZA_OVEST).
- `V3__seed_menu.sql` — dishes & drinks incl. a KIDS category (name, category, price in cents, vat_rate_bp, available).
- Repeatable migration (`R__`) is an option for menu if you want to re-seed easily during dev.

---

## E6 — i18n foundation

**US-6.1** — As the product owner, I want to add languages later without refactoring.
- Target locales for a Bern/Loeb audience: **de-CH (real primary)**, then fr-CH, it-CH, en. Build with `en` now; the architecture must make adding DE/FR/IT trivial.
- FE: **Transloco** (runtime language switching, simpler than built-in Angular i18n for this) + a visible language switcher in the header.
- BE: keep **user-facing text out of the DB where possible**; for menu names/descriptions that need translation, plan a `dish_translation (dish_id, locale, name, description)` table. For the MVP, English columns on `dish` are fine — just isolate them so the later migration is clean.

---

## Data model (PostgreSQL)

```
restaurant_table
  id BIGINT PK
  number INT UNIQUE
  capacity INT                 -- max seats
  area VARCHAR                 -- SALA, TERRAZZA_NORD, TERRAZZA_OVEST

dish
  id BIGINT PK
  name VARCHAR
  description TEXT
  category VARCHAR             -- STARTER, MAIN, DESSERT, DRINK, KIDS...
  price_cents BIGINT           -- VAT-INCLUSIVE gross price, integer cents
  vat_rate_bp INT              -- basis points, default 810 (= 8.1%)
  available BOOLEAN

reservation
  id BIGINT PK
  first_name, last_name VARCHAR
  email VARCHAR
  phone_country_code VARCHAR   -- e.g. "+41"
  phone_number VARCHAR
  party_size INT               -- CHECK (party_size BETWEEN 1 AND 9)
  table_id BIGINT FK
  area_preference VARCHAR NULL -- indoor SALA vs outdoor TERRAZZA (nullable)
  service_period VARCHAR       -- LUNCH, DINNER
  reserved_at TIMESTAMPTZ      -- slot start
  duration_minutes INT         -- guest-selected turn time
  status VARCHAR               -- CONFIRMED, CANCELLED
  created_at TIMESTAMPTZ

food_order
  id BIGINT PK
  table_id BIGINT FK
  reservation_id BIGINT FK NULL -- links order to a session; NULL for walk-ins
  party_size INT
  status VARCHAR               -- PLACED (later: PAID, CANCELLED)
  total_cents BIGINT           -- VAT-inclusive gross; computed by BE
  net_cents BIGINT             -- gross − vat, stored for invoice immutability
  vat_cents BIGINT             -- VAT contained in the total
  notes TEXT
  created_at TIMESTAMPTZ

order_item
  id BIGINT PK
  order_id BIGINT FK
  dish_id BIGINT FK
  quantity INT
  unit_price_cents BIGINT      -- snapshot at order time
```

> **Money rule:** everything in integer **cents** (`BIGINT` / Java `long`). No floats. This is also Stripe's format, so E7 plugs in cleanly.

---

## API contracts (MVP)

```
GET  /api/menu
     -> [{ id, name, description, category, priceCents, vatRateBp, available }]   // available only

GET  /api/reservations/availability?date=2027-05-22&service=DINNER&partySize=4&durationMinutes=90
     -> [{ slotStart: "2027-05-22T19:00:00+02:00", availableTables: 3, areas: ["SALA","TERRAZZA_NORD"] }, ...]
        // slots at the period granularity; only those where slotStart+duration <= periodEnd

POST /api/reservations
     body: { firstName, lastName, email, phoneCountryCode, phoneNumber,
             partySize, service, slotStart, durationMinutes, areaPreference? }
     -> 201 { reservationId, ...confirmation }   // 422 if party_size >= 10, slot full, or invalid duration

GET  /api/reservations/{id}/calendar.ics
     -> text/calendar attachment

POST /api/orders
     body: { tableId, reservationId?, partySize, items: [{ dishId, quantity }], notes? }
     -> 201 { orderId, status: "PLACED", lines: [...],
              totalCents, netCents, vatCents,        // BE recomputes; FE total ignored
              reservationReminder?,                  // present only within last 15 min of slot
              invoicePreview }
```

---

## Key technical decisions (recap of what we agreed)

1. **Total = BE authoritative.** FE total is display-only; BE recomputes from current prices and persists. Tampered FE totals never win.
2. **Money in integer cents** (`BIGINT`) everywhere — Stripe-ready.
3. **Price snapshot per order line** so listing changes don't corrupt history.
4. **Reservation = ICS + on-screen confirmation now**; email (with ICS attachment) is a fast-follow.
5. **Tables & dishes seeded via Flyway**, fixed for now.
6. **i18n-ready**: English only, but all UI strings via keys; plan a translation table for menu items.
7. **Server-side validation** mirrors all client-side rules (party size < 10, item availability, capacity).

### Cart persistence — recommendation
For the MVP, keep the cart in **FE state only** (simplest, dine-in flow is short). Persist server-side only when you add online payment or want "resume order across devices". Don't build it before you need it.

---

## Suggested build order (incremental)

1. **Skeleton**: Spring Boot 4 (Java 25) + Postgres + Flyway `V1` schema; Angular app shell + routing + Transloco (`en`).
2. **Landing page** (E1) — elegant, fast, CTAs wired to routes.
3. **Menu** (E3 read path): `GET /api/menu` + seed `V3` menu; FE menu grid.
4. **Cart + order submit** (E3 write + E4): FE cart with live total → `POST /api/orders` → BE recompute + persist → confirmation + invoice preview.
5. **Reservation** (E2 + `V2` tables seed): availability endpoint → form (with phone prefix, party-size guard, area preference) → `POST /api/reservations` → confirmation + ICS.
6. **Polish + i18n pass**: extract any stray strings, accessibility, mobile.
7. **Later**: Stripe (E7), email/Resend + ICS attachment (E8), DE/FR/IT locales.

---

## Resolved decisions (locked)

**VAT — Switzerland, prices are VAT-inclusive.**
- Restaurant dine-in service is taxed at the Swiss **standard rate 8.1%** (the reduced 2.6% is for retail food, not restaurant service). In force in 2026; the proposed rise to 8.5% is delayed to 2028+ and subject to referendum.
- Menu prices are entered **inclusive of VAT** (the gross is what the guest pays).
- The invoice shows the **VAT contained** in the total, not added on top:
  - `net = round(gross / 1.081)`
  - `vat = gross − net`
- Store a per-dish `vat_rate_bp` (basis points, default `810`) so takeaway (2.6%) or future categories don't force a refactor. For now everything is 810.

**Service periods, slots & turn time — guest-selected duration.**

| Service | Hours | Slot granularity | Duration options (guest picks) |
|---------|-------|------------------|--------------------------------|
| LUNCH   | 11:30–14:00 | 15 min | 30 / 45 / 60 min |
| DINNER  | 18:00–23:00 | 30 min | 60 / 90 min |

- The guest picks the service period and a duration from the allowed set for that period.
- A slot is only offered if `slotStart + durationMinutes <= periodEnd` (no booking that runs past closing). Make this rule a config flag in case you later want to allow it.
- Slot generation and the allowed-duration validation live on the **BE** (the FE only renders what the BE offers).

**Multiple orders per table session — allowed, with an end-of-slot reminder.**
- A guest can place **more than one order** during their session.
- When an order is placed and the current time is **within the last 15 minutes** of the reservation's slot (`now >= reservationEnd − 15min`), the BE returns a **polite reminder** in the order response, e.g.:
  > *"Just a friendly note — your table is reserved until 21:30. You're welcome to order again before then; if you'd like to stay longer, please check with our staff. Enjoy your meal!"*
- This requires linking an order to its reservation (`reservation_id`, nullable for walk-ins — walk-ins simply get no reminder).

---

## Recommended stack & tooling

**Frontend (Angular 22, standalone + signals + zoneless)**
- Component library: **Taiga UI** (modern, standalone/signals/zoneless-aligned) or **PrimeNG** (80+ components, MIT) for the breadth-heavy parts.
- Styling: **Tailwind CSS** for the bespoke landing; component library for forms/dialogs.
- Animation: **GSAP** or **Motion One** for the cinematic hero + scroll micro-animations.
- i18n: **Transloco** (runtime language switching; easier to add languages later than built-in Angular i18n).
- Phone input: **`intl-tel-input`** (official, maintained) + **`libphonenumber-js`** for E.164 validation. Avoid `ngx-intl-tel-input` (lagging behind Angular versions).
- Cart state: native **signals** (NgRx only if it grows).

**Backend (Spring Boot 4 / Java 25)**
- **Flyway** — migrations (`V1` schema, `V2` tables, `V3` menu).
- **springdoc-openapi** — Swagger UI from the API contracts.
- **MapStruct + Lombok** — DTO mapping + less boilerplate.
- **Jakarta Bean Validation** — party-size, email, duration rules on DTOs.
- **Testcontainers** — real Postgres in tests (essential for the availability logic).
- ICS: build the string by hand for the MVP (zero deps); **ical4j** if it grows.
- Future: **Stripe Java SDK**, **Resend** (HTTP or `spring-boot-starter-mail`).

**Database**
- PostgreSQL + Flyway. Use a **`btree_gist` exclusion constraint** to prevent overlapping reservations on the same table at the DB level (protects against race conditions, not just app-level checks).

**Claude Code skills/plugins (FE)**
- **`angular-developer`** (official Angular-team skill) — keeps generated code on modern Angular (standalone, signals, zoneless, new control flow) and has a verification loop that checks it compiles. Highest-value install.
- **`frontend-design`** (Anthropic official) — distinctive, non-generic UI/UX. *(Already installed.)*
- **Claude Preview** / **Claude in Chrome** (MCP) — open, click through, and screenshot the UI Claude builds, to iterate the landing visually.
- **accessibility / a11y audit** skill — WCAG 2.2 checks (supports Angular); good for the reservation form.
- **design-system-engineer** agent + **Storybook** skill — optional; tokens, primitives, component catalog for a long-lived, multi-language app.
- **Figma** integration — only if designing in Figma first.
- *(Future)* transactional-email skill (Resend/Postmark/SendGrid templates) for E8.

> Install official skills via `/plugin` in Claude Code (marketplace `claude-plugins-official`). Community skills exist (e.g. Angular scaffolding toolkits) but **verify trust before installing** — Anthropic doesn't vet third-party plugin contents.
