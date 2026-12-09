import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { childrenOf } from "@/lib/parents";

// Cookie with the child a parent is looking at.
export const CHILD_COOKIE = "child";

// The /student pages are shared by students and parents. A student sees their
// own data; a parent sees one of their children (chosen with the switcher).
// Returns { user, student, isParent, children }. A parent with no linked
// children yet is sent to /student (its empty state), unless allowEmpty.
export async function requireStudentView({ allowEmpty = false } = {}) {
  const user = await requireUser(["student", "parent"]);
  if (user.role === "student") return { user, student: user, isParent: false, children: [] };
  const children = childrenOf(user.id);
  const chosen = Number((await cookies()).get(CHILD_COOKIE)?.value);
  const student = children.find((c) => c.id === chosen) ?? children[0] ?? null;
  if (!student && !allowEmpty) redirect("/student");
  return { user, student, isParent: true, children };
}
