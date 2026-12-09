-- 013: group room, capacity and course dates; transfers between groups.
ALTER TABLE groups ADD COLUMN room TEXT;
ALTER TABLE groups ADD COLUMN capacity INTEGER CHECK (capacity IS NULL OR capacity > 0);
ALTER TABLE groups ADD COLUMN start_date TEXT;  -- 'YYYY-MM-DD'
ALTER TABLE groups ADD COLUMN end_date TEXT;    -- 'YYYY-MM-DD'

-- A move to another group is logged as transfer_out (old group) + transfer_in
-- (new group), so reports do not count it as leaving / joining the center.
-- SQLite cannot change a CHECK constraint, so the table is rebuilt.
CREATE TABLE enrollment_events_new (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event      TEXT    NOT NULL CHECK (event IN ('joined', 'left', 'graduated', 'transfer_out', 'transfer_in')),
  event_date TEXT    NOT NULL -- 'YYYY-MM-DD'
);
INSERT INTO enrollment_events_new (id, group_id, student_id, event, event_date)
SELECT id, group_id, student_id, event, event_date FROM enrollment_events;
DROP TABLE enrollment_events;
ALTER TABLE enrollment_events_new RENAME TO enrollment_events;
CREATE INDEX idx_enrollment_events_date ON enrollment_events(event_date);
