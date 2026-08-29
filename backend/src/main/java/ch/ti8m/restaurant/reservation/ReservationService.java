package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.common.NotFoundException;
import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class ReservationService {

    private final RestaurantTableRepository tableRepository;
    private final ReservationWindowRepository windowRepository;
    private final ReservationRepository reservationRepository;
    private final AvailabilityEngine engine;
    private final TableAssigner tableAssigner;
    private final IcsBuilder icsBuilder;
    private final JdbcTemplate jdbc;

    private static final SecureRandom RANDOM = new SecureRandom();

    public ReservationService(
            RestaurantTableRepository tableRepository,
            ReservationWindowRepository windowRepository,
            ReservationRepository reservationRepository,
            AvailabilityEngine engine,
            TableAssigner tableAssigner,
            IcsBuilder icsBuilder,
            JdbcTemplate jdbc) {
        this.tableRepository = tableRepository;
        this.windowRepository = windowRepository;
        this.reservationRepository = reservationRepository;
        this.engine = engine;
        this.tableAssigner = tableAssigner;
        this.icsBuilder = icsBuilder;
        this.jdbc = jdbc;
    }

    public ReservationDto create(CreateReservationRequest request) {
        if (request.partySize() >= 10) {
            throw new PartyTooLargeException("Parties of 10 or more must phone the restaurant");
        }

        Instant slotStart = request.slotStart().toInstant();
        LocalDate date = slotStart.atZone(AvailabilityEngine.ZONE).toLocalDate();
        Instant dayStart = date.atStartOfDay(AvailabilityEngine.ZONE).toInstant();
        Instant dayEnd = date.plusDays(1).atStartOfDay(AvailabilityEngine.ZONE).toInstant();

        List<RestaurantTable> tables = tableRepository.findAll();
        List<ReservationWindow> windows = windowRepository.findConfirmedOverlapping(dayStart, dayEnd);

        // Trust the BE, not the FE: the requested slot must be one the engine actually offers
        // (valid duration, within lead/horizon, finishes by close, and not fully booked).
        List<AvailableSlot> slots = engine.availableSlots(
                date, request.service(), request.partySize(), request.durationMinutes(), windows, tables, Instant.now());
        boolean offered = slots.stream().anyMatch(s -> s.slotStart().equals(slotStart));
        if (!offered) {
            throw new SlotFullException(false);
        }

        Instant slotEnd = slotStart.plusSeconds(request.durationMinutes() * 60L);
        Set<Long> occupied = windows.stream()
                .filter(w -> w.overlaps(slotStart, slotEnd))
                .map(ReservationWindow::tableId)
                .collect(Collectors.toCollection(HashSet::new));

        String code = generateCode();
        boolean raced = false;
        while (true) {
            Optional<RestaurantTable> chosen = tableAssigner.pickTable(tables, request.partySize(), occupied);
            if (chosen.isEmpty()) {
                throw new SlotFullException(raced);
            }
            RestaurantTable table = chosen.get();
            UUID publicId = UUID.randomUUID();
            try {
                Long id = insert(request, publicId, table.getId(), slotStart, code);
                return buildDto(id, publicId, request, table, slotStart, code);
            } catch (DataIntegrityViolationException conflict) {
                // The exclusion constraint rejected this table (a concurrent booking won the race);
                // mark it occupied and try the next fitting table.
                raced = true;
                occupied.add(table.getId());
            }
        }
    }

    public ReservationDto get(UUID publicId) {
        return reservationRepository.findByPublicId(publicId).map(ReservationDto::from).orElseThrow(notFound(publicId));
    }

    public String ics(UUID publicId) {
        return reservationRepository
                .findByPublicId(publicId)
                .map(icsBuilder::build)
                .orElseThrow(notFound(publicId));
    }

    private Long insert(
            CreateReservationRequest request, UUID publicId, Long tableId, Instant slotStart, String code) {
        return jdbc.queryForObject(
                """
                INSERT INTO reservation
                    (public_id, first_name, last_name, email, phone_country_code, phone_number,
                     party_size, table_id, service_period, reserved_at, duration_minutes, code, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED')
                RETURNING id
                """,
                Long.class,
                publicId,
                request.firstName(),
                request.lastName(),
                request.email(),
                request.phoneCountryCode(),
                request.phoneNumber(),
                request.partySize(),
                tableId,
                request.service().name(),
                Timestamp.from(slotStart),
                request.durationMinutes(),
                code);
    }

    private static String generateCode() {
        return String.format("%04d", RANDOM.nextInt(10_000));
    }

    private static ReservationDto buildDto(
            Long id,
            UUID publicId,
            CreateReservationRequest request,
            RestaurantTable table,
            Instant slotStart,
            String code) {
        return new ReservationDto(
                id,
                publicId.toString(),
                request.firstName(),
                request.lastName(),
                request.email(),
                request.phoneCountryCode(),
                request.phoneNumber(),
                request.partySize(),
                request.service(),
                slotStart.atZone(AvailabilityEngine.ZONE).toOffsetDateTime(),
                request.durationMinutes(),
                table.getNumber(),
                code,
                "CONFIRMED");
    }

    private static java.util.function.Supplier<NotFoundException> notFound(UUID publicId) {
        return () -> new NotFoundException("Reservation " + publicId + " not found");
    }
}
