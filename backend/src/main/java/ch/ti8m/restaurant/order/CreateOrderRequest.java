package ch.ti8m.restaurant.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Order request. Any client-supplied total is intentionally absent — the BE recomputes it.
 * Empty {@code items} is allowed through validation so the service can return the dedicated
 * EMPTY_ORDER code.
 */
public record CreateOrderRequest(
        @NotNull Long tableId,
        String reservationPublicId,
        @Min(1) int partySize,
        @Valid @Size(max = 50) List<OrderItemRequest> items,
        @Size(max = 500) String notes) {

    public record OrderItemRequest(@NotNull Long dishId, @Min(1) @Max(20) int quantity) {}
}
