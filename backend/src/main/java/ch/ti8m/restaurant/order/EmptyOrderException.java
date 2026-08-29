package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Thrown when an order is submitted with no items. */
public class EmptyOrderException extends CodedException {

    public EmptyOrderException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "EMPTY_ORDER", message);
    }
}
