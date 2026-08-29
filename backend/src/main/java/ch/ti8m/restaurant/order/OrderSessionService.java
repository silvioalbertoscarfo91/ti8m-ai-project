package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.reservation.AvailabilityEngine;
import ch.ti8m.restaurant.reservation.Reservation;
import ch.ti8m.restaurant.reservation.ReservationRepository;
import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;

/**
 * Validates a (table, code) pair against the active reservation and opens an ordering session.
 * The session reference is the reservation's {@code publicId}. Active window =
 * {@code [reserved_at - 15 min, reserved_until]}.
 */
@Service
public class OrderSessionService {

    /** How early before the slot start a guest may open the session. */
    static final Duration LEAD = Duration.ofMinutes(15);

    private final RestaurantTableRepository tableRepository;
    private final ReservationRepository reservationRepository;
    private final SessionRateLimiter rateLimiter;
    private final Clock clock;

    public OrderSessionService(
            RestaurantTableRepository tableRepository,
            ReservationRepository reservationRepository,
            SessionRateLimiter rateLimiter,
            Clock clock) {
        this.tableRepository = tableRepository;
        this.reservationRepository = reservationRepository;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
    }

    public OrderSessionDto openSession(OpenSessionRequest request) {
        long tableKey = request.tableId();
        if (rateLimiter.isBlocked(tableKey)) {
            throw new RateLimitedException("Too many attempts for this table. Try again later.");
        }

        // tableId in the request is the printed table number.
        Optional<RestaurantTable> table = tableRepository.findByNumber((int) tableKey);
        List<Reservation> confirmed = table
                .map(t -> reservationRepository.findByTable_IdAndStatus(t.getId(), "CONFIRMED"))
                .orElseGet(List::of);

        if (confirmed.isEmpty()) {
            rateLimiter.recordFailure(tableKey);
            throw new NoActiveReservationException("No active reservation for table " + tableKey);
        }

        List<Reservation> codeMatches =
                confirmed.stream().filter(r -> request.code().equals(r.getCode())).toList();
        if (codeMatches.isEmpty()) {
            rateLimiter.recordFailure(tableKey);
            throw new InvalidCodeException("The code does not match the reservation for this table.");
        }

        Instant now = clock.instant();
        Reservation active = codeMatches.stream().filter(r -> inWindow(r, now)).findFirst().orElse(null);
        if (active == null) {
            rateLimiter.recordFailure(tableKey);
            throw new ReservationExpiredException("This reservation is not active right now.");
        }

        rateLimiter.reset(tableKey);
        return new OrderSessionDto(
                active.getPublicId().toString(), table.get().getNumber(), validUntil(active));
    }

    static boolean inWindow(Reservation reservation, Instant now) {
        Instant start = reservation.getReservedAt().minus(LEAD);
        Instant end = endOf(reservation);
        return !now.isBefore(start) && !now.isAfter(end);
    }

    private static Instant endOf(Reservation reservation) {
        return reservation.getReservedAt().plusSeconds(reservation.getDurationMinutes() * 60L);
    }

    private static java.time.OffsetDateTime validUntil(Reservation reservation) {
        return endOf(reservation).atZone(AvailabilityEngine.ZONE).toOffsetDateTime();
    }
}
