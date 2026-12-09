"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { isParentOf } from "@/lib/parents";
import { CHILD_COOKIE } from "@/lib/student-view";
import { toId } from "@/lib/format";

// A parent picks which child the /student pages show.
export async function chooseChildAction(formData) {
  const user = await requireUser(["parent"]);
  const childId = toId(formData.get("child_id"));
  if (!childId || !isParentOf(user.id, childId)) return;
  (await cookies()).set(CHILD_COOKIE, String(childId), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/student", "layout");
}
