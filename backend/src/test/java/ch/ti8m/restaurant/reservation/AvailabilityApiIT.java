package ch.ti8m.restaurant.reservation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import ch.ti8m.restaurant.AbstractPostgresIT;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AvailabilityApiIT extends AbstractPostgresIT {

    private static final ZoneId ZONE = ZoneId.of("Europe/Zurich");

    @Autowired
    private Environment environment;

    @Autowired
    private JdbcTemplate jdbc;

    private RestClient client() {
        return RestClient.create("http://localhost:" + environment.getProperty("local.server.port"));
    }

    @Test
    void emptyDayOffersAllFittingTables() {
        LocalDate date = LocalDate.now(ZONE).plusDays(2);

        // Raw JSON must carry the business-zone offset, not a UTC 'Z'.
        String rawJson = client()
                .get()
                .uri(uri -> uri.path("/api/reservations/availability")
                        .queryParam("date", date)
                        .queryParam("service", "DINNER")
                        .queryParam("partySize", 4)
                        .queryParam("durationMinutes", 90)
                        .build())
                .retrieve()
                .body(String.class);
        assertThat(rawJson).contains(offset(date, 19, 0).getOffset().getId()); // "+02:00" in summer

        AvailabilitySlotDto[] slots = client()
                .get()
                .uri(uri -> uri.path("/api/reservations/availability")
                        .queryParam("date", date)
                        .queryParam("service", "DINNER")
                        .queryParam("partySize", 4)
                        .queryParam("durationMinutes", 90)
                        .build())
                .retrieve()
                .body(AvailabilitySlotDto[].class);

        assertThat(slots).isNotEmpty();
        // Seed has 9 tables with capacity >= 4 (numbers 4..12); none reserved on this date.
        assertThat(slots).allSatisfy(s -> assertThat(s.availableTables()).isEqualTo(9));
        assertThat(slots).anyMatch(s -> s.slotStart().toInstant().equals(instant(date, 19, 0)));
    }

    @Test
    void invalidDurationReturns422WithCode() {
        LocalDate date = LocalDate.now(ZONE).plusDays(2);
        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client()
                        .get()
                        .uri(uri -> uri.path("/api/reservations/availability")
                                .queryParam("date", date)
                                .queryParam("service", "DINNER")
                                .queryParam("partySize", 4)
                                .queryParam("durationMinutes", 45)
                                .build())
                        .retrieve()
                        .body(String.class));

        assertThat(ex).isNotNull();
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("INVALID_DURATION");
    }

    @Test
    void slotWithAllFittingTablesReservedIsExcluded() {
        LocalDate date = LocalDate.now(ZONE).plusDays(3);
        // Party of 9 fits only the two capacity-9 tables (numbers 11 and 12). Reserve both at 19:00.
        Instant reservedAt = date.atTime(LocalTime.of(19, 0)).atZone(ZONE).toInstant();
        reserve(11, reservedAt, 90, 9);
        reserve(12, reservedAt, 90, 9);

        AvailabilitySlotDto[] slots = client()
                .get()
                .uri(uri -> uri.path("/api/reservations/availability")
                        .queryParam("date", date)
                        .queryParam("service", "DINNER")
                        .queryParam("partySize", 9)
                        .queryParam("durationMinutes", 90)
                        .build())
                .retrieve()
                .body(AvailabilitySlotDto[].class);

        // 19:00 overlaps both reservations -> excluded. 21:30 (after 20:30) is free -> present.
        assertThat(slots).noneMatch(s -> s.slotStart().toInstant().equals(instant(date, 19, 0)));
        assertThat(Arrays.stream(slots)
                        .filter(s -> s.slotStart().toInstant().equals(instant(date, 21, 30)))
                        .findAny())
                .hasValueSatisfying(s -> assertThat(s.availableTables()).isGreaterThanOrEqualTo(1));
    }

    private static OffsetDateTime offset(LocalDate date, int hour, int minute) {
        return date.atTime(LocalTime.of(hour, minute)).atZone(ZONE).toOffsetDateTime();
    }

    private static Instant instant(LocalDate date, int hour, int minute) {
        return date.atTime(LocalTime.of(hour, minute)).atZone(ZONE).toInstant();
    }

    private void reserve(int tableNumber, Instant reservedAt, int durationMinutes, int partySize) {
        Long tableId =
                jdbc.queryForObject("SELECT id FROM restaurant_table WHERE number = ?", Long.class, tableNumber);
        jdbc.update(
                """
                INSERT INTO reservation
                    (public_id, first_name, last_name, email, phone_country_code, phone_number,
                     party_size, table_id, service_period, reserved_at, duration_minutes, status)
                VALUES (?, 'Test', 'Guest', 't@example.com', '+41', '791234567', ?, ?, 'DINNER', ?, ?, 'CONFIRMED')
                """,
                UUID.randomUUID(),
                partySize,
                tableId,
                Timestamp.from(reservedAt),
                durationMinutes);
    }
}
