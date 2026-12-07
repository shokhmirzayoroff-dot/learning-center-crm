-- 001: initial schema for the learning center CRM.
-- Roles: super_admin, admin, teacher, student. All users log in with username + password.

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  phone         TEXT,
  username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('super_admin', 'admin', 'teacher', 'student')),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_users_role ON users(role);

CREATE TABLE groups (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  teacher_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  monthly_fee INTEGER NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_groups_teacher ON groups(teacher_id);

-- weekday: 1 = Monday ... 7 = Sunday. Times are 'HH:MM' (24h).
CREATE TABLE group_schedules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  weekday    INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  start_time TEXT    NOT NULL,
  end_time   TEXT    NOT NULL,
  CHECK (end_time > start_time)
);

CREATE INDEX idx_group_schedules_group ON group_schedules(group_id);

-- Many-to-many: a student can be in several groups.
CREATE TABLE group_students (
  group_id   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at  TEXT    NOT NULL DEFAULT (date('now')),
  PRIMARY KEY (group_id, student_id)
);

CREATE INDEX idx_group_students_student ON group_students(student_id);

CREATE TABLE attendance (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id    INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_date TEXT    NOT NULL, -- 'YYYY-MM-DD'
  status      TEXT    NOT NULL CHECK (status IN ('present', 'absent', 'late')),
  UNIQUE (group_id, student_id, lesson_date)
);

CREATE INDEX idx_attendance_student ON attendance(student_id);

CREATE TABLE homeworks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id    INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  title       TEXT    NOT NULL,
  description TEXT,
  due_date    TEXT, -- 'YYYY-MM-DD'
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_homeworks_group ON homeworks(group_id);

-- homework_id is NULL for grades not tied to a homework (e.g. oral answer, test).
CREATE TABLE grades (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id    INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  homework_id INTEGER REFERENCES homeworks(id) ON DELETE SET NULL,
  score       INTEGER NOT NULL CHECK (score >= 0),
  comment     TEXT,
  graded_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_grades_student ON grades(student_id);
CREATE INDEX idx_grades_group ON grades(group_id);

-- One row per student, group and month. Payments are financial records,
-- so deleting a user or group that has payments is blocked (deactivate instead).
CREATE TABLE payments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id),
  group_id   INTEGER NOT NULL REFERENCES groups(id),
  month      TEXT    NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'), -- 'YYYY-MM'
  amount     INTEGER NOT NULL CHECK (amount >= 0),
  status     TEXT    NOT NULL CHECK (status IN ('paid', 'debt')),
  paid_at    TEXT,
  UNIQUE (student_id, group_id, month)
);

CREATE INDEX idx_payments_group_month ON payments(group_id, month);
CREATE INDEX idx_payments_month_status ON payments(month, status);
