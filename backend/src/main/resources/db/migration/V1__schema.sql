-- Restaurant App (MVP) — initial schema.
-- Money is stored as integer cents (BIGINT). No floats anywhere.
-- btree_gist powers the reservation overlap-exclusion constraint (overbooking guard).

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE restaurant_table (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    number   INT NOT NULL UNIQUE,
    capacity INT NOT NULL
);

CREATE TABLE dish (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    category    VARCHAR(32)  NOT NULL,
    price_cents BIGINT       NOT NULL,
    vat_rate_bp INT          NOT NULL DEFAULT 810,
    available   BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE reservation (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    public_id          UUID         NOT NULL UNIQUE,
    first_name         VARCHAR(255) NOT NULL,
    last_name          VARCHAR(255) NOT NULL,
    email              VARCHAR(320) NOT NULL,
    phone_country_code VARCHAR(8)   NOT NULL,
    phone_number       VARCHAR(32)  NOT NULL,
    party_size         INT          NOT NULL CHECK (party_size BETWEEN 1 AND 9),
    table_id           BIGINT       NOT NULL REFERENCES restaurant_table (id),
    service_period     VARCHAR(16)  NOT NULL,
    reserved_at        TIMESTAMPTZ  NOT NULL,
    duration_minutes   INT          NOT NULL,
    -- End of the reservation window. Maintained by trigger from reserved_at + duration_minutes.
    -- Kept as a stored column because `timestamptz + interval` is only STABLE (DST-dependent) and
    -- therefore illegal inside the gist index expression; a stored column makes the range immutable.
    reserved_until     TIMESTAMPTZ  NOT NULL,
    status             VARCHAR(16)  NOT NULL DEFAULT 'CONFIRMED',
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- Overbooking guard: no two CONFIRMED reservations may overlap on the same table.
    CONSTRAINT reservation_no_overlap
        EXCLUDE USING gist (
            table_id WITH =,
            tstzrange(reserved_at, reserved_until) WITH &&
        ) WHERE (status = 'CONFIRMED')
);

-- Keep reserved_until consistent with reserved_at + duration_minutes for every write,
-- so the exclusion constraint is correct even for raw SQL inserts.
CREATE FUNCTION reservation_set_reserved_until() RETURNS trigger AS $$
BEGIN
    NEW.reserved_until := NEW.reserved_at + make_interval(mins => NEW.duration_minutes);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER reservation_reserved_until_biu
    BEFORE INSERT OR UPDATE ON reservation
    FOR EACH ROW EXECUTE FUNCTION reservation_set_reserved_until();

CREATE TABLE food_order (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    public_id      UUID        NOT NULL UNIQUE,
    table_id       BIGINT      NOT NULL REFERENCES restaurant_table (id),
    reservation_id BIGINT      REFERENCES reservation (id),
    party_size     INT         NOT NULL,
    status         VARCHAR(16) NOT NULL DEFAULT 'PLACED',
    total_cents    BIGINT      NOT NULL,
    net_cents      BIGINT      NOT NULL,
    vat_cents      BIGINT      NOT NULL,
    notes          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_item (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id         BIGINT NOT NULL REFERENCES food_order (id),
    dish_id          BIGINT NOT NULL REFERENCES dish (id),
    quantity         INT    NOT NULL,
    unit_price_cents BIGINT NOT NULL
);
