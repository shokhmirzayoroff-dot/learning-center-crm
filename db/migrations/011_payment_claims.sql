-- 011: online payments reported by students. A student pays outside the app
-- (card, bank transfer, Click, Payme...) and sends the details here; staff check
-- and confirm (the month is then marked paid / partly paid) or reject with a reason.
CREATE TABLE payment_claims (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  INTEGER NOT NULL REFERENCES users(id),
  group_id    INTEGER NOT NULL REFERENCES groups(id),
  month       TEXT    NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
  amount      INTEGER NOT NULL CHECK (amount > 0),
  method      TEXT    NOT NULL,
  note        TEXT,
  receipt     TEXT,                 -- file name in UPLOADS_DIR/receipts, optional
  status      TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  reason      TEXT,                 -- why it was rejected
  decided_by  INTEGER REFERENCES users(id),
  decided_at  TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_payment_claims_status ON payment_claims(status, created_at);
CREATE INDEX idx_payment_claims_student ON payment_claims(student_id, created_at);
