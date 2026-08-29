package ch.ti8m.restaurant.manager.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ch.ti8m.restaurant.order.OrderStatus;
import java.util.EnumSet;
import org.junit.jupiter.api.Test;

class OrderStatusFilterTest {

    @Test
    void blankAndNullMatchAllStatuses() {
        assertThat(OrderStatusFilter.parse(null)).isEqualTo(EnumSet.allOf(OrderStatus.class));
        assertThat(OrderStatusFilter.parse("")).isEqualTo(EnumSet.allOf(OrderStatus.class));
        assertThat(OrderStatusFilter.parse("   ")).isEqualTo(EnumSet.allOf(OrderStatus.class));
    }

    @Test
    void activeExpandsToOrderedAndPreparing() {
        assertThat(OrderStatusFilter.parse("ACTIVE"))
                .containsExactlyInAnyOrder(OrderStatus.ORDERED, OrderStatus.PREPARING);
        assertThat(OrderStatusFilter.parse("active"))
                .containsExactlyInAnyOrder(OrderStatus.ORDERED, OrderStatus.PREPARING);
    }

    @Test
    void parsesCommaSeparatedList() {
        assertThat(OrderStatusFilter.parse("DELIVERED,CANCELLED"))
                .containsExactlyInAnyOrder(OrderStatus.DELIVERED, OrderStatus.CANCELLED);
    }

    @Test
    void mixesActiveShortcutWithExplicitStatuses() {
        assertThat(OrderStatusFilter.parse("ACTIVE,DELIVERED"))
                .containsExactlyInAnyOrder(
                        OrderStatus.ORDERED, OrderStatus.PREPARING, OrderStatus.DELIVERED);
    }

    @Test
    void unknownStatusThrows() {
        assertThatThrownBy(() -> OrderStatusFilter.parse("BOGUS"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
