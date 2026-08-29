package ch.ti8m.restaurant.manager.order;

import ch.ti8m.restaurant.order.OrderStatus;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;

/** Parses the {@code status} query param into a set of {@link OrderStatus}. */
public final class OrderStatusFilter {

    /** Shortcut meaning the in-progress states. */
    public static final String ACTIVE = "ACTIVE";

    private OrderStatusFilter() {}

    /**
     * Expands a comma-separated status list. {@code ACTIVE} expands to {ORDERED, PREPARING}. A null
     * or blank value matches all statuses.
     */
    public static Set<OrderStatus> parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return EnumSet.allOf(OrderStatus.class);
        }
        Set<OrderStatus> result = EnumSet.noneOf(OrderStatus.class);
        for (String token : raw.split(",")) {
            String value = token.trim();
            if (value.isEmpty()) {
                continue;
            }
            if (ACTIVE.equalsIgnoreCase(value)) {
                result.add(OrderStatus.ORDERED);
                result.add(OrderStatus.PREPARING);
            } else {
                result.add(parseStatus(value));
            }
        }
        return result.isEmpty() ? EnumSet.allOf(OrderStatus.class) : result;
    }

    private static OrderStatus parseStatus(String value) {
        return Arrays.stream(OrderStatus.values())
                .filter(s -> s.name().equalsIgnoreCase(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown order status: " + value));
    }
}
