-- 010: leads (people interested in a course, before they become students)
-- and announcements (messages from the center to all students or one group).
CREATE TABLE leads (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name   TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  course      TEXT,                 -- what they want to study, free text
  source      TEXT,                 -- where they heard about the center (LEAD_SOURCES)
  status      TEXT    NOT NULL DEFAULT 'new'
              CHECK (status IN ('new', 'contacted', 'trial', 'won', 'lost')),
  trial_date  TEXT,                 -- 'YYYY-MM-DD' of the trial lesson
  group_id    INTEGER REFERENCES groups(id) ON DELETE SET NULL,  -- trial / wanted group
  student_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,   -- set when converted
  note        TEXT,
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_leads_status ON leads(status, updated_at);

CREATE TABLE announcements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  group_id    INTEGER REFERENCES groups(id) ON DELETE SET NULL,  -- NULL = all students
  group_name  TEXT,                 -- kept for the list if the group is deleted
  text        TEXT    NOT NULL,
  recipients  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
