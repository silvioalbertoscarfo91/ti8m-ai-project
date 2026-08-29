package ch.ti8m.restaurant.manager.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import ch.ti8m.restaurant.AbstractPostgresIT;
import ch.ti8m.restaurant.manager.auth.LoginResponse;
import ch.ti8m.restaurant.order.OrderStatus;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
class ManagerOrderApiIT extends AbstractPostgresIT {

    @Autowired
    private Environment environment;

    @Autowired
    private JdbcTemplate jdbc;

    private RestClient client() {
        return RestClient.create("http://localhost:" + environment.getProperty("local.server.port"));
    }

    /** Logs in as the dev MANAGER (seeded by DevStaffSeeder) and returns its JWT. */
    private String managerToken() {
        LoginResponse response = client()
                .post()
                .uri("/api/manager/auth/login")
                .body(Map.of("email", "manager@restaurant.local", "password", "manager123"))
                .retrieve()
                .body(LoginResponse.class);
        assertThat(response).isNotNull();
        return response.token();
    }

    private long tableId(int number) {
        return jdbc.queryForObject(
                "SELECT id FROM restaurant_table WHERE number = ?", Long.class, number);
    }

    private long dishId(String name) {
        return jdbc.queryForObject("SELECT id FROM dish WHERE name = ?", Long.class, name);
    }

    /** Seeds an ORDERED order created "now" so it lands inside today's window. Returns its id. */
    private long seedOrder(int tableNumber) {
        Long orderId = jdbc.queryForObject(
                """
                INSERT INTO food_order
                    (public_id, table_id, party_size, status, total_cents, net_cents, vat_cents, notes)
                VALUES (?, ?, 2, 'ORDERED', 2200, 2035, 165, 'extra napkins')
                RETURNING id
                """,
                Long.class,
                UUID.randomUUID(),
                tableId(tableNumber));
        jdbc.update(
                "INSERT INTO order_item (order_id, dish_id, quantity, unit_price_cents) VALUES (?, ?, 2, 1100)",
                orderId,
                dishId("Tiramisù"));
        return orderId;
    }

    @Test
    void managerListsOrdersWithJwt() {
        long orderId = seedOrder(3);
        String token = managerToken();
        LocalDate today = LocalDate.now(ZoneId.of("Europe/Zurich"));

        List<Map<String, Object>> orders = client()
                .get()
                .uri("/api/manager/orders?date=" + today + "&status=ACTIVE")
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        assertThat(orders).isNotNull();
        assertThat(orders).anyMatch(o -> ((Number) o.get("id")).longValue() == orderId);
    }

    @Test
    void managerChangesOrderStatusHappyPath() {
        long orderId = seedOrder(4);
        String token = managerToken();

        Map<String, Object> result = client()
                .patch()
                .uri("/api/manager/orders/" + orderId + "/status")
                .header("Authorization", "Bearer " + token)
                .body(Map.of("status", "PREPARING"))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        assertThat(result).isNotNull();
        assertThat(result.get("status")).isEqualTo("PREPARING");

        String dbStatus = jdbc.queryForObject(
                "SELECT status FROM food_order WHERE id = ?", String.class, orderId);
        assertThat(dbStatus).isEqualTo("PREPARING");

        Integer historyRows = jdbc.queryForObject(
                "SELECT count(*) FROM order_status_history WHERE order_id = ?", Integer.class, orderId);
        assertThat(historyRows).isEqualTo(1);
    }

    @Test
    void illegalTransitionReturns409() {
        long orderId = seedOrder(5);
        // Move to DELIVERED via PREPARING first.
        jdbc.update("UPDATE food_order SET status = 'DELIVERED' WHERE id = ?", orderId);
        String token = managerToken();

        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client()
                        .patch()
                        .uri("/api/manager/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + token)
                        .body(Map.of("status", OrderStatus.PREPARING.name()))
                        .retrieve()
                        .body(String.class));
        assertThat(ex).isNotNull();
        assertThat(ex.getStatusCode().value()).isEqualTo(409);
        assertThat(ex.getResponseBodyAsString()).contains("ILLEGAL_STATUS_TRANSITION");
    }
}
