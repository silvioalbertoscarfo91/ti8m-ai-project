package ch.ti8m.restaurant.order;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PricingCalculatorTest {

    private final PricingCalculator calculator = new PricingCalculator();

    @Test
    void computesContainedVatHalfUp() {
        // 2600 gross @ 8.1% -> net = round(2600 / 1.081) = 2405, vat = 195.
        PricingCalculator.LineAmount amount = calculator.priceLine(2600, 1, 810);
        assertThat(amount.grossCents()).isEqualTo(2600);
        assertThat(amount.netCents()).isEqualTo(2405);
        assertThat(amount.vatCents()).isEqualTo(195);
        assertThat(amount.netCents() + amount.vatCents()).isEqualTo(amount.grossCents());
    }

    @Test
    void multipliesByQuantity() {
        // 1100 x 3 = 3300 gross; net = round(3300 / 1.081) = 3053, vat = 247.
        PricingCalculator.LineAmount amount = calculator.priceLine(1100, 3, 810);
        assertThat(amount.grossCents()).isEqualTo(3300);
        assertThat(amount.netCents()).isEqualTo(3053);
        assertThat(amount.vatCents()).isEqualTo(247);
    }

    @Test
    void supportsOtherVatRates() {
        // 1026 gross @ 2.6% -> net = 1026 / 1.026 = 1000 exactly, vat = 26.
        PricingCalculator.LineAmount amount = calculator.priceLine(1026, 1, 260);
        assertThat(amount.netCents()).isEqualTo(1000);
        assertThat(amount.vatCents()).isEqualTo(26);
    }
}
