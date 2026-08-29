package ch.ti8m.restaurant.manager.reservation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import ch.ti8m.restaurant.reservation.AvailabilityEngine;
import ch.ti8m.restaurant.reservation.Reservation;
import ch.ti8m.restaurant.reservation.ReservationRepository;
import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TableAvailabilityServiceTest {

    private static final LocalDate DATE = LocalDate.of(2026, 6, 25);

    @Mock
    private ReservationRepository reservationRepository;

    @Mock
    private RestaurantTableRepository tableRepository;

    private TableAvailabilityService service;

    @BeforeEach
    void setUp() {
        service = new TableAvailabilityService(reservationRepository, tableRepository);
    }

    private RestaurantTable table(long id, int number, int capacity) {
        RestaurantTable t = new RestaurantTable();
        t.setId(id);
        t.setNumber(number);
        t.setCapacity(capacity);
        return t;
    }

    private Reservation reservation(RestaurantTable table, LocalTime start, int durationMinutes) {
        Reservation r = new Reservation();
        r.setTable(table);
        Instant reservedAt =
                ZonedDateTime.of(DATE, start, AvailabilityEngine.ZONE).toInstant();
        r.setReservedAt(reservedAt);
        r.setDurationMinutes(durationMinutes);
        r.setStatus("CONFIRMED");
        return r;
    }

    @Test
    void tableWithNoReservationIsFreeForWholeWindow() {
        RestaurantTable t1 = table(1L, 1, 4);
        when(tableRepository.findAll()).thenReturn(List.of(t1));
        when(reservationRepository.findInWindow(any(), any(), any())).thenReturn(List.of());

        List<FreeTableDto> free = service.findFreeTables(
                DATE, LocalTime.of(18, 0), LocalTime.of(22, 0), null);

        assertThat(free).hasSize(1);
        assertThat(free.getFirst().freeGaps()).hasSize(1);
        assertThat(free.getFirst().freeGaps().getFirst().from()).isEqualTo(LocalTime.of(18, 0));
        assertThat(free.getFirst().freeGaps().getFirst().to()).isEqualTo(LocalTime.of(22, 0));
    }

    @Test
    void overlappingReservationSplitsTheFreeWindow() {
        RestaurantTable t1 = table(1L, 1, 4);
        // Reserved 19:00-20:30 inside an 18:00-22:00 window.
        Reservation r = reservation(t1, LocalTime.of(19, 0), 90);
        when(tableRepository.findAll()).thenReturn(List.of(t1));
        when(reservationRepository.findInWindow(any(), any(), any())).thenReturn(List.of(r));

        List<FreeTableDto> free = service.findFreeTables(
                DATE, LocalTime.of(18, 0), LocalTime.of(22, 0), null);

        assertThat(free).hasSize(1);
        List<TimeGapDto> gaps = free.getFirst().freeGaps();
        assertThat(gaps).hasSize(2);
        assertThat(gaps.get(0).from()).isEqualTo(LocalTime.of(18, 0));
        assertThat(gaps.get(0).to()).isEqualTo(LocalTime.of(19, 0));
        assertThat(gaps.get(1).from()).isEqualTo(LocalTime.of(20, 30));
        assertThat(gaps.get(1).to()).isEqualTo(LocalTime.of(22, 0));
    }

    @Test
    void tableFullyBookedAcrossWindowHasNoGaps() {
        RestaurantTable t1 = table(1L, 1, 4);
        // 17:00-23:00 covers the whole 18:00-22:00 window.
        Reservation r = reservation(t1, LocalTime.of(17, 0), 360);
        when(tableRepository.findAll()).thenReturn(List.of(t1));
        when(reservationRepository.findInWindow(any(), any(), any())).thenReturn(List.of(r));

        List<FreeTableDto> free = service.findFreeTables(
                DATE, LocalTime.of(18, 0), LocalTime.of(22, 0), null);

        assertThat(free).isEmpty();
    }

    @Test
    void partySizeFiltersOutTablesBelowCapacity() {
        RestaurantTable small = table(1L, 1, 2);
        RestaurantTable big = table(2L, 2, 6);
        when(tableRepository.findAll()).thenReturn(List.of(small, big));
        when(reservationRepository.findInWindow(any(), any(), any())).thenReturn(List.of());

        List<FreeTableDto> free = service.findFreeTables(
                DATE, LocalTime.of(18, 0), LocalTime.of(22, 0), 4);

        assertThat(free).hasSize(1);
        assertThat(free.getFirst().tableNumber()).isEqualTo(2);
        assertThat(free.getFirst().capacity()).isEqualTo(6);
    }
}
