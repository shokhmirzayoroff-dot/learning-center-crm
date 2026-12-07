import bcrypt from "bcryptjs";

// Creates the first super_admin account if none exists yet.
// Credentials come from environment variables (see .env.example).
export function ensureSuperAdmin(db) {
  const existing = db
    .prepare("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1")
    .get();
  if (existing) return { created: false, reason: "exists" };

  const username = process.env.SUPER_ADMIN_USERNAME?.trim();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const fullName = process.env.SUPER_ADMIN_FULL_NAME?.trim() || "Super Admin";

  if (!username || !password) {
    return { created: false, reason: "missing_env" };
  }
  if (password.length < 8) {
    return { created: false, reason: "weak_password" };
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  db.prepare(
    `INSERT INTO users (full_name, username, password_hash, role)
     VALUES (?, ?, ?, 'super_admin')`,
  ).run(fullName, username, passwordHash);

  return { created: true, username };
}
