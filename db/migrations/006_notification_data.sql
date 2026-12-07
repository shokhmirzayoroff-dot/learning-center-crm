-- Details for a notice as JSON, e.g. {"month":"2026-12","group":"English A","amount":500000,"method":"cash"}.
ALTER TABLE notifications ADD COLUMN data TEXT;
