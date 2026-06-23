package ch.ti8m.restaurant.reservation;

import java.time.Instant;

/** An occupied time window on a specific table (a CONFIRMED reservation). */
public record ReservationWindow(long tableId, Instant start, Instant end) {

    /** True if this window overlaps the half-open interval [slotStart, slotEnd). */
    public boolean overlaps(Instant slotStart, Instant slotEnd) {
        return start.isBefore(slotEnd) && slotStart.isBefore(end);
    }
}
