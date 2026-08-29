package ch.ti8m.restaurant.order;

import java.util.Set;

/** Lifecycle of a food order. Transitions are guarded by {@link #allowedNext()}. */
public enum OrderStatus {
    ORDERED,
    PREPARING,
    DELIVERED,
    CANCELLED;

    /** Statuses this order may legally move to next. Terminal states return an empty set. */
    public Set<OrderStatus> allowedNext() {
        return switch (this) {
            case ORDERED -> Set.of(PREPARING, CANCELLED);
            case PREPARING -> Set.of(DELIVERED, CANCELLED);
            case DELIVERED, CANCELLED -> Set.of();
        };
    }
}
