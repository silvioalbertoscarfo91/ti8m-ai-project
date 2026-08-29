package ch.ti8m.restaurant.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import ch.ti8m.restaurant.AbstractPostgresIT;
import java.sql.Timestamp;
import java.time.Instant;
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
class SessionApiIT extends AbstractPostgresIT {

    @Autowired
    private Environment environment;

    @Autowired
    private JdbcTemplate jdbc;

    private RestClient client() {
        return RestClient.create("http://localhost:" + environment.getProperty("local.server.port"));
    }

    private OrderSessionDto open(long tableNumber, String code) {
        return client()
                .post()
                .uri("/api/orders/session")
                .body(Map.of("tableId", tableNumber, "code", code))
                .retrieve()
                .body(OrderSessionDto.class);
    }

    private HttpClientErrorException openExpectingError(long tableNumber, String code) {
        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client()
                        .post()
                        .uri("/api/orders/session")
                        .body(Map.of("tableId", tableNumber, "code", code))
                        .retrieve()
                        .body(String.class));
        assertThat(ex).isNotNull();
        return ex;
    }

    /** Inserts a CONFIRMED reservation on the given table number with the given code. */
    private void reserve(int tableNumber, String code, Instant reservedAt, int durationMinutes) {
        Long tableId =
                jdbc.queryForObject("SELECT id FROM restaurant_table WHERE number = ?", Long.class, tableNumber);
        jdbc.update(
                """
                INSERT INTO reservation
                    (public_id, first_name, last_name, email, phone_country_code, phone_number,
                     party_size, table_id, service_period, reserved_at, duration_minutes, code, status)
                VALUES (?, 'Seated', 'Guest', 's@example.com', '+41', '791112233', 2, ?, 'DINNER', ?, ?, ?, 'CONFIRMED')
                """,
                UUID.randomUUID(),
                tableId,
                Timestamp.from(reservedAt),
                durationMinutes,
                code);
    }

    @Test
    void validTableAndCodeOpensSession() {
        reserve(5, "1234", Instant.now(), 90);
        OrderSessionDto session = open(5, "1234");
        assertThat(session.reservationPublicId()).isNotBlank();
        assertThat(session.tableNumber()).isEqualTo(5);
        assertThat(session.validUntil()).isAfter(java.time.OffsetDateTime.now());
    }

    @Test
    void wrongCodeIsRejected() {
        reserve(6, "1111", Instant.now(), 90);
        HttpClientErrorException ex = openExpectingError(6, "9999");
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("INVALID_CODE");
    }

    @Test
    void tableWithNoReservationIsRejected() {
        HttpClientErrorException ex = openExpectingError(7, "1234");
        assertThat(ex.getStatusCode().value()).isEqualTo(404);
        assertThat(ex.getResponseBodyAsString()).contains("NO_ACTIVE_RESERVATION");
    }

    @Test
    void correctCodeOutsideWindowIsExpired() {
        // Reservation finished ~3.5h ago.
        reserve(8, "2222", Instant.now().minusSeconds(300 * 60), 90);
        HttpClientErrorException ex = openExpectingError(8, "2222");
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("RESERVATION_EXPIRED");
    }

    @Test
    void sixthFailedAttemptIsRateLimited() {
        reserve(9, "3333", Instant.now(), 90);
        for (int i = 0; i < 5; i++) {
            assertThat(openExpectingError(9, "0000").getStatusCode().value()).isEqualTo(422);
        }
        assertThat(openExpectingError(9, "0000").getStatusCode().value()).isEqualTo(429);
    }

    @Test
    void revalidatingTheSamePairIsIdempotent() {
        reserve(10, "4444", Instant.now(), 90);
        String first = open(10, "4444").reservationPublicId();
        String second = open(10, "4444").reservationPublicId();
        assertThat(second).isEqualTo(first);
    }
}
