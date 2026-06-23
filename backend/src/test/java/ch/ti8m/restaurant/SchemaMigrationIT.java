package ch.ti8m.restaurant;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/** Verifies that Flyway V1 applies cleanly and the overbooking exclusion constraint exists. */
class SchemaMigrationIT extends AbstractPostgresIT {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void allCoreTablesExist() {
        Integer count = jdbc.queryForObject(
                """
                SELECT count(*) FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_name IN ('restaurant_table','dish','reservation','food_order','order_item')
                """,
                Integer.class);
        assertThat(count).isEqualTo(5);
    }

    @Test
    void reservationOverlapExclusionConstraintExists() {
        Integer count = jdbc.queryForObject(
                """
                SELECT count(*) FROM pg_constraint
                WHERE contype = 'x'
                  AND conname = 'reservation_no_overlap'
                  AND conrelid = 'reservation'::regclass
                """,
                Integer.class);
        assertThat(count).isEqualTo(1);
    }

    @Test
    void btreeGistExtensionInstalled() {
        Integer count = jdbc.queryForObject(
                "SELECT count(*) FROM pg_extension WHERE extname = 'btree_gist'", Integer.class);
        assertThat(count).isEqualTo(1);
    }
}
