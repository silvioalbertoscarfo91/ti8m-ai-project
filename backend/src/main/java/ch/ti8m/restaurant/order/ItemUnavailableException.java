package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Thrown when an order references a dish that is missing or no longer available. */
public class ItemUnavailableException extends CodedException {

    public ItemUnavailableException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "ITEM_UNAVAILABLE", message);
    }
}
