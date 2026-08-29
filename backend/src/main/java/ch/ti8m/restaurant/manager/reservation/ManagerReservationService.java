package ch.ti8m.restaurant.manager.reservation;

import ch.ti8m.restaurant.reservation.AvailabilityEngine;
import ch.ti8m.restaurant.reservation.Reservation;
import ch.ti8m.restaurant.reservation.ReservationRepository;
import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Builds the manager reservation grid: every table paired with its reservations in the window. */
@Service
public class ManagerReservationService {

    /** Single-area restaurant: there is no area column, so every table reports "Main". */
    static final String AREA = "Main";

    private final ReservationRepository reservationRepository;
    private final RestaurantTableRepository tableRepository;

    public ManagerReservationService(
            ReservationRepository reservationRepository, RestaurantTableRepository tableRepository) {
        this.reservationRepository = reservationRepository;
        this.tableRepository = tableRepository;
    }

    @Transactional(readOnly = true)
    public List<ManagerReservationDto> getReservations(ReservationFilter filter) {
        TimeWindow window = TimeWindow.of(filter.date(), filter.fromOrStart(), filter.toOrEnd());
        List<Reservation> reservations = reservationRepository.findInWindow(
                window.from(), window.to(), List.of("CONFIRMED", "CANCELLED"));

        List<RestaurantTable> tables = tableRepository.findAll().stream()
                .sorted(Comparator.comparingInt(RestaurantTable::getNumber))
                .toList();

        List<ManagerReservationDto> rows = new ArrayList<>();
        for (RestaurantTable table : tables) {
            List<Reservation> forTable = reservations.stream()
                    .filter(r -> r.getTable().getId().equals(table.getId()))
                    .toList();
            if (forTable.isEmpty()) {
                rows.add(new ManagerReservationDto(
                        table.getId(), table.getNumber(), table.getCapacity(), AREA, null));
            } else {
                for (Reservation r : forTable) {
                    rows.add(new ManagerReservationDto(
                            table.getId(),
                            table.getNumber(),
                            table.getCapacity(),
                            AREA,
                            toDetail(r)));
                }
            }
        }
        return rows;
    }

    private static ReservationDetailDto toDetail(Reservation r) {
        OffsetDateTime start =
                r.getReservedAt().atZone(AvailabilityEngine.ZONE).toOffsetDateTime();
        OffsetDateTime end = r.getReservedAt()
                .plusSeconds(r.getDurationMinutes() * 60L)
                .atZone(AvailabilityEngine.ZONE)
                .toOffsetDateTime();
        return new ReservationDetailDto(
                r.getId(),
                r.getFirstName() + " " + r.getLastName(),
                r.getPartySize(),
                r.getPhoneCountryCode() + r.getPhoneNumber(),
                r.getCode(),
                start,
                end,
                r.getStatus());
    }
}
