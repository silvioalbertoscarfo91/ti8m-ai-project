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

    private long tableId(int number) {
        return jdbc.queryForObject("SELECT id FROM restaurant_table WHERE number = ?", Long.class, number);
    }

    private Map<String, Object> item(long dishId, int quantity) {
        return Map.of("dishId", dishId, "quantity", quantity);
    }

    @Test
    void recomputesTotalAndIgnoresTamperedClientTotal() {
        Map<String, Object> body = new HashMap<>();
        body.put("tableId", tableId(1));
        body.put("partySize", 2);
        body.put("items", List.of(item(dishId("Tiramisù"), 2)));
        body.put("totalCents", 999_999); // tampered, unknown field -> ignored

        OrderDto dto = client().post().uri("/api/orders").body(body).retrieve().body(OrderDto.class);

        // 2 x 1100 = 2200 gross; net = round(2200/1.081) = 2035; vat = 165.
        assertThat(dto.totalCents()).isEqualTo(2200);
        assertThat(dto.netCents()).isEqualTo(2035);
        assertThat(dto.vatCents()).isEqualTo(165);
        assertThat(dto.netCents() + dto.vatCents()).isEqualTo(dto.totalCents());
        assertThat(dto.invoicePreview().totalCents()).isEqualTo(2200);
        assertThat(dto.status()).isEqualTo("PLACED");

        // Persisted total matches to the cent.
        Long stored = jdbc.queryForObject(
                "SELECT total_cents FROM food_order WHERE public_id = ?::uuid", Long.class, dto.publicId());
        assertThat(stored).isEqualTo(2200);
    }

    @Test
    void unavailableItemIsRejected() {
        Map<String, Object> body = new HashMap<>();
        body.put("tableId", tableId(1));
        body.put("partySize", 2);
        body.put("items", List.of(item(dishId("Branzino al Forno"), 1))); // seeded available = false

        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client().post().uri("/api/orders").body(body).retrieve().body(String.class));
        assertThat(ex).isNotNull();
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("ITEM_UNAVAILABLE");
    }

    @Test
    void emptyOrderIsRejected() {
        Map<String, Object> body = new HashMap<>();
        body.put("tableId", tableId(1));
        body.put("partySize", 2);
        body.put("items", List.of());

        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client().post().uri("/api/orders").body(body).retrieve().body(String.class));
        assertThat(ex).isNotNull();
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("EMPTY_ORDER");
    }

    @Test
    void duplicateDishIdsAreMerged() {
        long tiramisu = dishId("Tiramisù");
        Map<String, Object> body = new HashMap<>();
        body.put("tableId", tableId(1));
        body.put("partySize", 2);
        body.put("items", List.of(item(tiramisu, 1), item(tiramisu, 2)));

        OrderDto dto = client().post().uri("/api/orders").body(body).retrieve().body(OrderDto.class);

        assertThat(dto.lines()).hasSize(1);
        assertThat(dto.lines().getFirst().quantity()).isEqualTo(3);
        assertThat(dto.lines().getFirst().lineTotalCents()).isEqualTo(3300);
    }

    @Test
    void walkInOrderHasNoReminderAndIsRetrievable() {
        Map<String, Object> body = new HashMap<>();
        body.put("tableId", tableId(1));
        body.put("partySize", 2);
        body.put("items", List.of(item(dishId("Espresso"), 1)));

        OrderDto placed = client().post().uri("/api/orders").body(body).retrieve().body(OrderDto.class);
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
        // Reservation ending in ~10 minutes -> inside the reminder window.
        Instant reservedAt = Instant.now().minusSeconds(80 * 60);
        UUID reservationPublicId = insertReservation(5, reservedAt, 90);

        Map<String, Object> body = new HashMap<>();
        body.put("tableId", tableId(5));
        body.put("reservationPublicId", reservationPublicId.toString());
        body.put("partySize", 2);
        body.put("items", List.of(item(dishId("Espresso"), 1)));

        OrderDto dto = client().post().uri("/api/orders").body(body).retrieve().body(OrderDto.class);
        assertThat(dto.reservationReminder()).isEqualTo("order.reservationReminder");
    }

    private UUID insertReservation(int tableNumber, Instant reservedAt, int durationMinutes) {
        UUID publicId = UUID.randomUUID();
        Long tableId = tableId(tableNumber);
        jdbc.update(
                """
                INSERT INTO reservation
                    (public_id, first_name, last_name, email, phone_country_code, phone_number,
                     party_size, table_id, service_period, reserved_at, duration_minutes, status)
                VALUES (?, 'Seated', 'Guest', 's@example.com', '+41', '791112233', 2, ?, 'DINNER', ?, ?, 'CONFIRMED')
                """,
                publicId,
                tableId,
                Timestamp.from(reservedAt),
                durationMinutes);
        return publicId;
    }
}
