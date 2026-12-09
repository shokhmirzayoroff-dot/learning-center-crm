// Who can create and manage which roles. super_admin accounts are never managed from the UI.
const MANAGEABLE = {
  super_admin: ["admin", "teacher", "student", "parent"],
  admin: ["teacher", "student", "parent"],
};

export function manageableRoles(actorRole) {
  return MANAGEABLE[actorRole] ?? [];
}

export function canManageRole(actorRole, targetRole) {
  return manageableRoles(actorRole).includes(targetRole);
}

// Roles that may open the users and groups management pages.
export const STAFF_ROLES = ["super_admin", "admin"];
