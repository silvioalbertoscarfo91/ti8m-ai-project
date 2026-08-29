package ch.ti8m.restaurant.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** Body for {@code POST /api/orders/session}. {@code tableId} is the printed table number. */
public record OpenSessionRequest(@NotNull Long tableId, @NotBlank String code) {
}
