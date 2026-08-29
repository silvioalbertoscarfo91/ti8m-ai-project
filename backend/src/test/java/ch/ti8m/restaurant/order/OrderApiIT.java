package ch.ti8m.restaurant.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import ch.ti8m.restaurant.AbstractPostgresIT;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class OrderApiIT extends AbstractPostgresIT {

    @Autowired
    private Environment environment;

    @Autowired
    private JdbcTemplate jdbc;

    private RestClient client() {
        return RestClient.create("http://localhost:" + environment.getProperty("local.server.port"));
    }

    private long dishId(String name) {
        return jdbc.queryForObject("SELECT id FROM dish WHERE name = ?", Long.class, name);
    }

    private Map<String, Object> item(long dishId, int quantity) {
        return Map.of("dishId", dishId, "quantity", quantity);
    }

    private Map<String, Object> orderBody(String reservationPublicId, Object items) {
        Map<String, Object> body = new HashMap<>();
        body.put("reservationPublicId", reservationPublicId);
        body.put("items", items);
        return body;
    }

    private OrderDto place(Map<String, Object> body) {
        return client().post().uri("/api/orders").body(body).retrieve().body(OrderDto.class);
    }

    private HttpClientErrorException placeExpectingError(Map<String, Object> body) {
        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client().post().uri("/api/orders").body(body).retrieve().body(String.class));
        assertThat(ex).isNotNull();
        return ex;
    }

    @Test
    void recomputesTotalDerivesTableAndPartyAndIgnoresTamperedTotal() {
        String pid = activeReservation(1).toString();
        Map<String, Object> body = orderBody(pid, List.of(item(dishId("Tiramisù"), 2)));
        body.put("totalCents", 999_999); // tampered, unknown field -> ignored
        body.put("partySize", 99); // ignored — party size comes from the reservation
        body.put("tableId", 999); // ignored — table comes from the reservation

        OrderDto dto = place(body);

        // 2 x 1100 = 2200 gross; net = round(2200/1.081) = 2035; vat = 165.
        assertThat(dto.totalCents()).isEqualTo(2200);
        assertThat(dto.netCents()).isEqualTo(2035);
        assertThat(dto.vatCents()).isEqualTo(165);
        assertThat(dto.netCents() + dto.vatCents()).isEqualTo(dto.totalCents());
        assertThat(dto.status()).isEqualTo("ORDERED");

        // Party size + table are taken from the reservation (party 2, table number 1), not the request.
        Map<String, Object> stored = jdbc.queryForMap(
                """
                SELECT o.total_cents, o.party_size, t.number AS table_number
                FROM food_order o JOIN restaurant_table t ON t.id = o.table_id
                WHERE o.public_id = ?::uuid
                """,
                dto.publicId());
        assertThat(((Number) stored.get("total_cents")).longValue()).isEqualTo(2200);
        assertThat(((Number) stored.get("party_size")).intValue()).isEqualTo(2);
        assertThat(((Number) stored.get("table_number")).intValue()).isEqualTo(1);
    }

    @Test
    void unavailableItemIsRejected() {
        String pid = activeReservation(2).toString();
        HttpClientErrorException ex =
                placeExpectingError(orderBody(pid, List.of(item(dishId("Branzino al Forno"), 1))));
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("ITEM_UNAVAILABLE");
    }

    @Test
    void emptyOrderIsRejected() {
        String pid = activeReservation(3).toString();
        HttpClientErrorException ex = placeExpectingError(orderBody(pid, List.of()));
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("EMPTY_ORDER");
    }

    @Test
    void duplicateDishIdsAreMerged() {
        String pid = activeReservation(4).toString();
        long tiramisu = dishId("Tiramisù");
        OrderDto dto = place(orderBody(pid, List.of(item(tiramisu, 1), item(tiramisu, 2))));

        assertThat(dto.lines()).hasSize(1);
        assertThat(dto.lines().getFirst().quantity()).isEqualTo(3);
        assertThat(dto.lines().getFirst().lineTotalCents()).isEqualTo(3300);
    }

    @Test
    void orderOutsideLast15MinHasNoReminderAndIsRetrievable() {
        String pid = activeReservation(11).toString(); // reserved now, ends in 90 min -> not in last 15
        OrderDto placed = place(orderBody(pid, List.of(item(dishId("Espresso"), 1))));
        assertThat(placed.reservationReminder()).isNull();

        OrderDto fetched = client()
                .get()
                .uri("/api/orders/" + placed.publicId())
                .retrieve()
                .body(OrderDto.class);
        assertThat(fetched.publicId()).isEqualTo(placed.publicId());
        assertThat(fetched.totalCents()).isEqualTo(placed.totalCents());
    }

    @Test
    void orderWithinLast15MinOfReservationCarriesReminder() {
        // Reservation ending in ~10 minutes -> inside the reminder window (and still active).
        UUID pid = insertReservation(12, Instant.now().minusSeconds(80 * 60), 90);
        OrderDto dto = place(orderBody(pid.toString(), List.of(item(dishId("Espresso"), 1))));
        assertThat(dto.reservationReminder()).isEqualTo("order.reservationReminder");
    }

    @Test
    void orderWithoutReservationIsRejected() {
        Map<String, Object> body = new HashMap<>();
        body.put("items", List.of(item(dishId("Espresso"), 1))); // no reservationPublicId
        HttpClientErrorException ex = placeExpectingError(body);
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("VALIDATION_ERROR");
    }

    @Test
    void unknownReservationIsRejected() {
        HttpClientErrorException ex =
                placeExpectingError(orderBody(UUID.randomUUID().toString(), List.of(item(dishId("Espresso"), 1))));
        assertThat(ex.getStatusCode().value()).isEqualTo(404);
        assertThat(ex.getResponseBodyAsString()).contains("NOT_FOUND");
    }

    @Test
    void expiredReservationIsRejected() {
        // A finished reservation on table 1 (past window; does not overlap the active one).
        UUID pid = insertReservation(1, Instant.now().minusSeconds(300 * 60), 90);
        HttpClientErrorException ex =
                placeExpectingError(orderBody(pid.toString(), List.of(item(dishId("Espresso"), 1))));
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("RESERVATION_EXPIRED");
    }

    /** Active reservation (reserved now, 90 min) on the given table; returns its publicId. */
    private UUID activeReservation(int tableNumber) {
        return insertReservation(tableNumber, Instant.now(), 90);
    }

    private UUID insertReservation(int tableNumber, Instant reservedAt, int durationMinutes) {
        UUID publicId = UUID.randomUUID();
        Long tableId =
                jdbc.queryForObject("SELECT id FROM restaurant_table WHERE number = ?", Long.class, tableNumber);
        jdbc.update(
                """
                INSERT INTO reservation
                    (public_id, first_name, last_name, email, phone_country_code, phone_number,
                     party_size, table_id, service_period, reserved_at, duration_minutes, code, status)
                VALUES (?, 'Seated', 'Guest', 's@example.com', '+41', '791112233', 2, ?, 'DINNER', ?, ?, '0000', 'CONFIRMED')
                """,
                publicId,
                tableId,
                Timestamp.from(reservedAt),
                durationMinutes);
        return publicId;
    }
}
