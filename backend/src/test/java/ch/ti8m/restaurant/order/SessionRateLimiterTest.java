package ch.ti8m.restaurant.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;

class SessionRateLimiterTest {

    /** A clock the test can advance. */
    private static final class MutableClock extends Clock {
        private Instant instant = Instant.parse("2027-05-22T12:00:00Z");

        void advance(Duration d) {
            instant = instant.plus(d);
        }

        @Override
        public Instant instant() {
            return instant;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    @Test
    void blocksAfterFiveFailuresWithinWindow() {
        SessionRateLimiter limiter = new SessionRateLimiter(new MutableClock());
        for (int i = 0; i < 4; i++) {
            limiter.recordFailure(5L);
        }
        assertThat(limiter.isBlocked(5L)).isFalse();
        limiter.recordFailure(5L); // 5th
        assertThat(limiter.isBlocked(5L)).isTrue();
    }

    @Test
    void successResetClearsTheCounter() {
        SessionRateLimiter limiter = new SessionRateLimiter(new MutableClock());
        for (int i = 0; i < 5; i++) {
            limiter.recordFailure(5L);
        }
        limiter.reset(5L);
        assertThat(limiter.isBlocked(5L)).isFalse();
    }

    @Test
    void failuresOlderThanTheWindowAreForgotten() {
        MutableClock clock = new MutableClock();
        SessionRateLimiter limiter = new SessionRateLimiter(clock);
        for (int i = 0; i < 5; i++) {
            limiter.recordFailure(5L);
        }
        assertThat(limiter.isBlocked(5L)).isTrue();
        clock.advance(Duration.ofMinutes(11));
        assertThat(limiter.isBlocked(5L)).isFalse();
    }

    @Test
    void limitsArePerTable() {
        SessionRateLimiter limiter = new SessionRateLimiter(new MutableClock());
        for (int i = 0; i < 5; i++) {
            limiter.recordFailure(5L);
        }
        assertThat(limiter.isBlocked(5L)).isTrue();
        assertThat(limiter.isBlocked(6L)).isFalse();
    }

    @Test
    void concurrentFailuresAndChecksDoNotCorruptState() throws Exception {
        SessionRateLimiter limiter = new SessionRateLimiter(new MutableClock());
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            List<Future<?>> futures = new ArrayList<>();
            for (int t = 0; t < 8; t++) {
                futures.add(
                        pool.submit(
                                (Callable<Void>)
                                        () -> {
                                            for (int i = 0; i < 200; i++) {
                                                limiter.recordFailure(1L);
                                                limiter.isBlocked(1L);
                                            }
                                            return null;
                                        })
                );
            }
            for (Future<?> f : futures) {
                f.get();
            }
        } finally {
            pool.shutdown();
        }
        assertThat(limiter.isBlocked(1L)).isTrue();
    }
}
