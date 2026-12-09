-- Groups a student was in when deactivated (JSON array of group ids), so
-- reactivating can put them back with one click. NULL = nothing to restore.
ALTER TABLE users ADD COLUMN left_groups TEXT;

-- An online payment can cover several months in a row, starting at `month`.
ALTER TABLE payment_claims ADD COLUMN months INTEGER NOT NULL DEFAULT 1 CHECK (months BETWEEN 1 AND 12);
