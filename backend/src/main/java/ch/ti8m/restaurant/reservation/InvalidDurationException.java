package ch.ti8m.restaurant.reservation;

/** Thrown when the requested turn-time is not allowed for the chosen service period. */
public class InvalidDurationException extends RuntimeException {

    public InvalidDurationException(String message) {
        super(message);
    }
}
