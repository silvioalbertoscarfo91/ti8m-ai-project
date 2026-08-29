package ch.ti8m.restaurant.manager.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ch.ti8m.restaurant.order.FoodOrder;
import ch.ti8m.restaurant.order.IllegalStatusTransitionException;
import ch.ti8m.restaurant.order.OrderRepository;
import ch.ti8m.restaurant.order.OrderStatus;
import ch.ti8m.restaurant.order.OrderStatusHistory;
import ch.ti8m.restaurant.order.OrderStatusHistoryRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class OrderStatusServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderStatusHistoryRepository historyRepository;

    private OrderStatusService service;

    @BeforeEach
    void setUp() {
        service = new OrderStatusService(orderRepository, historyRepository);
    }

    private FoodOrder orderWith(OrderStatus status) {
        FoodOrder order = new FoodOrder();
        order.setId(7L);
        order.setStatus(status);
        return order;
    }

    @Test
    void legalTransitionPersistsAndRecordsHistory() {
        FoodOrder order = orderWith(OrderStatus.ORDERED);
        when(orderRepository.findById(7L)).thenReturn(Optional.of(order));

        OrderStatusDto dto = service.changeStatus(7L, OrderStatus.PREPARING, "alice");

        assertThat(dto.status()).isEqualTo(OrderStatus.PREPARING);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PREPARING);
        verify(orderRepository).save(order);

        ArgumentCaptor<OrderStatusHistory> captor = ArgumentCaptor.forClass(OrderStatusHistory.class);
        verify(historyRepository).save(captor.capture());
        OrderStatusHistory history = captor.getValue();
        assertThat(history.getFromStatus()).isEqualTo(OrderStatus.ORDERED);
        assertThat(history.getToStatus()).isEqualTo(OrderStatus.PREPARING);
        assertThat(history.getChangedBy()).isEqualTo("alice");
    }

    @Test
    void illegalTransitionThrowsAndDoesNotPersist() {
        FoodOrder order = orderWith(OrderStatus.DELIVERED);
        when(orderRepository.findById(7L)).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.changeStatus(7L, OrderStatus.PREPARING, "alice"))
                .isInstanceOf(IllegalStatusTransitionException.class);

        assertThat(order.getStatus()).isEqualTo(OrderStatus.DELIVERED);
        verify(orderRepository, never()).save(any());
        verify(historyRepository, never()).save(any());
    }

    @Test
    void cannotSkipFromOrderedToDelivered() {
        FoodOrder order = orderWith(OrderStatus.ORDERED);
        when(orderRepository.findById(7L)).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.changeStatus(7L, OrderStatus.DELIVERED, "bob"))
                .isInstanceOf(IllegalStatusTransitionException.class);
    }
}
