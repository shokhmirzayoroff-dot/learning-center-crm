import "server-only";

// Very small in-memory limiter for failed logins.
// After MAX_FAILURES wrong passwords for the same username, that username
// is blocked for WINDOW_MS. Resets when the server restarts.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map(); // key -> { count, firstAt }

function entry(key) {
  const item = failures.get(key);
  if (item && Date.now() - item.firstAt > WINDOW_MS) {
    failures.delete(key);
    return null;
  }
  return item ?? null;
}

export function isBlocked(key) {
  const item = entry(key);
  return Boolean(item && item.count >= MAX_FAILURES);
}

export function recordFailure(key) {
  const item = entry(key);
  if (item) item.count += 1;
  else failures.set(key, { count: 1, firstAt: Date.now() });
}

export function clearFailures(key) {
  failures.delete(key);
}
