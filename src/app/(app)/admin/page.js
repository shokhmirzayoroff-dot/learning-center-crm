import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { pickMonth } from "@/lib/dates";
import StaffHome from "@/components/staff-home";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.admin") };
}

export default async function AdminPage({ searchParams }) {
  // super_admin can open every admin page too.
  const user = await requireUser(["admin", "super_admin"]);
  const { month } = await searchParams;
  return <StaffHome month={pickMonth(month)} basePath="/admin" isSuper={user.role === "super_admin"} />;
}
