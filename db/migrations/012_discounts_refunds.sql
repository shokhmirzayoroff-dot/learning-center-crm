-- 012: per-student discounts and refunds.
-- discount: UZS taken off the group's monthly fee for this student in this group.
ALTER TABLE group_students ADD COLUMN discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0);

-- Money given back to a student for a month (e.g. left in the middle of the month).
-- The payment record stays as it was; reports subtract refunds from income.
CREATE TABLE refunds (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_id  INTEGER NOT NULL REFERENCES payments(id),
  amount      INTEGER NOT NULL CHECK (amount > 0),
  reason      TEXT    NOT NULL,
  refunded_on TEXT    NOT NULL,     -- 'YYYY-MM-DD'
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_refunds_payment ON refunds(payment_id);
