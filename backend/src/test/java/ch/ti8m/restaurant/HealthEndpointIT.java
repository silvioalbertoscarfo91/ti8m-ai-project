package ch.ti8m.restaurant;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.web.client.RestClient;

/** Verifies the health endpoint and that springdoc exposes it in the OpenAPI document. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class HealthEndpointIT extends AbstractPostgresIT {

    @Autowired
    private Environment environment;

    private RestClient client() {
        String port = environment.getProperty("local.server.port");
        return RestClient.create("http://localhost:" + port);
    }

    @Test
    void healthReturnsUp() {
        String body = client().get().uri("/api/health").retrieve().body(String.class);
        assertThat(body).contains("\"status\":\"UP\"");
    }

    @Test
    void openApiDocumentListsHealthEndpoint() {
        String body = client().get().uri("/v3/api-docs").retrieve().body(String.class);
        assertThat(body).contains("/api/health");
    }
}
