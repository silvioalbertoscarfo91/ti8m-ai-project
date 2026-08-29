package ch.ti8m.restaurant.reservation;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import org.springframework.stereotype.Component;

/** Builds a minimal RFC 5545 VCALENDAR string for a reservation. Pure — no Spring/DB access. */
@Component
public class IcsBuilder {

    private static final DateTimeFormatter UTC_BASIC =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);

    public String build(Reservation reservation) {
        String start = UTC_BASIC.format(reservation.getReservedAt());
        String end =
                UTC_BASIC.format(reservation.getReservedAt().plusSeconds(reservation.getDurationMinutes() * 60L));
        String code = reservation.getCode();
        String summary =
                "Reservation at NIDO — table " + reservation.getTable().getNumber() + " (code " + code + ")";

        return String.join(
                "\r\n",
                "BEGIN:VCALENDAR",
                "VERSION:2.0",
                "PRODID:-//NIDO//Restaurant//EN",
                "CALSCALE:GREGORIAN",
                "METHOD:PUBLISH",
                "BEGIN:VEVENT",
                "UID:" + reservation.getPublicId() + "@nido",
                "DTSTAMP:" + start,
                "DTSTART:" + start,
                "DTEND:" + end,
                "SUMMARY:" + summary,
                "DESCRIPTION:Party of " + reservation.getPartySize() + ". Your ordering code is " + code
                        + ". We look forward to seeing you!",
                "END:VEVENT",
                "END:VCALENDAR",
                "");
    }
}
