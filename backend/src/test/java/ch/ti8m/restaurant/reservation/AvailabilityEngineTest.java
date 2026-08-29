package ch.ti8m.restaurant.reservation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ch.ti8m.restaurant.table.RestaurantTable;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Pure unit tests for the slot/availability logic. */
class AvailabilityEngineTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Zurich");
    private final AvailabilityEngine engine = new AvailabilityEngine(5, 15, true);

    private static RestaurantTable table(long id, int number, int capacity) {
        RestaurantTable t = new RestaurantTable();
        t.setId(id);
        t.setNumber(number);
        t.setCapacity(capacity);
        return t;
    }

    private static Instant at(LocalDate date, int hour, int minute) {
        return date.atTime(LocalTime.of(hour, minute)).atZone(ZONE).toInstant();
    }

    private final LocalDate summerDate = LocalDate.of(2027, 5, 22);
    private final Instant twoDaysBefore = summerDate.minusDays(2).atStartOfDay(ZONE).toInstant();
    private final List<RestaurantTable> tables =
            List.of(table(1, 1, 2), table(2, 2, 4), table(3, 11, 9));

    @Test
    void dinnerGeneratesSlotsEvery30MinFinishingByClose() {
        List<AvailableSlot> slots =
                engine.availableSlots(summerDate, ServicePeriod.DINNER, 2, 90, List.of(), tables, twoDaysBefore);

        // 18:00 .. 21:30 inclusive, step 30 (21:30 + 90 = 23:00 = close) -> 8 slots.
        assertThat(slots).hasSize(8);
        assertThat(slots.getFirst().slotStart()).isEqualTo(at(summerDate, 18, 0));
        assertThat(slots.getLast().slotStart()).isEqualTo(at(summerDate, 21, 30));
        assertThat(slots).allSatisfy(s -> assertThat(s.availableTables()).isEqualTo(3));
    }

    @Test
    void lunchGeneratesSlotsEvery15Min() {
        List<AvailableSlot> slots =
                engine.availableSlots(summerDate, ServicePeriod.LUNCH, 2, 60, List.of(), tables, twoDaysBefore);

        // 11:30 .. 16:00 inclusive, step 15 (16:00 + 60 = 17:00 = close) -> 19 slots.
        assertThat(slots).hasSize(19);
        assertThat(slots.getFirst().slotStart()).isEqualTo(at(summerDate, 11, 30));
        assertThat(slots.getLast().slotStart()).isEqualTo(at(summerDate, 16, 0));
    }

    @Test
    void slotsStartingWithinLeadTimeAreHidden() {
        Instant now = at(summerDate, 18, 10); // earliest = 18:15
        List<AvailableSlot> slots =
                engine.availableSlots(summerDate, ServicePeriod.DINNER, 2, 60, List.of(), tables, now);

        // 18:00 is before 18:15 and dropped; first kept slot is 18:30.
        assertThat(slots.getFirst().slotStart()).isEqualTo(at(summerDate, 18, 30));
    }

    @Test
    void dateBeyondHorizonReturnsNoSlots() {
        Instant now = Instant.now();
        LocalDate tooFar = LocalDate.now(ZONE).plusDays(16);
        assertThat(engine.availableSlots(tooFar, ServicePeriod.DINNER, 2, 60, List.of(), tables, now))
                .isEmpty();
    }

    @Test
    void pastDateReturnsNoSlots() {
        Instant now = Instant.now();
        LocalDate yesterday = LocalDate.now(ZONE).minusDays(1);
        assertThat(engine.availableSlots(yesterday, ServicePeriod.DINNER, 2, 60, List.of(), tables, now))
                .isEmpty();
    }

    @Test
    void slotWhoseOnlyFittingTableIsReservedIsExcluded() {
        List<RestaurantTable> single = List.of(table(1, 1, 2));
        List<ReservationWindow> existing =
                List.of(new ReservationWindow(1, at(summerDate, 19, 0), at(summerDate, 20, 30)));

        List<AvailableSlot> slots =
                engine.availableSlots(summerDate, ServicePeriod.DINNER, 2, 60, existing, single, twoDaysBefore);

        assertThat(slots).noneMatch(s -> s.slotStart().equals(at(summerDate, 19, 0)));
        assertThat(slots).anyMatch(s -> s.slotStart().equals(at(summerDate, 18, 0)));
    }

    @Test
    void disallowedDurationThrows() {
        assertThatThrownBy(
                        () -> engine.availableSlots(
                                summerDate, ServicePeriod.DINNER, 2, 45, List.of(), tables, twoDaysBefore))
                .isInstanceOf(InvalidDurationException.class);
    }

    @Test
    void slotInstantsCarryCorrectDstOffset() {
        // Summer (CEST = +02:00).
        LocalDate summer = LocalDate.of(2027, 7, 15);
        Instant beforeSummer = summer.minusDays(1).atStartOfDay(ZONE).toInstant();
        List<AvailableSlot> summerSlots =
                engine.availableSlots(summer, ServicePeriod.DINNER, 2, 60, List.of(), tables, beforeSummer);
        assertThat(summerSlots.getFirst().slotStart().atZone(ZONE).getOffset())
                .isEqualTo(ZoneOffset.ofHours(2));

        // Winter (CET = +01:00).
        LocalDate winter = LocalDate.of(2027, 1, 15);
        Instant beforeWinter = winter.minusDays(1).atStartOfDay(ZONE).toInstant();
        List<AvailableSlot> winterSlots =
                engine.availableSlots(winter, ServicePeriod.DINNER, 2, 60, List.of(), tables, beforeWinter);
        assertThat(winterSlots.getFirst().slotStart().atZone(ZONE).getOffset())
                .isEqualTo(ZoneOffset.ofHours(1));
    }
}
