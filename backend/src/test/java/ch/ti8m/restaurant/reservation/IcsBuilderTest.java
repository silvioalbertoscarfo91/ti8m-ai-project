package ch.ti8m.restaurant.reservation;

import static org.assertj.core.api.Assertions.assertThat;

import ch.ti8m.restaurant.table.RestaurantTable;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class IcsBuilderTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Zurich");
    private final IcsBuilder builder = new IcsBuilder();

    private static Reservation reservation(int hour, int minute, int durationMinutes) {
        RestaurantTable table = new RestaurantTable();
        table.setId(1L);
        table.setNumber(5);
        table.setCapacity(4);

        Reservation r = new Reservation();
        r.setPublicId(UUID.fromString("11111111-1111-1111-1111-111111111111"));
        r.setTable(table);
        r.setCode("0042");
        r.setPartySize(4);
        r.setDurationMinutes(durationMinutes);
        r.setReservedAt(
                LocalDate.of(2027, 5, 22).atTime(LocalTime.of(hour, minute)).atZone(ZONE).toInstant());
        return r;
    }

    @Test
    void buildsValidVeventWithUtcStartAndEnd() {
        String ics = builder.build(reservation(19, 0, 90));

        assertThat(ics).startsWith("BEGIN:VCALENDAR").contains("BEGIN:VEVENT").endsWith("END:VCALENDAR\r\n");
        // 19:00 Europe/Zurich in summer (CEST) == 17:00 UTC; +90 min == 18:30 UTC.
        assertThat(ics).contains("DTSTART:20270522T170000Z");
        assertThat(ics).contains("DTEND:20270522T183000Z");
        assertThat(ics).contains("UID:11111111-1111-1111-1111-111111111111@nido");
    }

    @Test
    void includesTheCodeInSummaryAndDescription() {
        String ics = builder.build(reservation(19, 0, 90));
        long linesWithCode = ics.lines()
                .filter(line -> (line.startsWith("SUMMARY:") || line.startsWith("DESCRIPTION:")) && line.contains("0042"))
                .count();
        assertThat(linesWithCode).isEqualTo(2);
    }
}
