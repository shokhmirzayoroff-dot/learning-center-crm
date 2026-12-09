-- foreign_keys: off
-- Adds the "parent" role. SQLite can't change a CHECK, so the users table is
-- rebuilt with the same columns (see migrate.js for the foreign-key handling).
-- A parent sees the students whose father_phone or mother_phone matches the
-- parent's phone (compared with phone_key() in src/lib/parents.js).
CREATE TABLE users_new (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  phone         TEXT,
  username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('super_admin', 'admin', 'teacher', 'student', 'parent')),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  photo_path    TEXT,
  birth_date    TEXT,
  address       TEXT,
  father_phone  TEXT,
  mother_phone  TEXT,
  left_groups   TEXT
);
INSERT INTO users_new (id, full_name, phone, username, password_hash, role, is_active, created_at,
                       photo_path, birth_date, address, father_phone, mother_phone, left_groups)
SELECT id, full_name, phone, username, password_hash, role, is_active, created_at,
       photo_path, birth_date, address, father_phone, mother_phone, left_groups
FROM users;
DROP TABLE users;
ALTER TABLE users_new RENAME TO users;
CREATE INDEX idx_users_role ON users(role);
