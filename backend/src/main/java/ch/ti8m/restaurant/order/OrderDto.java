package ch.ti8m.restaurant.order;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

/** Order confirmation shape for POST and GET. {@code reservationReminder} is present only when due. */
public record OrderDto(
        Long orderId,
        String publicId,
        String status,
        List<OrderLineDto> lines,
        long totalCents,
        long netCents,
        long vatCents,
        @JsonInclude(JsonInclude.Include.NON_NULL) String reservationReminder,
        InvoicePreviewDto invoicePreview) {
}
