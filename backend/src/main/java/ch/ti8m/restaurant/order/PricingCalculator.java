package ch.ti8m.restaurant.order;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Component;

/**
 * VAT-inclusive money maths. Prices are gross (what the guest pays); the net and the contained VAT
 * are derived per line and summed, so the invoice matches the order total to the cent.
 *
 * <p>{@code net = round(gross / (1 + vatRateBp/10000), HALF_UP)}, {@code vat = gross - net}.
 * Pure — no Spring/DB access.
 */
@Component
public class PricingCalculator {

    private static final BigDecimal BP_SCALE = BigDecimal.valueOf(10_000);

    /** Amounts for a single order line. */
    public record LineAmount(long grossCents, long netCents, long vatCents) {}

    public LineAmount priceLine(long unitPriceCents, int quantity, int vatRateBp) {
        long gross = unitPriceCents * quantity;
        long net = netOf(gross, vatRateBp);
        return new LineAmount(gross, net, gross - net);
    }

    private long netOf(long grossCents, int vatRateBp) {
        BigDecimal divisor = BP_SCALE.add(BigDecimal.valueOf(vatRateBp)).divide(BP_SCALE); // 1 + bp/10000
        return BigDecimal.valueOf(grossCents)
                .divide(divisor, 0, RoundingMode.HALF_UP)
                .longValueExact();
    }
}
