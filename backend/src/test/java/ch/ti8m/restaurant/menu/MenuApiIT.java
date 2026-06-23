package ch.ti8m.restaurant.menu;

import static org.assertj.core.api.Assertions.assertThat;

import ch.ti8m.restaurant.AbstractPostgresIT;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.web.client.RestClient;

/** Verifies GET /api/menu returns the seeded available items with the contract field shape. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class MenuApiIT extends AbstractPostgresIT {

    @Autowired
    private Environment environment;

    private MenuItemDto[] fetchMenu() {
        String port = environment.getProperty("local.server.port");
        return RestClient.create("http://localhost:" + port)
                .get()
                .uri("/api/menu")
                .retrieve()
                .body(MenuItemDto[].class);
    }

    @Test
    void returnsOnlyAvailableItemsWithContractShape() {
        MenuItemDto[] menu = fetchMenu();

        assertThat(menu).isNotEmpty();
        // Successful typed deserialization proves the JSON carries the exact contract field names;
        // assert each field is populated as expected by the contract.
        assertThat(menu).allSatisfy(item -> {
            assertThat(item.id()).isNotNull();
            assertThat(item.name()).isNotBlank();
            assertThat(item.category()).isNotNull();
            assertThat(item.available()).isTrue();
            assertThat(item.vatRateBp()).isEqualTo(810);
            assertThat(item.priceCents()).isPositive();
        });
    }

    @Test
    void excludesUnavailableItems() {
        // 'Branzino al Forno' is seeded available = false.
        assertThat(fetchMenu()).noneMatch(item -> "Branzino al Forno".equals(item.name()));
    }

    @Test
    void coversEveryCategory() {
        MenuItemDto[] menu = fetchMenu();
        for (Category category : Category.values()) {
            assertThat(Arrays.stream(menu).anyMatch(item -> item.category() == category))
                    .as("category %s present", category)
                    .isTrue();
        }
    }
}
