package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.order.OrderStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

public record OrderFilter(LocalDate date, LocalTime from, LocalTime to, Set<OrderStatus> statuses) {

    public LocalTime fromOrStart() {
        return from != null ? from : LocalTime.MIN;
    }

    public LocalTime toOrEnd() {
        return to != null ? to : LocalTime.MAX;
    }
}
