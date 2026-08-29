package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Raised when an order status change violates {@link OrderStatus#allowedNext()}. Maps to HTTP 409. */
public class IllegalStatusTransitionException extends CodedException {

    public IllegalStatusTransitionException(OrderStatus from, OrderStatus to) {
        super(HttpStatus.CONFLICT, "ILLEGAL_STATUS_TRANSITION", "Cannot transition order from " + from + " to " + to);
    }
}
