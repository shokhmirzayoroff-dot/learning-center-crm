-- 007: indexes for a center with ~1000 students and years of history.
-- Dashboard feed "latest payments" sorts by payment date.
CREATE INDEX idx_payments_paid_at ON payments(paid_at);
-- Teacher pages read one group's lessons by date (today, last 30 days).
CREATE INDEX idx_attendance_group_date ON attendance(group_id, lesson_date);
-- Notification lists are per user, newest first.
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at);
