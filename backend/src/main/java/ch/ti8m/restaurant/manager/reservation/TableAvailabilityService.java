package ch.ti8m.restaurant.manager.reservation;

import ch.ti8m.restaurant.reservation.AvailabilityEngine;
import ch.ti8m.restaurant.reservation.Reservation;
import ch.ti8m.restaurant.reservation.ReservationRepository;
import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Walk-in finder: for each table, computes the free gaps within the requested window after removing
 * the time taken by overlapping CONFIRMED reservations. Optionally filters by minimum capacity.
 */
@Service
public class TableAvailabilityService {

    static final String AREA = "Main";

    private final ReservationRepository reservationRepository;
    private final RestaurantTableRepository tableRepository;

    public TableAvailabilityService(
            ReservationRepository reservationRepository, RestaurantTableRepository tableRepository) {
        this.reservationRepository = reservationRepository;
        this.tableRepository = tableRepository;
    }

    @Transactional(readOnly = true)
    public List<FreeTableDto> findFreeTables(
            LocalDate date, LocalTime from, LocalTime to, Integer partySize) {

        LocalTime windowFrom = from != null ? from : LocalTime.MIN;
        LocalTime windowTo = to != null ? to : LocalTime.MAX;
        TimeWindow window = TimeWindow.of(date, windowFrom, windowTo);

        List<Reservation> confirmed =
                reservationRepository.findInWindow(window.from(), window.to(), List.of("CONFIRMED"));

        List<RestaurantTable> tables = tableRepository.findAll().stream()
                .filter(t -> partySize == null || t.getCapacity() >= partySize)
                .sorted(Comparator.comparingInt(RestaurantTable::getNumber))
                .toList();

        List<FreeTableDto> result = new ArrayList<>();
        for (RestaurantTable table : tables) {
            List<long[]> busy = confirmed.stream()
                    .filter(r -> r.getTable().getId().equals(table.getId()))
                    .map(r -> new long[] {
                        Math.max(r.getReservedAt().getEpochSecond(), window.from().getEpochSecond()),
                        Math.min(endOf(r).getEpochSecond(), window.to().getEpochSecond())
                    })
                    .filter(b -> b[0] < b[1])
                    .sorted(Comparator.comparingLong(b -> b[0]))
                    .toList();

            List<TimeGapDto> gaps = computeGaps(
                    window.from().getEpochSecond(), window.to().getEpochSecond(), busy, date);
            if (!gaps.isEmpty()) {
                result.add(new FreeTableDto(
                        table.getId(), table.getNumber(), table.getCapacity(), AREA, gaps));
            }
        }
        return result;
    }

    private static Instant endOf(Reservation r) {
        return r.getReservedAt().plusSeconds(r.getDurationMinutes() * 60L);
    }

    /** Walks the busy intervals (clamped + sorted) and emits the complementary free gaps. */
    private static List<TimeGapDto> computeGaps(
            long windowStart, long windowEnd, List<long[]> busy, LocalDate date) {
        List<TimeGapDto> gaps = new ArrayList<>();
        long cursor = windowStart;
        for (long[] interval : busy) {
            long busyStart = interval[0];
            long busyEnd = interval[1];
            if (busyStart > cursor) {
                gaps.add(gap(cursor, busyStart));
            }
            cursor = Math.max(cursor, busyEnd);
        }
        if (cursor < windowEnd) {
            gaps.add(gap(cursor, windowEnd));
        }
        return gaps;
    }

    private static TimeGapDto gap(long fromEpoch, long toEpoch) {
        return new TimeGapDto(toLocalTime(fromEpoch), toLocalTime(toEpoch));
    }

    private static LocalTime toLocalTime(long epochSeconds) {
        return Instant.ofEpochSecond(epochSeconds)
                .atZone(AvailabilityEngine.ZONE)
                .toLocalTime();
    }
}
