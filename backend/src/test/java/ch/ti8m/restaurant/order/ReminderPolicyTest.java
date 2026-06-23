package ch.ti8m.restaurant.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class ReminderPolicyTest {

    private final ReminderPolicy policy = new ReminderPolicy();
    private final Instant now = Instant.parse("2027-05-22T19:00:00Z");

    @Test
    void remindsWithinLast15Minutes() {
        // Reservation ends in 10 min -> we are inside the last-15-min window.
        assertThat(policy.shouldRemind(now.plusSeconds(600), now)).isTrue();
    }

    @Test
    void remindsExactlyAtWindowStart() {
        // Reservation ends in exactly 15 min.
        assertThat(policy.shouldRemind(now.plusSeconds(15 * 60), now)).isTrue();
    }

    @Test
    void doesNotRemindBeforeWindow() {
        // Reservation ends in 20 min -> still 5 min before the window opens.
        assertThat(policy.shouldRemind(now.plusSeconds(20 * 60), now)).isFalse();
    }

    @Test
    void remindsAfterReservationEnd() {
        assertThat(policy.shouldRemind(now.minusSeconds(300), now)).isTrue();
    }
}
