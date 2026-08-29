package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.table.RestaurantTable;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

/**
 * Reservation read model. Writes are done via JDBC in {@link ReservationService} so the
 * exclusion-constraint retry loop is not affected by a poisoned persistence context.
 * {@code reserved_until} is maintained by a DB trigger and intentionally not mapped here.
 */
@Entity
@Table(name = "reservation")
@Getter
@Setter
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true)
    private UUID publicId;

    @Column(name = "first_name", nullable = false)
    private String firstName;

    @Column(name = "last_name", nullable = false)
    private String lastName;

    @Column(nullable = false)
    private String email;

    @Column(name = "phone_country_code", nullable = false)
    private String phoneCountryCode;

    @Column(name = "phone_number", nullable = false)
    private String phoneNumber;

    @Column(name = "party_size", nullable = false)
    private int partySize;

    /** Server-generated 4-digit code (leading zeros preserved). Unlocks ordering with the table. */
    @Column(length = 4)
    private String code;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "table_id", nullable = false)
    private RestaurantTable table;

    @Enumerated(EnumType.STRING)
    @Column(name = "service_period", nullable = false)
    private ServicePeriod servicePeriod;

    @Column(name = "reserved_at", nullable = false)
    private Instant reservedAt;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(nullable = false)
    private String status;
}
