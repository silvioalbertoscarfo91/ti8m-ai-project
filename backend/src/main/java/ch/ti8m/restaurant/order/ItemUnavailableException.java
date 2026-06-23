package ch.ti8m.restaurant.order;

/** Thrown when an order references a dish that is missing or no longer available. */
public class ItemUnavailableException extends RuntimeException {

    public ItemUnavailableException(String message) {
        super(message);
    }
}
