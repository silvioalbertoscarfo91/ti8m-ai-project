package ch.ti8m.restaurant.common;

/** Thrown when a resource looked up by its public handle does not exist. */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
