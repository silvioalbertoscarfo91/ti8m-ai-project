-- BE-1: align food_order.status with the OrderStatus enum.
-- Existing rows used the legacy 'PLACED' literal; map them to 'ORDERED'.
ALTER TABLE food_order ALTER COLUMN status SET DEFAULT 'ORDERED';
UPDATE food_order SET status = 'ORDERED' WHERE status = 'PLACED';
