// Single place that knows the roles and where each one lands after login.
// Safe to import from client components (no server code here).

export const ROLES = ["super_admin", "admin", "teacher", "student"];

export const ROLE_HOME = {
  super_admin: "/super-admin",
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};

export const ROLE_LABEL = {
  super_admin: "Super admin",
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};

export function homeForRole(role) {
  return ROLE_HOME[role] ?? "/login";
}
