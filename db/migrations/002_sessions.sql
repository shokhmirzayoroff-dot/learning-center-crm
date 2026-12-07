-- 002: login sessions.
-- The browser keeps a random token in an httpOnly cookie.
-- Only the SHA-256 hash of that token is stored here.

CREATE TABLE sessions (
  id         TEXT    PRIMARY KEY, -- sha256(token), hex
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT    NOT NULL,    -- ISO 8601, UTC
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
