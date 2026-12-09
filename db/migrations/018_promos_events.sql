-- Home-screen banners (a sliding row at the top of student and parent homes):
-- ads for the center, "new group opened" (with a group: shows its details and
-- an "I'm interested" button that makes a lead), special offers.
CREATE TABLE promos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT    NOT NULL DEFAULT 'ad' CHECK (kind IN ('ad', 'new_group', 'offer')),
  title      TEXT    NOT NULL,
  subtitle   TEXT,
  theme      TEXT    NOT NULL DEFAULT 'indigo' CHECK (theme IN ('indigo', 'teal', 'amber', 'rose', 'violet')),
  art        TEXT    NOT NULL DEFAULT 'spark',  -- decoration when there is no picture (PROMO_ARTS)
  group_id   INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  link_url   TEXT,                              -- button link: an app path (/student/rewards) or https://...
  link_label TEXT,
  image_path TEXT,                              -- optional picture (UPLOADS_DIR/promos)
  starts_on  TEXT,                              -- shown from / until (inclusive), 'YYYY-MM-DD'
  ends_on    TEXT,
  sort       INTEGER NOT NULL DEFAULT 0,
  is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- "I'm interested" taps on a new-group banner (one per user), each made into a lead.
CREATE TABLE promo_interests (
  promo_id   INTEGER NOT NULL REFERENCES promos(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lead_id    INTEGER REFERENCES leads(id) ON DELETE SET NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (promo_id, user_id)
);

-- Events and free lessons at the center (the row under the banners, and the public site).
CREATE TABLE events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  kind        TEXT    NOT NULL DEFAULT 'event' CHECK (kind IN ('event', 'free_lesson')),
  title       TEXT    NOT NULL,
  description TEXT,
  starts_at   TEXT    NOT NULL,                 -- local 'YYYY-MM-DD HH:MM'
  place       TEXT,
  capacity    INTEGER CHECK (capacity IS NULL OR capacity > 0),
  is_public   INTEGER NOT NULL DEFAULT 1 CHECK (is_public IN (0, 1)),  -- also on the public site
  image_path  TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_events_starts ON events(starts_at);

-- Who is coming: app users (user_id) or visitors of the public site (name + phone, also a lead).
CREATE TABLE event_signups (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id   INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  full_name  TEXT    NOT NULL,
  phone      TEXT,
  lead_id    INTEGER REFERENCES leads(id) ON DELETE SET NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX idx_event_signups_user ON event_signups(event_id, user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_event_signups_event ON event_signups(event_id);
