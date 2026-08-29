-- A server-generated 4-digit code accompanies each reservation. Stored as text so leading zeros
-- are preserved (e.g. "0042"). Nullable for migration safety; the application always sets it on new
-- reservations. The (table_id, code, status) index backs ordering-session validation.

ALTER TABLE reservation ADD COLUMN code VARCHAR(4);

-- Dev-only backfill: existing reservations predate the code. No production data exists.
UPDATE reservation
SET code = lpad((floor(random() * 10000))::int::text, 4, '0')
WHERE code IS NULL;

CREATE INDEX idx_reservation_table_code_status ON reservation (table_id, code, status);
