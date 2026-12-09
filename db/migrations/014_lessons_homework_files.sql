-- Lesson topic and notes for one group on one date (filled in on the attendance page).
CREATE TABLE lessons (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id    INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  lesson_date TEXT    NOT NULL, -- 'YYYY-MM-DD'
  topic       TEXT,
  notes       TEXT,
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (group_id, lesson_date)
);

-- Optional file attached to a homework: stored name in UPLOADS_DIR/homeworks
-- and the original name shown to people.
ALTER TABLE homeworks ADD COLUMN file_path TEXT;
ALTER TABLE homeworks ADD COLUMN file_name TEXT;
