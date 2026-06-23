package ch.ti8m.restaurant.order;

import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Component;

/**
 * Decides whether an order placed under a reservation should carry the end-of-slot reminder:
 * only within the last 15 minutes of the reservation's window. Pure — no Spring/DB access.
 */
@Component
public class ReminderPolicy {

    /** Translation key the frontend renders when the reminder applies. */
    public static final String REMINDER_KEY = "order.reservationReminder";

    private static final Duration WINDOW = Duration.ofMinutes(15);

    public boolean shouldRemind(Instant reservationEnd, Instant now) {
        return !now.isBefore(reservationEnd.minus(WINDOW));
    }
}
