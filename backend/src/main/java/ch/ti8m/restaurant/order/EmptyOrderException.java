package ch.ti8m.restaurant.order;

/** Thrown when an order is submitted with no items. */
public class EmptyOrderException extends RuntimeException {

    public EmptyOrderException(String message) {
        super(message);
    }
}
