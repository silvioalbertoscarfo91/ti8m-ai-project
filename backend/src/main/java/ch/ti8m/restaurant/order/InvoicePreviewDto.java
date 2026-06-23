package ch.ti8m.restaurant.order;

import java.util.List;

/** Invoice preview: line items plus the net, contained VAT and gross total. */
public record InvoicePreviewDto(
        List<OrderLineDto> lines, long netCents, long vatCents, long totalCents) {
}
