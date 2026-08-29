package ch.ti8m.restaurant.reservation;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    Optional<Reservation> findByPublicId(UUID publicId);

    List<Reservation> findByTable_IdAndStatus(Long tableId, String status);

    /**
     * Reservations whose [reserved_at, reserved_until) interval overlaps the [from, to) window,
     * restricted to the given statuses. Overlap test is half-open: start &lt; to AND end &gt; from.
     * Uses the DB-maintained {@code reserved_until} column, hence a native query.
     */
    @Query(
            value =
                    """
                    select * from reservation r
                    where r.status in (:statuses)
                      and r.reserved_at < :to
                      and r.reserved_until > :from
                    order by r.reserved_at asc
                    """,
            nativeQuery = true)
    List<Reservation> findInWindow(
            @Param("from") Instant from,
            @Param("to") Instant to,
            @Param("statuses") List<String> statuses);
}
