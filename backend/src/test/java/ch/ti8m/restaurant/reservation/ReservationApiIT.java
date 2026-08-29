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
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ReservationApiIT extends AbstractPostgresIT {

    private static final ZoneId ZONE = ZoneId.of("Europe/Zurich");

    @Autowired
    private Environment environment;

    @Autowired
    private JdbcTemplate jdbc;

    private RestClient client() {
        return RestClient.create("http://localhost:" + environment.getProperty("local.server.port"));
    }

    private Map<String, Object> request(int partySize, OffsetDateTime slotStart, int durationMinutes) {
        Map<String, Object> body = new HashMap<>();
        body.put("firstName", "Mario");
        body.put("lastName", "Rossi");
        body.put("email", "mario@example.com");
        body.put("phoneCountryCode", "+41");
        body.put("phoneNumber", "791234567");
        body.put("partySize", partySize);
        body.put("service", "DINNER");
        body.put("slotStart", slotStart.toString());
        body.put("durationMinutes", durationMinutes);
        return body;
    }

    private static OffsetDateTime slot(LocalDate date, int hour, int minute) {
        return date.atTime(LocalTime.of(hour, minute)).atZone(ZONE).toOffsetDateTime();
    }

    @Test
    void createsReservationWithSmallestFitTable() {
        OffsetDateTime slotStart = slot(LocalDate.now(ZONE).plusDays(4), 19, 0);
        ReservationDto dto = client()
                .post()
                .uri("/api/reservations")
                .body(request(2, slotStart, 90))
                .retrieve()
                .body(ReservationDto.class);

        assertThat(dto).isNotNull();
        assertThat(dto.publicId()).isNotBlank();
        assertThat(dto.status()).isEqualTo("CONFIRMED");
        // Party of 2 -> smallest-capacity table is a 2-seater; tie-break gives the lowest number (1).
        assertThat(dto.tableNumber()).isEqualTo(1);

        // AC4: fetch by public id returns the same reservation.
        ReservationDto fetched = client()
                .get()
                .uri("/api/reservations/" + dto.publicId())
                .retrieve()
                .body(ReservationDto.class);
        assertThat(fetched.publicId()).isEqualTo(dto.publicId());
        assertThat(fetched.tableNumber()).isEqualTo(1);

        // AC4: the numeric primary key is not accepted as the public lookup key.
        HttpClientErrorException byPk = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client()
                        .get()
                        .uri("/api/reservations/" + dto.reservationId())
                        .retrieve()
                        .body(String.class));
        assertThat(byPk).isNotNull();
        assertThat(byPk.getStatusCode().is4xxClientError()).isTrue();
    }

    @Test
    void issuesAFourDigitCodeThatRoundTripsThroughPostAndGet() {
        OffsetDateTime slotStart = slot(LocalDate.now(ZONE).plusDays(9), 19, 0);
        ReservationDto created = client()
                .post()
                .uri("/api/reservations")
                .body(request(2, slotStart, 90))
                .retrieve()
                .body(ReservationDto.class);

        assertThat(created.code()).matches("^[0-9]{4}$");

        ReservationDto fetched = client()
                .get()
                .uri("/api/reservations/" + created.publicId())
                .retrieve()
                .body(ReservationDto.class);
        assertThat(fetched.code()).isEqualTo(created.code());
    }

    @Test
    void icsDownloadHasCalendarWithCorrectStart() {
        OffsetDateTime slotStart = slot(LocalDate.now(ZONE).plusDays(7), 19, 0);
        ReservationDto dto = client()
                .post()
                .uri("/api/reservations")
                .body(request(2, slotStart, 90))
                .retrieve()
                .body(ReservationDto.class);

        var response = client()
                .get()
                .uri("/api/reservations/" + dto.publicId() + "/calendar.ics")
                .retrieve()
                .toEntity(String.class);

        assertThat(response.getHeaders().getContentType().toString()).contains("text/calendar");
        String body = response.getBody();
        assertThat(body).contains("BEGIN:VCALENDAR").contains("BEGIN:VEVENT").contains("END:VCALENDAR");

        String expectedStart = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")
                .withZone(ZoneOffset.UTC)
                .format(slotStart.toInstant());
        assertThat(body).contains("DTSTART:" + expectedStart);
    }

    @Test
    void partyOfTenIsRejected() {
        OffsetDateTime slotStart = slot(LocalDate.now(ZONE).plusDays(4), 20, 0);
        HttpClientErrorException ex = postExpectingError(request(10, slotStart, 90));
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("PARTY_TOO_LARGE");
    }

    @Test
    void invalidEmailIsRejected() {
        OffsetDateTime slotStart = slot(LocalDate.now(ZONE).plusDays(4), 20, 30);
        Map<String, Object> body = request(2, slotStart, 90);
        body.put("email", "not-an-email");
        HttpClientErrorException ex = postExpectingError(body);
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("VALIDATION_ERROR");
    }

    @Test
    void fullSlotIsRejected() {
        LocalDate date = LocalDate.now(ZONE).plusDays(5);
        Instant at = date.atTime(LocalTime.of(19, 0)).atZone(ZONE).toInstant();
        // Party of 9 fits only the two capacity-9 tables (11, 12); occupy both.
        reserve(11, at, 90);
        reserve(12, at, 90);

        HttpClientErrorException ex = postExpectingError(request(9, slot(date, 19, 0), 90));
        assertThat(ex.getStatusCode().value()).isEqualTo(422);
        assertThat(ex.getResponseBodyAsString()).contains("SLOT_FULL");
    }

    @Test
    void concurrentBookingsForLastTableLeaveExactlyOneWinner() throws Exception {
        LocalDate date = LocalDate.now(ZONE).plusDays(6);
        Instant at = date.atTime(LocalTime.of(19, 0)).atZone(ZONE).toInstant();
        // Occupy one of the two capacity-9 tables, leaving exactly one for a party of 9.
        reserve(11, at, 90);

        OffsetDateTime slotStart = slot(date, 19, 0);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger success = new AtomicInteger();
        AtomicInteger failure = new AtomicInteger();

        Runnable booking = () -> {
            try {
                start.await();
                client()
                        .post()
                        .uri("/api/reservations")
                        .body(request(9, slotStart, 90))
                        .retrieve()
                        .body(ReservationDto.class);
                success.incrementAndGet();
            } catch (Exception e) {
                failure.incrementAndGet();
            }
        };
        pool.submit(booking);
        pool.submit(booking);
        start.countDown();
        pool.shutdown();
        assertThat(pool.awaitTermination(30, java.util.concurrent.TimeUnit.SECONDS)).isTrue();

        assertThat(success.get()).isEqualTo(1);
        assertThat(failure.get()).isEqualTo(1);
    }

    private HttpClientErrorException postExpectingError(Map<String, Object> body) {
        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client().post().uri("/api/reservations").body(body).retrieve().body(String.class));
        assertThat(ex).isNotNull();
        return ex;
    }

    private void reserve(int tableNumber, Instant reservedAt, int durationMinutes) {
        Long tableId =
                jdbc.queryForObject("SELECT id FROM restaurant_table WHERE number = ?", Long.class, tableNumber);
        jdbc.update(
                """
                INSERT INTO reservation
                    (public_id, first_name, last_name, email, phone_country_code, phone_number,
                     party_size, table_id, service_period, reserved_at, duration_minutes, status)
                VALUES (?, 'Pre', 'Booked', 'p@example.com', '+41', '790000000', 9, ?, 'DINNER', ?, ?, 'CONFIRMED')
                """,
                UUID.randomUUID(),
                tableId,
                Timestamp.from(reservedAt),
                durationMinutes);
    }
}
