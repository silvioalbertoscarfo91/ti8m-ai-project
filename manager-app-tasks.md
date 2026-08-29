# Manager App — Task Breakdown (FE / BE)

Derived from `manager-app-user-story.md`. Two categories only: **Backend** and **Frontend** (DB/migrations folded into Backend). Every task lists the concrete artifacts (class / interface / endpoint names) it touches.

**Conventions**
- BE package root: `com.restaurant.manager` (controllers/services/dto) + shared `com.restaurant.order`, `com.restaurant.reservation`.
- FE project: separate Angular app `manager-app`, standalone components + signals.
- Times sent to BE as `date` (`YYYY-MM-DD`) + `from`/`to` (`HH:mm`). Money in integer cents.

---

# Backend

### BE-1 — Order status enum & lifecycle
- New enum `OrderStatus { ORDERED, PREPARING, DELIVERED, CANCELLED }`.
- Replace `FoodOrder.status: String` with `@Enumerated(EnumType.STRING) OrderStatus status`.
- Transition rules: `OrderStatus.allowedNext(): Set<OrderStatus>` — `ORDERED→{PREPARING,CANCELLED}`, `PREPARING→{DELIVERED,CANCELLED}`, `DELIVERED→{}`, `CANCELLED→{}`.
- `IllegalStatusTransitionException` (→ HTTP 409 via `@ResponseStatus` / `GlobalExceptionHandler`).
- Flyway `V5__order_status.sql`: alter column + `UPDATE food_order SET status='ORDERED' WHERE status='PLACED'`.
- **Artifacts:** `OrderStatus.java`, `FoodOrder.java`, `IllegalStatusTransitionException.java`, `GlobalExceptionHandler.java`, `db/migration/V5__order_status.sql`.

### BE-2 — Order status history (optional, recommended)
- Entity `OrderStatusHistory { id, FoodOrder order, OrderStatus fromStatus, OrderStatus toStatus, String changedBy, Instant changedAt }`.
- `OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long>`.
- Write one row on every successful status change.
- Flyway `V6__order_status_history.sql`.
- **Artifacts:** `OrderStatusHistory.java`, `OrderStatusHistoryRepository.java`, `db/migration/V6__order_status_history.sql`.

### BE-3 — Staff auth & roles
- Enum `StaffRole { MANAGER, STAFF }`.
- Entity `StaffUser { id, String email, String passwordHash, StaffRole role, boolean active }` (skip if Google-only auth — see Open questions).
- `StaffUserRepository`, `StaffUserDetailsService implements UserDetailsService`.
- `AuthController` → `POST /api/manager/auth/login` body `LoginRequest { email, password }` → `LoginResponse { token, role }` (JWT) — or session.
- DTOs `LoginRequest`, `LoginResponse`.
- Flyway `V7__staff_user.sql` (+ a seeded MANAGER for dev).
- **Artifacts:** `StaffRole.java`, `StaffUser.java`, `StaffUserRepository.java`, `StaffUserDetailsService.java`, `AuthController.java`, `LoginRequest.java`, `LoginResponse.java`, `db/migration/V7__staff_user.sql`.

### BE-4 — Security for `/api/manager/**`
- `ManagerSecurityConfig` (`SecurityFilterChain`): `/api/manager/auth/**` permitAll; all other `/api/manager/**` require authenticated + role `MANAGER`/`STAFF`; existing guest endpoints stay public.
- `JwtAuthenticationFilter` (if JWT) + `JwtService`.
- 401/403 handlers returning JSON.
- **Artifacts:** `ManagerSecurityConfig.java`, `JwtAuthenticationFilter.java`, `JwtService.java`.

### BE-5 — Reservations query (grouped-by-table source)
- Endpoint `GET /api/manager/reservations?date&from&to`.
- `ReservationRepository.findInWindow(LocalDate date, LocalTime from, LocalTime to)` (reservations overlapping the window, CONFIRMED + CANCELLED).
- `ManagerReservationService.getReservations(ReservationFilter)` returns **all tables** (incl. empty) each with its reservations.
- DTOs: `ManagerReservationDto { Long tableId, int tableNumber, int capacity, String area, ReservationDetailDto reservation }`, `ReservationDetailDto { Long id, String name, int partySize, String phone, String code, OffsetDateTime start, OffsetDateTime end, String status }`.
- Filter object `ReservationFilter { LocalDate date, LocalTime from, LocalTime to }`.
- `ManagerReservationController`.
- **Artifacts:** `ManagerReservationController.java`, `ManagerReservationService.java`, `ManagerReservationDto.java`, `ReservationDetailDto.java`, `ReservationFilter.java`, `ReservationRepository.java`.

### BE-6 — Free tables / walk-in finder
- Endpoint `GET /api/manager/tables/free?date&from&to&partySize?`.
- `TableAvailabilityService.findFreeTables(LocalDate, LocalTime from, LocalTime to, Integer partySize)` → tables with no overlapping reservation in the window (+ free gaps); when `partySize` given, only `capacity >= partySize`.
- Reuse/extend the guest-side availability logic (turn-time overlap).
- DTOs: `FreeTableDto { Long tableId, int tableNumber, int capacity, String area, List<TimeGapDto> freeGaps }`, `TimeGapDto { LocalTime from, LocalTime to }`.
- **Artifacts:** `TableAvailabilityService.java` (extend), `FreeTableDto.java`, `TimeGapDto.java`, `ManagerReservationController.java` (add method).

### BE-7 — Orders query with status filtering
- Endpoint `GET /api/manager/orders?date&from&to&status=` where `status` accepts a comma list **and** the shortcut `ACTIVE` (= `ORDERED,PREPARING`).
- `OrderStatusFilter.parse(String): Set<OrderStatus>` (expands `ACTIVE`).
- `FoodOrderRepository.findInWindowByStatuses(LocalDate, LocalTime from, LocalTime to, Set<OrderStatus> statuses)`.
- `ManagerOrderService.getOrders(OrderFilter)`; default sort `placedAt` asc (FIFO).
- DTOs: `ManagerOrderDto { Long id, int tableNumber, OffsetDateTime placedAt, OrderStatus status, List<OrderLineDto> lines, long totalCents, long netCents, long vatCents, String notes, OrderReservationRefDto reservation }`, `OrderLineDto { String dishName, int quantity, long unitPriceCents, long lineTotalCents }`, `OrderReservationRefDto { String name, String code }`.
- Filter object `OrderFilter { LocalDate date, LocalTime from, LocalTime to, Set<OrderStatus> statuses }`.
- `ManagerOrderController`.
- **Artifacts:** `ManagerOrderController.java`, `ManagerOrderService.java`, `OrderFilter.java`, `OrderStatusFilter.java`, `ManagerOrderDto.java`, `OrderLineDto.java`, `OrderReservationRefDto.java`, `FoodOrderRepository.java`.

### BE-8 — Change order status
- Endpoint `PATCH /api/manager/orders/{id}/status` body `UpdateOrderStatusRequest { OrderStatus status }` → `OrderStatusDto { Long id, OrderStatus status }`.
- `OrderStatusService.changeStatus(Long orderId, OrderStatus target, String changedBy)` — validates via `allowedNext()`, throws `IllegalStatusTransitionException` (409), persists, writes `OrderStatusHistory` (BE-2).
- **Artifacts:** `ManagerOrderController.java` (add method), `OrderStatusService.java`, `UpdateOrderStatusRequest.java`, `OrderStatusDto.java`.

### BE-9 — Tests
- Transition validation (legal/illegal), `OrderStatusFilter.parse` incl. `ACTIVE`, window queries, `findFreeTables` overlap correctness, security (401/403 on `/api/manager/**` without role).
- `@SpringBootTest` + Testcontainers Postgres.
- **Artifacts:** `OrderStatusServiceTest`, `OrderStatusFilterTest`, `TableAvailabilityServiceTest`, `ManagerSecurityIT`.

---

# Frontend

### FE-1 — `manager-app` project scaffold
- New standalone Angular app, routing, Transloco (`en` now; de/fr/it later).
- Routes: `/login` → `LoginComponent`, `/reservations` → `ReservationsPageComponent`, `/orders` → `OrdersPageComponent`; default redirect to `/reservations`.
- `AppShellComponent` with nav (Reservations | Orders) + language switcher + logout.
- **Artifacts:** `app.routes.ts`, `app.config.ts`, `AppShellComponent`.

### FE-2 — Shared models (interfaces & types)
```ts
export type OrderStatus = 'ORDERED' | 'PREPARING' | 'DELIVERED' | 'CANCELLED';
export type ServicePeriod = 'LUNCH' | 'DINNER';
export type ReservationStatus = 'CONFIRMED' | 'CANCELLED';

export interface FilterScope { date: string; from?: string; to?: string; service?: ServicePeriod; }

export interface ReservationDetail { id: number; name: string; partySize: number; phone: string; code: string; start: string; end: string; status: ReservationStatus; }
export interface ManagerReservation { tableId: number; tableNumber: number; capacity: number; area: string; reservation: ReservationDetail; }
export interface TableGroup { tableId: number; tableNumber: number; capacity: number; area: string; reservations: ReservationDetail[]; }  // FE-derived

export interface TimeGap { from: string; to: string; }
export interface FreeTable { tableId: number; tableNumber: number; capacity: number; area: string; freeGaps: TimeGap[]; }

export interface OrderLine { dishName: string; quantity: number; unitPriceCents: number; lineTotalCents: number; }
export interface OrderReservationRef { name: string; code: string; }
export interface ManagerOrder { id: number; tableNumber: number; placedAt: string; status: OrderStatus; lines: OrderLine[]; totalCents: number; netCents: number; vatCents: number; notes?: string; reservation?: OrderReservationRef; }
export interface UpdateOrderStatusRequest { status: OrderStatus; }

export interface LoginRequest { email: string; password: string; }
export interface LoginResponse { token: string; role: 'MANAGER' | 'STAFF'; }
```
- **Artifacts:** `models/order.model.ts`, `models/reservation.model.ts`, `models/filter.model.ts`, `models/auth.model.ts`.

### FE-3 — Auth (login, guard, interceptor)
- `AuthService` (signals): `login(LoginRequest)`, `logout()`, `token()`, `role()`, `isAuthenticated()`.
- `authGuard: CanActivateFn` protecting `/reservations` and `/orders`.
- `authInterceptor: HttpInterceptorFn` adding `Authorization: Bearer` and redirecting to `/login` on 401.
- `LoginComponent`.
- **Artifacts:** `services/auth.service.ts`, `guards/auth.guard.ts`, `interceptors/auth.interceptor.ts`, `pages/login/login.component.ts`.

### FE-4 — Shared filter bar
- `FilterBarComponent` — inputs: nothing; output: `scopeChange: OutputEmitterRef<FilterScope>`. Day picker (defaults to today) + service quick-select (Lunch/Dinner) / custom from–to; selecting a service pre-fills from/to.
- `FilterStore` (signal-based service) holding the current `FilterScope`, shared by both pages.
- **Artifacts:** `components/filter-bar/filter-bar.component.ts`, `state/filter.store.ts`.

### FE-5 — Polling utility
- `PollingService` or a `pollWhileActive(intervalMs, fn)` helper (rxjs `interval` + `switchMap`, pause when tab hidden via `visibilitychange`).
- Used by both pages (~10–15s).
- **Artifacts:** `services/polling.service.ts`.

### FE-6 — Reservations data service
- `ReservationsService`:
  - `getReservations(scope: FilterScope): Observable<ManagerReservation[]>` → `GET /api/manager/reservations`.
  - `getFreeTables(scope: FilterScope, partySize?: number): Observable<FreeTable[]>` → `GET /api/manager/tables/free`.
  - helper `groupByTable(rows: ManagerReservation[]): TableGroup[]` (sorted by `reserved start`, empty tables included).
- **Artifacts:** `services/reservations.service.ts`.

### FE-7 — Reservations page (group-by-table view)
- `ReservationsPageComponent` — reads `FilterStore`, calls `ReservationsService`, renders `TableGroupComponent` list; polling refresh.
- `TableGroupComponent` (input `group: TableGroup`) — header `Table N · {capacity} seats · {area}`, renders time-sorted `ReservationCardComponent`s (empty state when none).
- `ReservationCardComponent` (input `reservation: ReservationDetail`) — time window, name, partySize, phone, area, `StatusBadgeComponent`, 4-digit code.
- **Artifacts:** `pages/reservations/reservations-page.component.ts`, `components/table-group/table-group.component.ts`, `components/reservation-card/reservation-card.component.ts`.

### FE-8 — "Show free tables" + walk-in finder
- `FreeTablesPanelComponent` — toggle "Show free tables"; when on, calls `getFreeTables(scope)` and shows tables + free gaps.
- `WalkInFinderComponent` — input party size (+ "now"/time), calls `getFreeTables(scope, partySize)`, shows matching free tables.
- **Artifacts:** `components/free-tables-panel/free-tables-panel.component.ts`, `components/walk-in-finder/walk-in-finder.component.ts`.

### FE-9 — Orders data service
- `OrdersService`:
  - `getOrders(scope: FilterScope, statuses: OrderStatus[] | 'ACTIVE'): Observable<ManagerOrder[]>` → `GET /api/manager/orders` (joins statuses into the `status` query param, passes `ACTIVE` through).
  - `updateStatus(id: number, status: OrderStatus): Observable<{ id: number; status: OrderStatus }>` → `PATCH /api/manager/orders/{id}/status`.
- **Artifacts:** `services/orders.service.ts`.

### FE-10 — Orders page (list, filters, status change)
- `OrdersPageComponent` — `FilterStore` + an `OrderStatusFilterComponent`; polling refresh; FIFO sort.
- `OrderStatusFilterComponent` — "Active" quick toggle (→ `'ACTIVE'`) + multi-select of `OrderStatus`; output `statusesChange`.
- `OrderCardComponent` (input `order: ManagerOrder`) — table number, placedAt, lines, totals (gross + VAT contained), notes, reservation ref, `StatusBadgeComponent`, and an `OrderStatusControlComponent`.
- `OrderStatusControlComponent` (input `order`, output `advance: OrderStatus`) — renders **only valid next states** (mirrors BE `allowedNext`), calls `OrdersService.updateStatus`, optimistic update + rollback on error (409).
- **Artifacts:** `pages/orders/orders-page.component.ts`, `components/order-status-filter/order-status-filter.component.ts`, `components/order-card/order-card.component.ts`, `components/order-status-control/order-status-control.component.ts`.

### FE-11 — Shared UI
- `StatusBadgeComponent` (input `status: OrderStatus | ReservationStatus`) — coloured badge.
- A small `orderStatusTransitions` map (FE mirror of BE rules) in `models/order.model.ts` so the UI only offers legal transitions.
- **Artifacts:** `components/status-badge/status-badge.component.ts`, `models/order.model.ts` (add `orderStatusTransitions`).

### FE-12 — Tests
- `groupByTable` (sorting + empty tables), `OrderStatusFilter` join/`ACTIVE`, `OrderStatusControlComponent` shows only legal transitions, `authGuard` redirects when unauthenticated.
- **Artifacts:** `*.spec.ts` for the above.

---

## Endpoint ↔ task map
| Endpoint | BE task | FE task |
|---|---|---|
| `POST /api/manager/auth/login` | BE-3 | FE-3 |
| `GET /api/manager/reservations` | BE-5 | FE-6, FE-7 |
| `GET /api/manager/tables/free` | BE-6 | FE-6, FE-8 |
| `GET /api/manager/orders` | BE-7 | FE-9, FE-10 |
| `PATCH /api/manager/orders/{id}/status` | BE-8 | FE-9, FE-10 |
