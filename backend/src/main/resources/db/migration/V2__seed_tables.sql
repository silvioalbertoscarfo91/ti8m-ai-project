-- Fixed set of tables for the single SALA area. Includes a capacity-9 table so parties up to 9
-- can be seated without combining tables.

INSERT INTO restaurant_table (number, capacity) VALUES
    (1, 2),
    (2, 2),
    (3, 2),
    (4, 4),
    (5, 4),
    (6, 4),
    (7, 4),
    (8, 6),
    (9, 6),
    (10, 8),
    (11, 9),
    (12, 9);
