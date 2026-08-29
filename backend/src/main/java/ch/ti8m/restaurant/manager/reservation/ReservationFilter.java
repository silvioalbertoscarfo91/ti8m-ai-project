package ch.ti8m.restaurant.manager.reservation;

import java.time.LocalDate;
import java.time.LocalTime;

/** Query window for manager reservation/table views. {@code from}/{@code to} default to the whole day. */
public record ReservationFilter(LocalDate date, LocalTime from, LocalTime to) {

    public LocalTime fromOrStart() {
        return from != null ? from : LocalTime.MIN;
    }

    public LocalTime toOrEnd() {
        return to != null ? to : LocalTime.MAX;
    }
}
