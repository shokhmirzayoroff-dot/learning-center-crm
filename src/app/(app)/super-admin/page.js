import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { pickMonth } from "@/lib/dates";
import StaffHome from "@/components/staff-home";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.super_admin") };
}

export default async function SuperAdminPage({ searchParams }) {
  await requireUser(["super_admin"]);
  const { month } = await searchParams;
  return <StaffHome month={pickMonth(month)} basePath="/super-admin" isSuper />;
}
