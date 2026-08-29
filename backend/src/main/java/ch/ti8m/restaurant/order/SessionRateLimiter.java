package ch.ti8m.restaurant.order;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * In-memory per-table rate limiter for ordering-session validation: at most 5 failed attempts per
 * 10-minute sliding window; a successful validation resets the table's counter. Single-instance only
 * (state is in-process and resets on restart) — revisit with a shared store if the backend is scaled.
 * Clock-driven so it is unit-testable.
 */
@Component
public class SessionRateLimiter {

    private static final int MAX_FAILURES = 5;
    private static final Duration WINDOW = Duration.ofMinutes(10);

    private final Clock clock;
    private final Map<Long, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public SessionRateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** True if the table has already reached the failure limit within the current window. */
    public boolean isBlocked(long tableKey) {
        Deque<Instant> recent = failures.get(tableKey);
        if (recent == null) {
            return false;
        }
        synchronized (recent) {
            prune(recent);
            return recent.size() >= MAX_FAILURES;
        }
    }

    public void recordFailure(long tableKey) {
        Deque<Instant> recent = failures.computeIfAbsent(tableKey, k -> new ArrayDeque<>());
        synchronized (recent) {
            prune(recent);
            recent.addLast(clock.instant());
        }
    }

    public void reset(long tableKey) {
        Deque<Instant> recent = failures.get(tableKey);
        if (recent != null) {
            synchronized (recent) {
                failures.remove(tableKey);
            }
        }
    }

    private void prune(Deque<Instant> recent) {
        Instant cutoff = clock.instant().minus(WINDOW);
        while (!recent.isEmpty() && recent.peekFirst().isBefore(cutoff)) {
            recent.pollFirst();
        }
    }
}
