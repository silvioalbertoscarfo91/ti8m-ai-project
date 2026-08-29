package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.common.NotFoundException;
import ch.ti8m.restaurant.order.FoodOrder;
import ch.ti8m.restaurant.order.IllegalStatusTransitionException;
import ch.ti8m.restaurant.order.OrderRepository;
import ch.ti8m.restaurant.order.OrderStatus;
import ch.ti8m.restaurant.order.OrderStatusHistory;
import ch.ti8m.restaurant.order.OrderStatusHistoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Applies a guarded order status transition and records it in the history table. */
@Service
public class OrderStatusService {

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;

    public OrderStatusService(
            OrderRepository orderRepository, OrderStatusHistoryRepository historyRepository) {
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public OrderStatusDto changeStatus(Long id, OrderStatus target, String changedBy) {
        FoodOrder order = orderRepository
                .findById(id)
                .orElseThrow(() -> new NotFoundException("Order " + id + " not found"));

        OrderStatus current = order.getStatus();
        if (!current.allowedNext().contains(target)) {
            throw new IllegalStatusTransitionException(current, target);
        }

        order.setStatus(target);
        orderRepository.save(order);

        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setFromStatus(current);
        history.setToStatus(target);
        history.setChangedBy(changedBy);
        historyRepository.save(history);

        return new OrderStatusDto(order.getId(), order.getStatus());
    }
}
