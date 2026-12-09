-- Points: most are counted from attendance, grades and on-time payments (see src/lib/points.js).
-- Teachers can add or take away extra points here.
CREATE TABLE point_bonuses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id    INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  points      INTEGER NOT NULL CHECK (points BETWEEN -100 AND 100 AND points != 0),
  reason      TEXT    NOT NULL,
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_point_bonuses_student ON point_bonuses(student_id);

-- Prizes students can get for points. stock NULL = no limit. Old rewards are hidden, not deleted.
CREATE TABLE rewards (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  description TEXT,
  cost        INTEGER NOT NULL CHECK (cost > 0),
  stock       INTEGER CHECK (stock IS NULL OR stock >= 0),
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- A student asks for a reward; staff hand it over (given) or reject it (points come back).
CREATE TABLE reward_requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  reward_id   INTEGER NOT NULL REFERENCES rewards(id),
  student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cost        INTEGER NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'given', 'rejected')),
  reason      TEXT,
  decided_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  decided_at  TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_reward_requests_student ON reward_requests(student_id);
CREATE INDEX idx_reward_requests_status ON reward_requests(status);
