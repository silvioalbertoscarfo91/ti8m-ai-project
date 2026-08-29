package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.order.OrderStatus;

public record OrderStatusDto(Long id, OrderStatus status) {
}
