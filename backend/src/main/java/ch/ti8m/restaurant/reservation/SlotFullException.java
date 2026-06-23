package ch.ti8m.restaurant.reservation;

/**
 * Thrown when no table can be booked for the requested slot. {@code racing} distinguishes a genuine
 * concurrent-booking conflict (HTTP 409) from a slot that was already full when the request arrived
 * (HTTP 422).
 */
public class SlotFullException extends RuntimeException {

    private final boolean racing;

    public SlotFullException(boolean racing) {
        super("No table available for the requested slot");
        this.racing = racing;
    }

    public boolean isRacing() {
        return racing;
    }
}
