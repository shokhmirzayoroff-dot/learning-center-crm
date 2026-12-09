// Single place that knows the roles and where each one lands after login.
// Safe to import from client components (no server code here).

export const ROLES = ["super_admin", "admin", "teacher", "student", "parent"];

export const ROLE_HOME = {
  super_admin: "/super-admin",
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
  // Parents use the student pages, showing their child (src/lib/student-view.js).
  parent: "/student",
};

export function homeForRole(role) {
  return ROLE_HOME[role] ?? "/login";
}
