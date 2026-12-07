import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { homeForRole } from "@/lib/auth/roles";

// Generic entry point: sends each user to their own dashboard.
export default async function DashboardPage() {
  const user = await requireUser();
  redirect(homeForRole(user.role));
}
