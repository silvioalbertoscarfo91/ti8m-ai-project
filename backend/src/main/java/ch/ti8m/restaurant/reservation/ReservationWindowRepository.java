package ch.ti8m.restaurant.reservation;

import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Reads CONFIRMED reservation windows directly from the reservation table. Uses JDBC rather than a
 * JPA entity so availability does not depend on the reservation write model (owned by a later task).
 */
@Repository
public class ReservationWindowRepository {

    private final JdbcTemplate jdbc;

    public ReservationWindowRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** CONFIRMED reservations overlapping the half-open instant range [from, to). */
    public List<ReservationWindow> findConfirmedOverlapping(Instant from, Instant to) {
        return jdbc.query(
                """
                SELECT table_id, reserved_at, reserved_until
                FROM reservation
                WHERE status = 'CONFIRMED'
                  AND reserved_until > ?
                  AND reserved_at < ?
                """,
                (rs, rowNum) -> new ReservationWindow(
                        rs.getLong("table_id"),
                        rs.getTimestamp("reserved_at").toInstant(),
                        rs.getTimestamp("reserved_until").toInstant()),
                java.sql.Timestamp.from(from),
                java.sql.Timestamp.from(to));
    }
}
