package ch.ti8m.restaurant.reservation;

/** Thrown when a party of 10 or more tries to book online (they must phone the restaurant). */
public class PartyTooLargeException extends RuntimeException {

    public PartyTooLargeException(String message) {
        super(message);
    }
}
