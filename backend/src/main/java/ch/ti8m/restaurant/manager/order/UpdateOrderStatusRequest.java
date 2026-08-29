package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.order.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(@NotNull OrderStatus status) {
}
