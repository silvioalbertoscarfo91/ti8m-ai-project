package ch.ti8m.restaurant.manager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import ch.ti8m.restaurant.AbstractPostgresIT;
import ch.ti8m.restaurant.manager.security.JwtService;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ManagerSecurityIT extends AbstractPostgresIT {

    @Autowired
    private Environment environment;

    @Autowired
    private JwtService jwtService;

    private RestClient client() {
        return RestClient.create("http://localhost:" + environment.getProperty("local.server.port"));
    }

    private String uri() {
        return "/api/manager/reservations?date=" + LocalDate.now();
    }

    @Test
    void anonymousRequestGets401() {
        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client().get().uri(uri()).retrieve().body(String.class));
        assertThat(ex).isNotNull();
        assertThat(ex.getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void invalidTokenGets401() {
        HttpClientErrorException ex = catchThrowableOfType(
                HttpClientErrorException.class,
                () -> client()
                        .get()
                        .uri(uri())
                        .header("Authorization", "Bearer not-a-real-token")
                        .retrieve()
                        .body(String.class));
        assertThat(ex).isNotNull();
        assertThat(ex.getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void managerTokenReachesManagerEndpoint() {
        String token = jwtService.issue("manager@restaurant.local", "MANAGER");
        String body = client()
                .get()
                .uri(uri())
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(String.class);
        assertThat(body).isNotNull();
    }

    @Test
    void staffTokenAlsoReachesManagerEndpoint() {
        String token = jwtService.issue("staff@restaurant.local", "STAFF");
        String body = client()
                .get()
                .uri(uri())
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(String.class);
        assertThat(body).isNotNull();
    }

    @Test
    void guestEndpointsRemainPublic() {
        String menu = client().get().uri("/api/menu").retrieve().body(String.class);
        assertThat(menu).isNotNull();
    }
}
