package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.manager.reservation.TimeWindow;
import ch.ti8m.restaurant.order.FoodOrder;
import ch.ti8m.restaurant.order.OrderItem;
import ch.ti8m.restaurant.order.OrderRepository;
import ch.ti8m.restaurant.reservation.AvailabilityEngine;
import ch.ti8m.restaurant.reservation.Reservation;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read model for the manager order list. Default sort is placedAt ascending (FIFO). */
@Service
public class ManagerOrderService {

    private final OrderRepository orderRepository;

    public ManagerOrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<ManagerOrderDto> getOrders(OrderFilter filter) {
        TimeWindow window = TimeWindow.of(filter.date(), filter.fromOrStart(), filter.toOrEnd());
        return orderRepository
                .findInWindowByStatuses(window.from(), window.to(), filter.statuses())
                .stream()
                .map(ManagerOrderService::toDto)
                .toList();
    }

    private static ManagerOrderDto toDto(FoodOrder order) {
        List<ManagerOrderLineDto> lines = order.getItems().stream()
                .map(ManagerOrderService::toLine)
                .toList();
        OffsetDateTime placedAt =
                order.getCreatedAt().atZone(AvailabilityEngine.ZONE).toOffsetDateTime();
        OrderReservationRefDto reservationRef = null;
        Reservation reservation = order.getReservation();
        if (reservation != null) {
            reservationRef = new OrderReservationRefDto(
                    reservation.getFirstName() + " " + reservation.getLastName(),
                    reservation.getCode());
        }
        return new ManagerOrderDto(
                order.getId(),
                order.getTable().getNumber(),
                placedAt,
                order.getStatus(),
                lines,
                order.getTotalCents(),
                order.getNetCents(),
                order.getVatCents(),
                order.getNotes(),
                reservationRef);
    }

    private static ManagerOrderLineDto toLine(OrderItem item) {
        return new ManagerOrderLineDto(
                item.getDish().getName(),
                item.getQuantity(),
                item.getUnitPriceCents(),
                item.getUnitPriceCents() * item.getQuantity());
    }
}
