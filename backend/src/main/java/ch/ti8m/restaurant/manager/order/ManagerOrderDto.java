package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.order.OrderStatus;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.OffsetDateTime;
import java.util.List;

public record ManagerOrderDto(
        Long id,
        int tableNumber,
        OffsetDateTime placedAt,
        OrderStatus status,
        List<ManagerOrderLineDto> lines,
        long totalCents,
        long netCents,
        long vatCents,
        @JsonInclude(JsonInclude.Include.NON_NULL) String notes,
        @JsonInclude(JsonInclude.Include.NON_NULL) OrderReservationRefDto reservation) {
}
