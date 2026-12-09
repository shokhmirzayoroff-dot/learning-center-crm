-- 009: partial payments. A record can now be 'partial': the student paid part of
-- the monthly fee (amount = paid so far); the rest is still owed.
-- SQLite cannot change a CHECK constraint, so the table is rebuilt.
CREATE TABLE payments_new (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id),
  group_id   INTEGER NOT NULL REFERENCES groups(id),
  month      TEXT    NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'), -- 'YYYY-MM'
  amount     INTEGER NOT NULL CHECK (amount >= 0),
  status     TEXT    NOT NULL CHECK (status IN ('paid', 'partial', 'debt')),
  paid_at    TEXT,
  note       TEXT,
  method     TEXT,
  UNIQUE (student_id, group_id, month)
);

INSERT INTO payments_new (id, student_id, group_id, month, amount, status, paid_at, note, method)
SELECT id, student_id, group_id, month, amount, status, paid_at, note, method FROM payments;

DROP TABLE payments;
ALTER TABLE payments_new RENAME TO payments;

CREATE INDEX idx_payments_group_month ON payments(group_id, month);
CREATE INDEX idx_payments_month_status ON payments(month, status);
CREATE INDEX idx_payments_paid_at ON payments(paid_at);
