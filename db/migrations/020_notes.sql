-- Personal notes for every user (like a phone's notes app). Private: every
-- query filters by user_id. A deleted note keeps deleted_at for 30 days
-- ("Recently deleted"), then it is removed for good.
CREATE TABLE note_folders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_note_folders_user ON note_folders(user_id);

CREATE TABLE notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  folder_id  INTEGER REFERENCES note_folders(id) ON DELETE SET NULL,
  title      TEXT    NOT NULL DEFAULT '',
  preview    TEXT    NOT NULL DEFAULT '',
  body_html  TEXT    NOT NULL DEFAULT '',
  body_text  TEXT    NOT NULL DEFAULT '',
  has_image  INTEGER NOT NULL DEFAULT 0,
  pinned     INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_notes_user ON notes(user_id, deleted_at, updated_at);

-- Pictures inside notes (files in UPLOADS_DIR/notes).
CREATE TABLE note_images (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_id    INTEGER REFERENCES notes(id) ON DELETE CASCADE,
  file_name  TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_note_images_note ON note_images(note_id);
