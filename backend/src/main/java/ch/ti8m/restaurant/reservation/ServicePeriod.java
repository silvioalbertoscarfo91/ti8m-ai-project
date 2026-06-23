package ch.ti8m.restaurant.reservation;

import java.time.LocalTime;
import java.util.Set;

/**
 * A service period with its opening window, slot granularity and the turn-time durations a guest
 * may choose. All times are wall-clock times in the restaurant's business zone.
 */
public enum ServicePeriod {
    LUNCH(LocalTime.of(11, 30), LocalTime.of(14, 0), 15, Set.of(30, 45, 60)),
    DINNER(LocalTime.of(18, 0), LocalTime.of(23, 0), 30, Set.of(60, 90));

    private final LocalTime start;
    private final LocalTime end;
    private final int granularityMinutes;
    private final Set<Integer> allowedDurations;

    ServicePeriod(LocalTime start, LocalTime end, int granularityMinutes, Set<Integer> allowedDurations) {
        this.start = start;
        this.end = end;
        this.granularityMinutes = granularityMinutes;
        this.allowedDurations = allowedDurations;
    }

    public LocalTime start() {
        return start;
    }

    public LocalTime end() {
        return end;
    }

    public int granularityMinutes() {
        return granularityMinutes;
    }

    public Set<Integer> allowedDurations() {
        return allowedDurations;
    }

    public boolean allows(int durationMinutes) {
        return allowedDurations.contains(durationMinutes);
    }
}
