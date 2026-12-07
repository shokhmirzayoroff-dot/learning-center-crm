-- How a payment was made (only for paid records).
ALTER TABLE payments ADD COLUMN method TEXT
  CHECK (method IN ('cash', 'card', 'transfer', 'click', 'payme', 'other'));

-- History of group membership for monthly reports.
-- group_students keeps only current members; every join/leave is logged here.
CREATE TABLE enrollment_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event      TEXT    NOT NULL CHECK (event IN ('joined', 'left', 'graduated')),
  event_date TEXT    NOT NULL -- 'YYYY-MM-DD'
);

CREATE INDEX idx_enrollment_events_date ON enrollment_events(event_date);

INSERT INTO enrollment_events (group_id, student_id, event, event_date)
SELECT group_id, student_id, 'joined', joined_at FROM group_students;

-- In-app notifications. ref identifies the subject, e.g. the month '2026-11'
-- for kind 'monthly_report'; UNIQUE keeps one notice per user per subject.
CREATE TABLE notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT    NOT NULL,
  ref        TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  read_at    TEXT,
  UNIQUE (user_id, kind, ref)
);
